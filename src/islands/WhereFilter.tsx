import { Combobox } from '@base-ui/react/combobox';
import { Check, ChevronDown, Search } from 'lucide-react';
import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { sqlTokens } from '../lib/changelog/sql';
import { columnName, formatVs, joinNames, parseVs, selectLine, whereTokens } from '../lib/compare/vs';
import { syntaxClass } from '../lib/ui/syntax';

// The query lines of an editor pane, with a where clause you can edit (spec 0011,
// AC-10 to AC-14), the way the app filters a grid: `select` lists the picked
// columns, `from` names the table, and the `where` clause is a button that opens a
// search and a checkbox list. The compare page filters tools, the features page
// engines. On the server it renders the full query as plain code, so without
// JavaScript nothing is clickable and everything shows. It writes the hidden ids
// onto the page's `[data-<scope>]` wrapper as `data-<scope>-hide`, where the
// page's generated CSS hides them, and keeps the pick in the URL (`?<param>=a,b`).

interface FilterItem {
  readonly id: string;
  readonly name: string;
}

interface FilterCopy {
  /** The bar's spoken name, for example `Compare with`. */
  readonly label: string;
  /** The popup's title, like the app's `Filter rows`. */
  readonly filterTitle: string;
  /** The where bar's column name, code: `tool`. */
  readonly column: string;
  /** `{n}` is replaced by the number picked. */
  readonly tools: string;
  /** `{tools}` is replaced by the picked names. */
  readonly live: string;
  readonly and: string;
  /** The hint under the fixed item. Needed only with `fixed`. */
  readonly always?: string | undefined;
  readonly keepOne: string;
  readonly search: string;
  readonly empty: string;
}

interface Props {
  /** What can be picked, in display order. */
  items: readonly FilterItem[];
  /** One item always shown, listed first, checked and disabled (DH Studio on Compare). */
  fixed?: FilterItem | undefined;
  copy: FilterCopy;
  /** Names the wrapper `[data-<scope>]` and its `data-<scope>-hide` attribute. */
  scope: string;
  /** The URL parameter that keeps the pick. */
  param: string;
  /** The query around the clause: `select <lead>, <columns>`, `from <table>`, then `<tail>;` if any. */
  query: { readonly lead: string; readonly table: string; readonly tail?: string | undefined };
}

/** One numbered pane line, matching EditorLine's markup so the pane's counter counts it. */
const Line = ({ children }: { readonly children: ReactNode }) => (
  <div className="editor-line" data-size="code">
    <div className="editor-line-text">{children}</div>
  </div>
);

const Sql = ({ text }: { readonly text: string }) => (
  <>
    {sqlTokens(text).map((token, index) =>
      token.kind === null ? token.text : (
        <span key={index} className={syntaxClass(token.kind)}>
          {token.text}
        </span>
      ),
    )}
  </>
);

