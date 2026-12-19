import { Select } from '@base-ui/react/select';
import { clsx } from 'clsx';
import { Check, ChevronDown, Copy } from 'lucide-react';
import { Fragment, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import {
  OS_ORDER,
  rowsFor,
  type DownloadCopy,
  type DownloadData,
  type DownloadEntry,
  type HeroActionCopy,
  type InstallCopy,
  type LaunchTip,
  type LaunchTips,
  type PageCopy,
  type QueryCopy,
  type QueryState,
} from '../lib/home/download';
import { osName } from '../lib/home/format';
import { installCommandsFor } from '../lib/home/install';
import { readArchitecture, readHints } from '../lib/platform/browser';
import { detectPlatform, type Detected } from '../lib/platform/detect';
import type { Os } from '../lib/release/types';
import { downloadHref, repoUrl } from '../lib/site';
import { buttonClass } from '../lib/ui/button';
import { copyText } from '../lib/ui/clipboard';
import { GITHUB_MARK_PATH } from '../lib/ui/github';
import { linkClass } from '../lib/ui/link';
import { resultClass, resultGridClass } from '../lib/ui/result';
import { syntaxClass, type SyntaxKind } from '../lib/ui/syntax';
import { InstallCommandLine } from './InstallCommand';

interface Props {
  data: DownloadData;
  copy: {
    readonly query: QueryCopy;
    readonly download: DownloadCopy;
    readonly install: InstallCopy;
    /** The download page's own strings; required by the `page` form. */
    readonly page?: PageCopy;
    /** The hero's Star and All systems labels; required by the `heroCompact` form. */
    readonly hero?: HeroActionCopy;
  };
  tips: LaunchTips;
  /**
   * `hero` is the full query and result (spec 0003); `heroCompact` is Home's
   * action row (spec 0014), in the hero and again in the closing call; `page`
   * is the download page's query, widened with a sha256 column.
   */
  form?: 'hero' | 'heroCompact' | 'page';
  /**
   * Where a `heroCompact` row sits: `hero` (the default) or `final`, Home's
   * closing call (spec 0014.3, AC-6). It sets the analytics placement of every
   * download and Star link in the row.
   */
  placement?: 'hero' | 'final';
  /** The heading line, rendered by Astro as line 1 of the editor. */
  children?: ReactNode;
}

type FormProps = Omit<Props, 'form' | 'placement'>;

type QueryForm = 'hero' | 'page';

type Choice = Os | 'all';

const Tok = ({ kind, children }: { kind: SyntaxKind; children: ReactNode }) => (
  <span className={syntaxClass(kind)}>{children}</span>
);

/** One counted editor line, the same markup EditorLine.astro renders. */
const Line = ({ hidden = false, children }: { hidden?: boolean; children: ReactNode }) => (
  <div className="editor-line" aria-hidden={hidden ? 'true' : undefined}>
    <div className="editor-line-text">{children}</div>
  </div>
);

/** `('macos', 'windows', 'linux')`, the literals of the built `in (...)` list. */
const OsList = () => (
  <>
    <Tok kind="punctuation">(</Tok>
    {OS_ORDER.map((os, index) => (
      <Fragment key={os}>
        {index > 0 && <Tok kind="punctuation">, </Tok>}
        <Tok kind="string">'{os}'</Tok>
      </Fragment>
    ))}
    <Tok kind="punctuation">)</Tok>
  </>
);

const OPTIONS: readonly Choice[] = [...OS_ORDER, 'all'];

const triggerClass = clsx(
  'cursor-pointer rounded-inset text-syntax-string decoration-dotted decoration-1 underline-offset-4',
  'hover:underline focus-visible:underline data-[popup-open]:underline',
);

const itemClass = clsx(
  'grid cursor-default grid-cols-[1rem_auto_1fr] items-center gap-2 rounded-inset py-1.5 ps-2 pe-3 outline-none',
  'data-[highlighted]:bg-wash',
);

/**
 * Detects the visitor's system once after hydration (spec 0003, State
 * transitions). Fallback data never detects. A Mac can move from Apple silicon
 * to Intel once, when Chromium answers x86, and never back; `onIntel` lets the
 * caller follow that move.
 */
const useDetection = (data: DownloadData, onDetect: (first: Detected) => void, onIntel: () => void): Detected | null => {
  const [detected, setDetected] = useState<Detected | null>(null);

  useEffect(() => {
    if (data.status !== 'live') return;
    let active = true;
    const first = detectPlatform(readHints());
    setDetected(first);
    onDetect(first);

    if (first.kind === 'desktop' && first.os === 'macos') {
      void readArchitecture().then((architecture) => {
        const refined = detectPlatform({ ...readHints(), architecture });
        if (!active || refined.kind !== 'desktop' || refined.arch !== 'x64') return;
        setDetected(refined);
        onIntel();
      });
    }
    return () => {
      active = false;
    };
    // Detection runs once per load; the callbacks only set state, so they are left out.
  }, [data.status]);

  return detected;
};

/**
 * Mirrors the picked system onto `<html data-download-os>`, so the download
 * page's static First launch cards can show only that system's card (CSS in
 * download.astro). Every system, or no JavaScript, leaves the attribute off
 * and all cards show.
 */
const usePublishedOs = (os: Os | undefined) => {
  useEffect(() => {
    const root = document.documentElement;
    if (os === undefined) delete root.dataset.downloadOs;
    else root.dataset.downloadOs = os;
    return () => {
      delete root.dataset.downloadOs;
    };
  }, [os]);
};

/** The first launch tip (AC-7): shown after a macOS or Windows download, hidden on request. */
const useTip = (tips: LaunchTips) => {
  const [tip, setTip] = useState<Os | null>(null);
  const lastDownload = useRef<HTMLAnchorElement | null>(null);

  const onDownload = (entry: DownloadEntry) => (event: MouseEvent<HTMLAnchorElement>) => {
    // A plain link starts the download; this only adds the tip beside it.
    lastDownload.current = event.currentTarget;
    if (tips[entry.os] !== undefined) setTip(entry.os);
  };

  const hideTip = () => {
    setTip(null);
    if (lastDownload.current?.isConnected) lastDownload.current.focus();
  };

  return { shownTip: tip === null ? undefined : tips[tip], onDownload, hideTip };
};

/** The polite live region that holds the tip. Always present, so the announcement is heard. */
const TipRegion = ({ tip, hideLabel, onHide }: { tip: LaunchTip | undefined; hideLabel: string; onHide: () => void }) => (
  <div aria-live="polite">
    {tip !== undefined && (
      <div className="mt-4 rounded-field border border-line bg-surface p-4 md:ps-5">
        <div className="flex items-center justify-between gap-4">
          <p className="font-semibold text-fg">{tip.title}</p>
          <button type="button" onClick={onHide} className={buttonClass({ variant: 'ghost', className: '-my-2 -me-2' })}>
            {hideLabel}
          </button>
        </div>
        <ol className="mt-2 flex list-decimal flex-col gap-1 ps-5 text-fg marker:text-fg-muted">
          {tip.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        {tip.command !== undefined && (
          <pre className="mt-3 overflow-x-auto rounded-field border border-line bg-ground px-3 py-2 font-mono text-[0.8125rem] text-fg">
            <code>{tip.command}</code>
          </pre>
        )}
      </div>
    )}
  </div>
);

/**
 * The one line install in place of a download button: one command for a
 * picked OS (with the red copy button), both when the query returns every
 * system. The Linux note shows wherever the shell script can land on Linux.
 */
const InstallBlock = ({
  state,
  copy,
  placement,
  withIntro,
  children,
}: {
  state: QueryState;
  copy: InstallCopy;
  placement: 'hero' | 'page';
  withIntro: boolean;
  /** Extra notes after the Linux note. */
  children?: ReactNode;
}) => {
  const commands = installCommandsFor(state);
  const single = commands.length === 1;
  const linux = state.kind === 'all' || state.os === 'linux';
  return (
    <div className="flex min-w-0 flex-col gap-3">
      {withIntro && (
        <div className="flex max-w-(--width-prose) flex-col gap-1">
          <p className="font-medium text-fg">{copy.heading}</p>
          <p className="text-fg-muted">{copy.note}</p>
        </div>
      )}
      {commands.map((install) => (
        <InstallCommandLine
          key={install.target}
          install={install}
          copy={copy}
          label={single ? undefined : install.target === 'unix' ? copy.unixLabel : copy.windowsLabel}
          primary={single}
          placement={placement}
        />
      ))}
      {linux && <p className="text-caption text-fg-muted">{copy.linuxNote}</p>}
      {children}
    </div>
  );
};

type CopyState = 'idle' | 'copied' | 'failed';

const COPY_RESET_MS = 2000;

/**
 * The sha256 cell of the download page (spec 0005, AC-5, AC-6). The `<code>`
 * holds all 64 characters and CSS cuts it to 12 plus an ellipsis, so selecting
 * the text or a screen reader still gets the full value. Once hydrated a Copy
 * button follows it and reports through a polite live region. A file with no
 * checksum shows the "not published" text and nothing to copy.
 */
const HashCell = ({
  entry,
  interactive,
  page,
  install,
}: {
  entry: DownloadEntry;
  interactive: boolean;
  page: PageCopy;
  install: InstallCopy;
}) => {
  const [state, setState] = useState<CopyState>('idle');

  useEffect(() => {
    if (state !== 'copied') return;
    const timer = setTimeout(() => setState('idle'), COPY_RESET_MS);
    return () => clearTimeout(timer);
  }, [state]);

  const { sha256 } = entry;
  const onCopy = async () => {
    if (sha256 !== undefined) setState((await copyText(sha256)) ? 'copied' : 'failed');
  };

  return (
    <td role="cell" data-label="sha256" className={clsx(resultClass.mono, 'max-md:col-span-full')}>
      {sha256 === undefined ? (
        <span className="text-fg-muted">{page.hashMissing}</span>
      ) : (
        <span className="flex flex-wrap items-center gap-x-2">
          <code className="inline-block max-w-[13ch] overflow-hidden align-middle text-ellipsis whitespace-nowrap">{sha256}</code>
          {interactive && (
            <>
              <button
                type="button"
                onClick={onCopy}
                aria-label={page.copyHashLabel.replace('{file}', entry.fileName)}
                className={buttonClass({ variant: 'ghost', size: 'md', className: '-my-3 px-2.5 font-sans text-[0.875rem]' })}
              >
                {state === 'copied' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                {state === 'copied' ? install.copied : page.copyHash}
              </button>
              <span role="status" className={clsx('basis-full font-sans text-caption text-fg-muted', state !== 'failed' && 'sr-only')}>
                {state === 'copied' ? install.copied : state === 'failed' ? install.copyFailed : ''}
              </span>
            </>
          )}
        </span>
      )}
    </td>
  );
};

/**
 * The download island (spec 0003). `hero` and `page` render the full query and
 * result; `heroCompact` renders Home's action row (spec 0014), also used by the
 * closing call with `placement="final"` (spec 0014.3, AC-6).
 */
export function DownloadQuery({ form = 'hero', placement = 'hero', ...props }: Props) {
  if (form === 'heroCompact') return <HeroCompactDownload {...props} placement={placement} />;
  return <HeroQuery {...props} form={form} />;
}

/**
 * The hero's download query (spec 0003, AC-1 to AC-9, AC-11, AC-12). Renders
 * the editor pane around the Astro headline: the where line, the result grid
 * of release files, the status bar and the first launch tip. The built HTML is
 * the `in (...)` query with every file; after hydration it detects the system,
 * narrows to that OS with its primary highlighted, and reveals the rows once.
 *
 * The `page` form is the download page's (spec 0005, AC-1 to AC-7, AC-11 to
 * AC-16): the same query with a sha256 column, the primary button in the
 * highlighted row, the skip note under the install block, and no tip.
 */
function HeroQuery({ data, copy, tips, children, form }: FormProps & { form: QueryForm }) {
  const page = form === 'page' ? copy.page : undefined;
  if (form === 'page' && page === undefined) throw new Error('[download] The page form needs the `page` copy block.');
  const live = data.status === 'live';
  const [query, setQuery] = useState<QueryState>({ kind: 'all' });
  const detected = useDetection(
    data,
    (first) => {
      if (first.kind === 'desktop') setQuery({ kind: 'os', os: first.os, arch: first.arch, detected: true });
    },
    () =>
      setQuery((current) =>
        current.kind === 'os' && current.os === 'macos' && current.detected ? { ...current, arch: 'x64' } : current,
      ),
  );
  const { shownTip, onDownload, hideTip } = useTip(tips);
  usePublishedOs(form === 'page' && query.kind === 'os' ? query.os : undefined);

  const pending = live && detected === null;
  const interactive = live && detected !== null;
  const mine = detected?.kind === 'desktop' ? detected : undefined;
  const { rows, primary } = data.status === 'live' ? rowsFor(data.downloads, query) : { rows: [], primary: undefined };

  const choose = (value: Choice | null) => {
    if (value === null) return;
    if (value === 'all') {
      setQuery({ kind: 'all' });
      return;
    }
    const isMine = mine?.os === value;
    setQuery({ kind: 'os', os: value, arch: isMine ? mine.arch : undefined, detected: isMine });
  };

  const value = query.kind === 'os' ? <Tok kind="string">'{query.os}'</Tok> : <OsList />;
  const triggerLabel = copy.query.triggerLabel.replace(
    '{os}',
    query.kind === 'os' ? osName(query.os) : copy.query.everySystem,
  );
  // Rows and status bar wait for detection, then reveal once (base.css).
  const hold = live ? { 'data-dq-hold': '', 'data-reveal': '', 'data-revealed': pending ? undefined : '' } : {};
  const placement = page === undefined ? { primary: 'hero', row: 'hero-row' } : { primary: 'page', row: 'page-row' };

  return (
    <div data-dq-state={pending ? 'pending' : 'ready'} data-dq-form={form}>
      <div className="editor-pane">
        <div className="editor-tabs" aria-hidden="true">
          <span className="editor-tab" data-current="">
            {page === undefined ? 'welcome.sql' : 'download.sql'}
          </span>
        </div>

        <div className="editor-code">
          {children}
          <div role="group" aria-label="Downloads for">
            <Line hidden>
              <Tok kind="keyword">select</Tok> file<Tok kind="punctuation">,</Tok> for<Tok kind="punctuation">,</Tok> size
              {page !== undefined && (
                <>
                  <Tok kind="punctuation">,</Tok> sha256
                </>
              )}
            </Line>
            <Line hidden>
              <Tok kind="keyword">from</Tok> downloads
            </Line>
            <Line>
              <span aria-hidden="true">
                <Tok kind="keyword">where</Tok> os{' '}
                {query.kind === 'os' ? <Tok kind="punctuation">=</Tok> : <Tok kind="keyword">in</Tok>}{' '}
              </span>
              {interactive ? (
                <Select.Root<Choice> value={query.kind === 'os' ? query.os : 'all'} onValueChange={choose}>
                  <Select.Trigger aria-label={triggerLabel} className={triggerClass}>
                    {value}
                    <ChevronDown aria-hidden="true" className="ms-0.5 inline size-[1em] align-[-0.125em] text-fg-muted" />
                  </Select.Trigger>
                  <Select.Portal>
                    <Select.Positioner alignItemWithTrigger={false} side="bottom" align="start" sideOffset={6} className="z-50">
                      <Select.Popup className="min-w-52 rounded-field border border-line bg-floating p-1 text-[0.875rem] text-fg shadow-(--shadow-floating) outline-none transition-opacity duration-(--dur-base) ease-out data-[ending-style]:opacity-0 data-[starting-style]:opacity-0">
                        {OPTIONS.map((option) => (
                          <Select.Item
                            key={option}
                            value={option}
                            label={option === 'all' ? copy.query.everySystem : osName(option)}
                            className={itemClass}
                          >
                            <Select.ItemIndicator className="flex text-fg">
                              <Check aria-hidden="true" className="size-4" />
                            </Select.ItemIndicator>
                            {option === 'all' ? (
                              <Select.ItemText className="col-span-2 col-start-2">{copy.query.everySystem}</Select.ItemText>
                            ) : (
                              <>
                                <Select.ItemText className="col-start-2 font-mono text-[0.8125rem] text-syntax-string">
                                  '{option}'
                                </Select.ItemText>
                                <span className="text-fg-muted">{osName(option)}</span>
                              </>
                            )}
                          </Select.Item>
                        ))}
                      </Select.Popup>
                    </Select.Positioner>
                  </Select.Portal>
                </Select.Root>
              ) : (
                <span aria-hidden="true">{value}</span>
              )}
              <span aria-hidden="true">
                <Tok kind="punctuation">;</Tok>
                {query.kind === 'os' && query.detected && <Tok kind="comment">{`   -- ${copy.query.yourSystemComment}`}</Tok>}
              </span>
            </Line>
            {detected?.kind === 'other' && query.kind === 'all' && (
              <Line>
                <Tok kind="comment">-- {copy.query.otherComment}</Tok>
              </Line>
            )}
          </div>
        </div>

        <div className="editor-result" {...hold} data-dq-reserve="">
          <table
            id="download"
            className={clsx(resultGridClass({ stack: true }), 'scroll-mt-[calc(var(--header-offset)+var(--header-h)+1rem)]')}
            role="table"
          >
            <caption className="sr-only">Downloads</caption>
            <thead role="rowgroup">
              <tr role="row">
                <th scope="col" role="columnheader">
                  file
                </th>
                <th scope="col" role="columnheader">
                  for
                </th>
                <th scope="col" role="columnheader">
                  size
                </th>
                {page !== undefined && (
                  <th scope="col" role="columnheader">
                    sha256
                  </th>
                )}
                <th scope="col" role="columnheader">
                  <span className="sr-only">{copy.download.rowLink}</span>
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {data.status === 'live' ? (
                rows.map((entry) => {
                  const isPrimary = entry === primary;
                  const download = {
                    href: entry.url,
                    // The page shows every first launch step below, so it has no tip (spec 0005, AC-8).
                    onClick: page === undefined ? onDownload(entry) : undefined,
                    'data-download-os': entry.os,
                    'data-download-arch': entry.arch,
                    'data-download-format': entry.format,
                    'data-download-placement': isPrimary ? placement.primary : placement.row,
                  };
                  return (
                    <tr key={entry.url} role="row" data-current={isPrimary ? '' : undefined}>
                      <th scope="row" role="rowheader" data-label="file" className={clsx(resultClass.mono, 'max-md:col-span-full')}>
                        {entry.fileName}
                      </th>
                      <td role="cell" data-label="for">
                        {entry.forLabel}
                      </td>
                      <td role="cell" data-label="size" className={resultClass.mono}>
                        {entry.sizeLabel}
                      </td>
                      {page !== undefined && <HashCell entry={entry} interactive={interactive} page={page} install={copy.install} />}
                      <td role="cell" className={resultClass.action}>
                        {page !== undefined && isPrimary ? (
                          <a {...download} className={buttonClass({ variant: 'primary', size: 'md', className: 'md:-my-3' })}>
                            {copy.download.detectedPrefix} {osName(entry.os)}
                          </a>
                        ) : (
                          <a {...download} className={clsx(linkClass, 'inline-flex items-center max-md:min-h-11')}>
                            {copy.download.rowLink}
                            <span className="sr-only"> {entry.fileName}</span>
                          </a>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr role="row">
                  <td role="cell" colSpan={page === undefined ? 4 : 5} className="max-md:col-span-full">
                    {copy.download.fallbackRow}{' '}
                    <a href={data.releasesPageUrl} className={linkClass}>
                      {copy.download.seeReleases}
                    </a>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className={resultClass.statusBar} {...hold}>
          <span>
            {rows.length} {copy.download.rowsWord}
          </span>
          <span className="flex flex-wrap gap-x-4">
            {data.status === 'live' && (
              <>
                <span>
                  {copy.download.versionPrefix}{' '}
                  <a href={data.changelogPath} className={statusLinkClass}>
                    {data.version}
                  </a>
                </span>
                <span>
                  {copy.download.releasedWord} <time dateTime={data.publishedAt}>{data.dateLabel}</time>
                </span>
              </>
            )}
            {/* Home links to the download page, in both release states (spec 0005, AC-19). */}
            {page === undefined && (
              <a href={downloadHref} className={statusLinkClass}>
                {copy.download.pageLink}
              </a>
            )}
          </span>
        </div>
      </div>

      <div className="mt-6 md:ps-[calc(1px+var(--editor-gutter)+var(--editor-code-gap))]" {...hold}>
        <InstallBlock state={query} copy={copy.install} placement={page === undefined ? 'hero' : 'page'} withIntro>
          {page !== undefined && <p className="max-w-(--width-prose) text-fg-muted">{page.skipNote}</p>}
        </InstallBlock>
      </div>

      {page === undefined && <TipRegion tip={shownTip} hideLabel={copy.download.hideTip} onHide={hideTip} />}
    </div>
  );
}

const statusLinkClass = 'underline decoration-line-strong underline-offset-[3px] hover:text-fg hover:decoration-fg';

const compactLinkClass = clsx(linkClass, 'inline-flex min-h-11 items-center');

const GitHubMark = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false">
    <path d={GITHUB_MARK_PATH} />
  </svg>
);

const heroButtonClass = (variant: 'primary' | 'secondary') => buttonClass({ variant, size: 'lg', className: 'max-sm:w-full' });

/**
 * Home's hero action row (spec 0014, AC-3 to AC-7). One detected Download
 * button with the Star button beside it, then plain links to that system's
 * other files and "All systems and checksums" to /download/. The built HTML
 * (and no JavaScript) holds plain links to the four primary files instead;
 * with JavaScript it stays hidden until detection settles (base.css, with a
 * 3 second fallback). A phone gets the desktop comment, All systems and Star;
 * fallback data gets one "Download from GitHub" button to the releases page.
 */
function HeroCompactDownload({ data, copy, tips, placement }: FormProps & { placement: 'hero' | 'final' }) {
  const hero = copy.hero;
  if (hero === undefined) throw new Error('[download] The heroCompact form needs the `hero` copy block.');
  const detected = useDetection(
    data,
    () => undefined,
    () => undefined,
  );
  const { shownTip, onDownload, hideTip } = useTip(tips);

  const live = data.status === 'live';
  const pending = live && detected === null;
  const mine = detected?.kind === 'desktop' ? detected : undefined;
  const picked =
    data.status === 'live' && mine !== undefined
      ? rowsFor(data.downloads, { kind: 'os', os: mine.os, arch: mine.arch, detected: true })
      : undefined;
  const primaries = data.status === 'live' ? data.downloads.filter((entry) => entry.role === 'primary') : [];

  // The hero tells its primary button from its other files; the closing marks every link `final` (spec 0014.3, AC-6).
  const placements = placement === 'final' ? { primary: 'final', row: 'final' } : { primary: 'hero', row: 'hero-row' };
  type Role = keyof typeof placements;

  const fileProps = (entry: DownloadEntry, role: Role) => ({
    href: entry.url,
    onClick: onDownload(entry),
    'data-download-os': entry.os,
    'data-download-arch': entry.arch,
    'data-download-format': entry.format,
    'data-download-placement': placements[role],
  });

  const fileLink = (entry: DownloadEntry, role: Role) => (
    <a key={entry.url} {...fileProps(entry, role)} className={compactLinkClass}>
      {entry.forLabel}
      <span className="sr-only"> ({entry.fileName})</span>
    </a>
  );

  const star = (
    <a href={repoUrl} data-star-placement={placement} className={heroButtonClass('secondary')}>
      <GitHubMark />
      {hero.star}
    </a>
  );

  const allSystems = (
    <a href={downloadHref} className={compactLinkClass}>
      {hero.allSystems}
    </a>
  );

  // The detected button, or on fallback data the releases page (AC-7). None before detection or on a phone.
  const primaryButton =
    data.status === 'fallback' ? (
      <a href={data.releasesPageUrl} className={heroButtonClass('primary')}>
        {copy.download.fallback}
      </a>
    ) : picked?.primary !== undefined ? (
      <a {...fileProps(picked.primary, 'primary')} className={heroButtonClass('primary')}>
        {copy.download.detectedPrefix} {osName(picked.primary.os)}
      </a>
    ) : undefined;

  // No JavaScript, or detection still running: every primary file as a plain link (AC-6).
  const fileLinks = pending ? primaries.map((entry) => fileLink(entry, 'primary')) : (picked?.rows ?? []).filter((entry) => entry !== picked?.primary).map((entry) => fileLink(entry, 'row'));

  const buttons = (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      {primaryButton}
      {star}
    </div>
  );
  const links = (
    <div className="flex flex-wrap items-center gap-x-6">
      {fileLinks}
      {allSystems}
    </div>
  );

  // Rows wait for detection, then reveal once (base.css).
  const hold = live ? { 'data-dq-hold': '', 'data-reveal': '', 'data-revealed': pending ? undefined : '' } : {};

  return (
    <div data-dq-state={pending ? 'pending' : 'ready'} data-dq-form="heroCompact" data-dq-placement={placement}>
      <div className="flex flex-col gap-3" {...hold}>
        {detected?.kind === 'other' && (
          <p className="font-mono text-[0.875rem]">
            <Tok kind="comment">-- {copy.query.otherComment}</Tok>
          </p>
        )}
        {/* With a button to press, it leads; the plain file links lead when there is none (AC-6). */}
        {primaryButton === undefined ? (
          <>
            {links}
            {buttons}
          </>
        ) : (
          <>
            {buttons}
            {links}
          </>
        )}
      </div>
      <TipRegion tip={shownTip} hideLabel={copy.download.hideTip} onHide={hideTip} />
    </div>
  );
}
