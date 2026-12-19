import type { ImageMetadata } from 'astro';
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { VERCEL_ENV } from 'astro:env/server';
import { fillContent } from '../engines/content';
import { allEngines } from '../engines/load';
import { connectLinks, guideProblems } from '../engines/views';
import { docsTree, guideHref, type DocsGuide, type DocsTree } from './nav';
import { docsProblems, type GuideFacts } from './rules';
import { byFileName, shotProblems } from './shots';

// Loads the docs collections for the docs pages (spec 0009). The one edge of
// lib/docs: everything it calls is pure. A broken rule fails the build here,
// naming every file at once (AC-12), so a writer fixes them in one pass.

export type DocsEntry = CollectionEntry<'docs'>;

/** Every docs capture by file name (`connect-postgresql.png`), each guide's pair named by its id (spec 0010, AC-4). */
export const docsShots: ReadonlyMap<string, ImageMetadata> = byFileName(
  Object.fromEntries(
    Object.entries(import.meta.glob<{ default: ImageMetadata }>('../../assets/screenshots/docs/*.png', { eager: true })).map(
      ([path, module]) => [path, module.default],
    ),
  ),
);
type DocsIndexFile = CollectionEntry<'docsIndex'>['data'];
type DocsLink = { readonly label: string; readonly href: string };

/** The docs index with tokens filled and every getting started step holding its links (spec 0013, AC-8). */
export type DocsIndex = Omit<DocsIndexFile, 'gettingStarted'> & {
  readonly gettingStarted: readonly { readonly title: string; readonly text: string; readonly links: readonly DocsLink[] }[];
};

const DOCS_INDEX_FILE = 'src/content/docs-index/docs-index.yaml';

export interface DocsData {
  readonly index: DocsIndex;
  readonly entries: readonly DocsEntry[];
  readonly tree: DocsTree;
}

/** The file a problem names. */
export const guideFile = (entry: DocsEntry): string => entry.filePath ?? `src/content/docs/${entry.id}.md`;

export const toGuide = (entry: DocsEntry): DocsGuide => ({
  id: entry.id,
  title: entry.data.title,
  description: entry.data.description,
  sidebarLabel: entry.data.sidebarLabel,
  order: entry.data.order,
  screenshot: entry.data.screenshot,
  os: entry.data.os,
});

const toFacts = (entry: DocsEntry): GuideFacts => ({
  id: entry.id,
  file: guideFile(entry),
  order: entry.data.order,
  os: entry.data.os,
  requirements: entry.data.requirements,
  screenshot: entry.data.screenshot,
  screenshotAlt: entry.data.screenshotAlt,
  shots: entry.data.shots,
});

export const loadDocs = async (): Promise<DocsData> => {
  const [index, entries, engines] = await Promise.all([getEntry('docsIndex', 'docsIndex'), getCollection('docs'), allEngines]);
  if (index === undefined) {
    throw new Error(
      '[docs] No "docsIndex" entry. Check that src/content/docs-index/docs-index.yaml holds one entry with the id "docsIndex". ' +
        'If src/content.config.ts was added while the dev server ran, restart it so the collection syncs.',
    );
  }

  // Engine names and the Connect links come from src/content/engines/engines.yaml (spec 0013, AC-8, AC-10).
  const filled = fillContent(index.data, { 'meta.description': { min: 50, max: 160 } }, engines, DOCS_INDEX_FILE);
  if (!filled.ok) throw new Error(`[engines] ${filled.problems.length} problem(s):\n${filled.problems.join('\n')}`);
  const pages = entries.map((entry) => guideHref(entry.id));
  const guides = guideProblems(engines, pages);
  if (guides.length > 0) throw new Error(`[engines] ${guides.length} problem(s):\n${guides.join('\n')}`);
  const labels = new Map(entries.map((entry) => [guideHref(entry.id), entry.data.sidebarLabel]));
  const engineLinks = connectLinks(engines, labels);
  const data: DocsIndex = {
    ...filled.value,
    gettingStarted: filled.value.gettingStarted.map(({ title, text, links }) => ({ title, text, links: links ?? engineLinks })),
  };

  const facts = entries.map(toFacts);
  const problems = [
    ...docsProblems(
      facts,
      data.groups.map((group) => group.key),
      data.gettingStarted.flatMap((step) => step.links.map((link) => link.href)),
    ),
    ...shotProblems(
      facts.map((guide) => ({ ...guide, shots: Object.keys(guide.shots ?? {}) })),
      docsShots,
      { production: VERCEL_ENV === 'production' },
    ),
  ];
  if (problems.length > 0) {
    throw new Error(`[docs] The guides break ${problems.length} rules (spec 0009, AC-12; spec 0010, AC-6 to AC-8; spec 0015):\n  ${problems.join('\n  ')}`);
  }

  return { index: data, entries, tree: docsTree(data.groups, entries.map(toGuide)) };
};