export function WhereFilter({ items: choices, fixed, copy, scope, param, query: sql }: Props) {
  const titleId = useId();
  const ids = useMemo(() => choices.map((item) => item.id), [choices]);
  const names = useMemo(
    () =>
      Object.fromEntries([...(fixed === undefined ? [] : [fixed]), ...choices].map((item) => [item.id, item.name])) as Readonly<
        Record<string, string>
      >,
    [fixed, choices],
  );
  const [mounted, setMounted] = useState(false);
  const [picked, setPicked] = useState<readonly string[]>(ids);
  const [query, setQuery] = useState('');

  // Read the shared pick once, after hydration (AC-13).
  useEffect(() => {
    setPicked(parseVs(window.location.search, ids, param));
    setMounted(true);
  }, [ids, param]);

  // Hide what is not picked and keep the URL in step (AC-11, AC-13).
  useEffect(() => {
    if (!mounted) return;
    const hidden = ids.filter((id) => !picked.includes(id));
    const wrapper = document.querySelector(`[data-${scope}]`);
    if (wrapper !== null) {
      if (hidden.length === 0) wrapper.removeAttribute(`data-${scope}-hide`);
      else wrapper.setAttribute(`data-${scope}-hide`, hidden.join(' '));
    }
    const { pathname, search, hash } = window.location;
    const next = formatVs(picked, ids, search, param);
    if (next !== search) window.history.replaceState(window.history.state, '', `${pathname}${next}${hash}`);
  }, [mounted, picked, ids, scope, param]);

  const items = useMemo(() => (fixed === undefined ? ids : [fixed.id, ...ids]), [fixed, ids]);
  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return needle === '' ? items : items.filter((id) => (names[id] ?? '').toLocaleLowerCase().includes(needle));
  }, [items, names, query]);

  const pickedNames = picked.map((id) => names[id] ?? id);
  const triggerText = picked.length <= 2 ? joinNames(pickedNames, copy.and) : copy.tools.replace('{n}', String(picked.length));
  const liveText = copy.live.replace('{tools}', joinNames(pickedNames, copy.and));
  const lastOne = picked.length === 1 ? picked[0] : undefined;
  const clause = whereTokens(picked, ids, copy.column);
  const end = sql.tail === undefined ? ';' : '';
  const clauseCode = clause.map((token, index) => (
    <span key={index} className={syntaxClass(token.kind)}>
      {token.text}
    </span>
  ));

  const onValueChange = (next: readonly string[]) => {
    const kept = ids.filter((id) => next.includes(id));
    // The last competitor never drops (AC-11); its item is disabled too.
    if (kept.length > 0) setPicked(kept);
  };

  return (
    <>
      <Line>
        <Sql text={selectLine(sql.lead, [...(fixed === undefined ? [] : [columnName(fixed.id)]), ...picked])} />
      </Line>
      <Line>
        <Sql text={`from ${sql.table}`} />
      </Line>
      <Line>
        <span className={syntaxClass('keyword')}>where</span>{' '}
        {!mounted ? (
          // Before hydration, and without JavaScript, the clause is plain code.
          <>
            {clauseCode}
            {end}
          </>
        ) : (
          <Combobox.Root
            multiple
            items={items}
            filteredItems={filtered}
            value={fixed === undefined ? picked : [fixed.id, ...picked]}
            onValueChange={onValueChange}
            inputValue={query}
            onInputValueChange={setQuery}
            onOpenChange={(open) => {
              if (!open) setQuery('');
            }}
            itemToStringLabel={(id: string) => names[id] ?? id}
            isItemEqualToValue={(item: string, value: string) => item === value}
          >
            {/* The clause is code, so its name says the same thing in words. */}
            <Combobox.Trigger
              aria-label={`${copy.label}: ${triggerText}`}
              className="where-clause inline cursor-pointer rounded-inset border border-dashed border-line-strong bg-wash px-1 text-start font-mono text-[length:inherit] leading-[inherit] [box-decoration-break:clone] transition-[border-color] duration-(--dur-fast) hover:border-solid hover:border-fg-muted data-[popup-open]:border-solid data-[popup-open]:border-fg-muted"
            >
              <span aria-hidden="true" className="where-clause-code">
                {clauseCode}
              </span>
              <ChevronDown aria-hidden="true" className="ml-1 inline size-3.5 align-[-0.2em] text-fg-muted" />
            </Combobox.Trigger>
            {end}
          <Combobox.Portal>
            <Combobox.Positioner sideOffset={6} align="start" className="z-50 outline-none">
              <Combobox.Popup
                aria-labelledby={titleId}
                className="where-filter-popup flex w-[min(20rem,calc(100vw-2rem))] flex-col rounded-field border border-line bg-floating text-fg shadow-(--shadow-floating) transition-opacity duration-(--dur-base) ease-out data-[ending-style]:opacity-0 data-[starting-style]:opacity-0"
              >
                <p id={titleId} className="m-0 px-3 pt-2.5 text-caption font-medium text-fg-muted">
                  {copy.filterTitle}
                </p>
                <div className="relative border-b border-line p-2">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-5 size-4 -translate-y-1/2 text-fg-muted"
                  />
                  <Combobox.Input
                    placeholder={copy.search}
                    aria-label={copy.search}
                    className="h-11 w-full rounded-field border border-line-strong bg-ground pr-3 pl-9 text-body text-fg placeholder:text-fg-muted hover:border-fg-muted"
                  />
                </div>
                <Combobox.Status className="sr-only">
                  {filtered.length === 0 ? copy.empty : copy.tools.replace('{n}', String(filtered.length))}
                </Combobox.Status>
                <Combobox.Empty className="px-3 py-3 text-caption text-fg-muted empty:hidden">{copy.empty}</Combobox.Empty>
                <Combobox.List className="max-h-80 overflow-y-auto p-1 empty:hidden">
                  {(id: string) => {
                    const isSelf = id === fixed?.id;
                    const locked = isSelf || id === lastOne;
                    const hint = isSelf ? copy.always : id === lastOne ? copy.keepOne : undefined;
                    return (
                      <Combobox.Item
                        key={id}
                        value={id}
                        disabled={locked}
                        className="where-filter-item flex min-h-11 cursor-default items-start gap-2.5 rounded-inset px-2.5 py-2 text-body outline-none select-none data-[disabled]:cursor-not-allowed data-[highlighted]:bg-wash"
                      >
                        <span
                          aria-hidden="true"
                          className="where-filter-box mt-0.5 grid size-4 shrink-0 place-items-center rounded-[4px] border border-line-strong bg-ground"
                        >
                          <Combobox.ItemIndicator keepMounted={false} render={<Check className="size-3" />} />
                        </span>
                        <span className="flex flex-col">
                          <span className={locked ? 'text-fg-muted' : undefined}>{names[id]}</span>
                          {hint !== undefined && <span className="text-caption text-fg-muted">{hint}</span>}
                        </span>
                      </Combobox.Item>
                    );
                  }}
                </Combobox.List>
              </Combobox.Popup>
            </Combobox.Positioner>
          </Combobox.Portal>
          </Combobox.Root>
        )}
        {mounted && (
          <span className="sr-only" aria-live="polite">
            {liveText}
          </span>
        )}
      </Line>
      {sql.tail !== undefined && (
        <Line>
          <Sql text={`${sql.tail};`} />
        </Line>
      )}
    </>
  );
}
