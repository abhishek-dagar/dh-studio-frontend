import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { engineList, hasEngineToken, onSiteEngines, type Engine } from '../../src/lib/engines/list';
import { ENGINES_PATH, realEngines } from './real-engines';

// The content scan (spec 0013, AC-9): no line in src/content/ names every on site
// engine by hand, so the engine list lives only in engines.yaml. Also catches a
// token in a file that never fills tokens, which would render raw.

const CONTENT = 'src/content';

/** Files whose token fields the build fills and checks (lib/home/load.ts, features.astro, lib/docs/load.ts, lib/compare/load.ts). */
const CHECKED_AT_BUILD = [
  'src/content/home/home.yaml',
  'src/content/compare/tools/dh-studio.yaml',
  'src/content/features-page/features-page.yaml',
  'src/content/docs-index/docs-index.yaml',
];

/** Fields that describe a capture, so they may name what the picture shows. */
const CAPTURE_FIELD = /^\s*-?\s*(alt|screenshotAlt)\s*:/;

const filesUnder = (dir: string): readonly string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });

const contentFiles = filesUnder(CONTENT).filter((path) => /\.(ya?ml|md|mdx|json)$/.test(path) && path !== ENGINES_PATH);

interface Line {
  readonly file: string;
  readonly number: number;
  readonly text: string;
  /** Inside a Markdown file's frontmatter. */
  readonly frontmatter: boolean;
}

const linesOf = (file: string): readonly Line[] => {
  const lines = readFileSync(file, 'utf8').split('\n');
  const markdown = file.endsWith('.md') || file.endsWith('.mdx');
  const fenceEnd = markdown && lines[0] === '---' ? lines.indexOf('---', 1) : -1;
  return lines.map((text, index) => ({ file, number: index + 1, text, frontmatter: index <= fenceEnd }));
};

/** A line's sentences, so "on the PostgreSQL ... forms. SQLite has none." reads as two subsets. */
const sentences = (text: string): readonly string[] => text.split(/(?<=[.!?])\s+/);

/** Lines with a sentence that names every on site engine by `name`, outside a token and a capture field. */
export const handListedLines = (files: readonly string[], engines: readonly Engine[], read = linesOf): readonly string[] => {
  const names = onSiteEngines(engines).map((engine) => engine.name);
  return files
    .flatMap((file) => read(file))
    .filter(({ text }) => !CAPTURE_FIELD.test(text) && sentences(text).some((part) => names.every((name) => part.includes(name))))
    .map(({ file, number }) => `${file}:${number} names every engine by hand; use a token such as {engines}.`);
};

/** Token lines in a place nothing fills: any file but the build checked ones, or a docs guide's body. */
export const unfilledTokenLines = (files: readonly string[], read = linesOf): readonly string[] =>
  files
    .filter((file) => !CHECKED_AT_BUILD.includes(file))
    .flatMap((file) => read(file))
    .filter(({ file, text, frontmatter }) => {
      const docsBody = file.startsWith('src/content/docs/') && !frontmatter;
      return !docsBody && hasEngineToken(text);
    })
    .map(({ file, number }) => `${file}:${number} holds an engine token, but nothing fills tokens there.`);

describe('the content scan (AC-9)', () => {
  it('finds no line in src/content/ that names every engine by hand', () => {
    expect(handListedLines(contentFiles, realEngines)).toEqual([]);
  });

  it('finds no token where nothing fills it', () => {
    expect(unfilledTokenLines(contentFiles)).toEqual([]);
  });

  it('catches a hand written list, naming file and line', () => {
    const read = (file: string): readonly Line[] => [
      { file, number: 1, text: 'title: Guides', frontmatter: false },
      { file, number: 2, text: 'Works with SQLite, PostgreSQL, MySQL, MariaDB and MongoDB.', frontmatter: false },
    ];
    expect(handListedLines(['src/content/faq/01-what.md'], realEngines, read)).toEqual([
      'src/content/faq/01-what.md:2 names every engine by hand; use a token such as {engines}.',
    ]);
  });

  it('allows a subset of the engines and capture descriptions', () => {
    const read = (file: string): readonly Line[] => [
      { file, number: 1, text: 'title: A client for SQLite, PostgreSQL, MySQL and MongoDB', frontmatter: false },
      { file, number: 2, text: "  alt: 'A result that reads SQLite, PostgreSQL, MySQL, MariaDB, MongoDB'", frontmatter: false },
      { file, number: 3, text: 'screenshotAlt: The picker with SQLite, PostgreSQL, MySQL, MariaDB and MongoDB', frontmatter: true },
      { file, number: 4, text: 'The tab is on the PostgreSQL, MySQL, MariaDB and MongoDB forms. SQLite has none.', frontmatter: false },
    ];
    expect(handListedLines(['src/content/home/home.yaml'], realEngines, read)).toEqual([]);
  });

  it('catches a token in a docs guide frontmatter or a file nothing fills', () => {
    const read = (file: string): readonly Line[] => [{ file, number: 3, text: 'description: Connect to {engines:or}.', frontmatter: true }];
    expect(unfilledTokenLines(['src/content/docs/connect/sqlite.md', 'src/content/faq/01-what.md'], read)).toEqual([
      'src/content/docs/connect/sqlite.md:3 holds an engine token, but nothing fills tokens there.',
      'src/content/faq/01-what.md:3 holds an engine token, but nothing fills tokens there.',
    ]);
  });
});

describe('the website README (AC-9)', () => {
  it('names the same engines as {engines} on line 3', () => {
    const line = readFileSync('README.md', 'utf8').split('\n')[2] ?? '';
    expect(line).toContain(engineList(realEngines, { join: 'and' }));
  });
});
