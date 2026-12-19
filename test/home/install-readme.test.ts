import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { UNIX_INSTALL, WINDOWS_INSTALL } from '../../src/lib/home/install';

// The Home install strip's commands equal the app README's, byte for byte
// (spec 0014.1, AC-2). The app repo sits next to the site on your machine; on
// Vercel the site builds alone, so the check is skipped there, never failed.
const README = '../dh-studio/README.md';
const present = existsSync(README);

if (!present) console.warn(`[install] ${README} not found, the README command check is skipped.`);

/** The body of every fenced block under `## Install`, up to the next `## ` heading. */
const installFences = (readme: string): readonly string[] => {
  const start = readme.search(/^## Install\s*$/m);
  if (start === -1) return [];
  const rest = readme.slice(start).split('\n').slice(1).join('\n');
  const end = rest.search(/^## /m);
  const section = end === -1 ? rest : rest.slice(0, end);
  return [...section.matchAll(/^```[^\n]*\n([\s\S]*?)\n```/gm)].map((match) => match[1] ?? '');
};

describe.skipIf(!present)('install commands against the app README', () => {
  it('has exactly the two commands, in order, byte for byte', () => {
    const fences = installFences(readFileSync(README, 'utf8'));
    expect(fences).toEqual([UNIX_INSTALL.command, WINDOWS_INSTALL.command]);
  });
});
