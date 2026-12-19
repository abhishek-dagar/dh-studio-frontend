import { Tabs } from '@base-ui/react/tabs';
import { clsx } from 'clsx';
import { useEffect, useState } from 'react';
import type { InstallCopy } from '../lib/home/download';
import { installTargetFor, UNIX_INSTALL, WINDOWS_INSTALL, type InstallCommand } from '../lib/home/install';
import { readHints } from '../lib/platform/browser';
import { detectPlatform } from '../lib/platform/detect';
import { InstallCommandLine } from './InstallCommand';

type Target = InstallCommand['target'];

interface Props {
  copy: InstallCopy;
}

const COMMANDS: readonly InstallCommand[] = [UNIX_INSTALL, WINDOWS_INSTALL];

const isTarget = (value: unknown): value is Target => value === 'unix' || value === 'windows';

// The same pill as the changelog filter tabs: the selected tab gets a fill and
// an underline, so it still reads in forced colors.
const tabClass = clsx(
  'inline-flex h-11 cursor-pointer items-center rounded-button px-3 text-[0.875rem] font-medium text-fg-muted',
  'transition-[background-color,color] duration-(--dur-fast)',
  'hover:bg-wash hover:text-fg',
  'data-[active]:bg-wash data-[active]:text-fg data-[active]:underline data-[active]:decoration-line-strong data-[active]:underline-offset-[6px]',
);

/**
 * The Home install strip (spec 0014.1): one tab for macOS and Linux, one for
 * Windows, each panel a command line with Copy. The built HTML selects macOS
 * and Linux; once hydrated, a Windows visitor gets the Windows tab, using the
 * hero's detection. Every panel stays in the HTML (`keepMounted`), so without
 * JavaScript the CSS in InstallStrip.astro hides the tab list and stacks both.
 */
export function InstallStrip({ copy }: Props) {
  const [tab, setTab] = useState<Target>('unix');

  useEffect(() => {
    setTab(installTargetFor(detectPlatform(readHints())));
  }, []);

  const labelFor = (target: Target) => (target === 'unix' ? copy.unixLabel : copy.windowsLabel);

  return (
    <Tabs.Root
      value={tab}
      onValueChange={(value) => {
        if (isTarget(value)) setTab(value);
      }}
      className="flex min-w-0 flex-col gap-3"
    >
      <Tabs.List activateOnFocus className="install-strip-tabs flex flex-wrap items-center gap-0.5">
        {COMMANDS.map((install) => (
          <Tabs.Tab key={install.target} value={install.target} className={tabClass}>
            {labelFor(install.target)}
          </Tabs.Tab>
        ))}
      </Tabs.List>

      {COMMANDS.map((install) => (
        <Tabs.Panel
          key={install.target}
          value={install.target}
          keepMounted
          // Base UI marks a closed panel inert, which in the built HTML would stop
          // you selecting the stacked command without JavaScript (AC-5). `hidden`
          // already keeps a closed panel out of reach once the tabs work.
          inert={false}
          className="install-strip-panel flex min-w-0 flex-col gap-2 rounded-inset"
        >
          {/* Shown only without JavaScript, where the tab list is hidden (AC-5). */}
          <h3 className="install-strip-panel-heading text-caption font-medium text-fg-muted">{labelFor(install.target)}</h3>
          <InstallCommandLine install={install} copy={copy} primary={false} placement="strip" wrap />
          {install.target === 'unix' && <p className="text-caption text-fg-muted">{copy.linuxNote}</p>}
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}
