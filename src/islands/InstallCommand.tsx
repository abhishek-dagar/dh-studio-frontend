import { clsx } from 'clsx';
import { Check, Copy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { InstallCopy } from '../lib/home/download';
import type { InstallCommand } from '../lib/home/install';
import { buttonClass } from '../lib/ui/button';
import { copyText } from '../lib/ui/clipboard';

type CopyState = 'idle' | 'copied' | 'failed';

const RESET_MS = 2000;

interface Props {
  install: InstallCommand;
  copy: InstallCopy;
  /** Shown above the command when more than one is listed. */
  label?: string | undefined;
  /** The red primary copy button, for the one command that answers the visitor's system. */
  primary: boolean;
  /** For analytics (#10): where this command sits on the page. */
  placement: 'hero' | 'final' | 'page' | 'docs' | 'strip';
  /** Wrap a long command inside its box instead of scrolling it sideways (the Home install strip). */
  wrap?: boolean;
}

/** Selects the command text (not the prompt), so a refused copy leaves it ready to copy by hand. */
const selectCommand = (node: HTMLElement | null) => {
  const text = node?.querySelector('[data-install-command]');
  const selection = window.getSelection();
  if (text == null || selection === null) return;
  const range = document.createRange();
  range.selectNodeContents(text);
  selection.removeAllRanges();
  selection.addRange(range);
};

/**
 * One install command as a terminal line: the prompt, the command and a copy
 * button. Rendered by the DownloadQuery island, so it works in the built HTML
 * (the text is selectable without JavaScript) and copies once hydrated.
 */
export function InstallCommandLine({ install, copy, label, primary, placement, wrap = false }: Props) {
  const [state, setState] = useState<CopyState>('idle');
  const codeRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (state !== 'copied') return;
    const timer = setTimeout(() => setState('idle'), RESET_MS);
    return () => clearTimeout(timer);
  }, [state]);

  const onCopy = async () => {
    const copied = await copyText(install.command);
    setState(copied ? 'copied' : 'failed');
    if (!copied) selectCommand(codeRef.current);
  };

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {label !== undefined && <p className="text-caption text-fg-muted">{label}</p>}
      <div className="flex min-w-0 items-center gap-2 rounded-field border border-line bg-surface p-1.5 ps-4">
        {/* Focusable when it scrolls, so a keyboard can scroll a command wider than the field. */}
        <code
          ref={codeRef}
          tabIndex={wrap ? undefined : 0}
          className={clsx(
            'min-w-0 flex-1 py-2 font-mono text-code text-syntax-fg',
            wrap ? 'break-all whitespace-pre-wrap' : 'overflow-x-auto whitespace-nowrap',
          )}
        >
          <span aria-hidden="true" className="text-fg-muted select-none">
            {install.prompt}{' '}
          </span>
          <span data-install-command>{install.command}</span>
        </code>
        <button
          type="button"
          onClick={onCopy}
          data-install-copy
          className={buttonClass({ variant: primary ? 'primary' : 'secondary', size: 'md' })}
          data-install-target={install.target}
          data-install-placement={placement}
        >
          {state === 'copied' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          <span className={clsx(label !== undefined && 'max-sm:sr-only')}>{state === 'copied' ? copy.copied : copy.copy}</span>
          {label !== undefined && <span className="sr-only"> {label}</span>}
        </button>
      </div>
      <span role="status" className={clsx('text-caption text-fg-muted', state !== 'failed' && 'sr-only')}>
        {state === 'copied' ? copy.copied : state === 'failed' ? copy.copyFailed : ''}
      </span>
    </div>
  );
}
