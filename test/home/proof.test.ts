import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

// Every Home benefit and grid card names files in the app repo that prove it
// (spec 0014.2, AC-10). The app repo sits next to the site on your machine; on
// Vercel the site builds alone, so the check is skipped there, never failed.
const APP = '../dh-studio';
const present = existsSync(join(APP, 'package.json'));

if (!present) console.warn(`[proof] ${APP} not found, the claim proof check is skipped.`);

interface Front {
  readonly home?: boolean;
  readonly proof?: readonly string[];
}

const frontmatter = (path: string): Front => {
  const text = readFileSync(path, 'utf8');
  const end = text.indexOf('\n---', 4);
  return (parse(text.slice(4, end)) ?? {}) as Front;
};

const entries = (dir: string): readonly { readonly file: string; readonly front: Front }[] =>
  readdirSync(dir)
    .filter((name) => name.endsWith('.md'))
    .map((name) => ({ file: join(dir, name), front: frontmatter(join(dir, name)) }));

// Every benefit, every Home grid card, and any other feature that carries a
// proof list (spec 0016, AC-10: the features page AI assistant entry).
const proved = [
  ...entries('src/content/benefits'),
  ...entries('src/content/features').filter(({ front }) => front.home === true || front.proof !== undefined),
];

describe('Claim proof', () => {
  it('gives every benefit and grid card at least one proof path', () => {
    expect(proved.filter(({ front }) => (front.proof ?? []).length === 0).map(({ file }) => file)).toEqual([]);
  });

  it('gives the AI assistant feature a proof list', () => {
    const assistant = entries('src/content/features').find(({ file }) => file.endsWith('10-ai-assistant.md'));
    expect(assistant?.front.proof?.length ?? 0).toBeGreaterThan(0);
  });

  it.skipIf(!present)('finds every proof path in the app repo', () => {
    const missing = proved.flatMap(({ file, front }) =>
      (front.proof ?? []).filter((path) => !existsSync(join(APP, path))).map((path) => `${file}: ${path}`),
    );
    expect(missing).toEqual([]);
  });
});
