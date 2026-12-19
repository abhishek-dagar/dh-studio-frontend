import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { fillContent } from '../engines/content';
import { allEngines } from '../engines/load';
import { repoUrl } from '../site';
import { CELL_TEXT_MAX, compareModel, type CompareModel, type CompareTool } from './model';
import { staleCells, staleLine, toolFile } from './rules';

// Loads the compare collections (spec 0011). The one edge of lib/compare: it reads
// the files, fills DH Studio's engine list (spec 0013, AC-13), throws on a broken
// fact (AC-15) and logs stale cells (AC-16). Everything it calls is pure.

export type ComparePageData = CollectionEntry<'comparePage'>['data'];

export interface CompareData {
  readonly page: ComparePageData;
  readonly model: CompareModel;
  /** The filled tool files, for Home's short table (spec 0014.3), which picks its own rows. */
  readonly tools: readonly CompareTool[];
}

const PAGE_FILE = 'src/content/compare/compare-page.yaml';

/** Only a Databases cell may name the engines through a token, and it keeps the cell cap once filled. */
const TOOL_TOKEN_FIELDS = { 'cells.databases.text': { max: CELL_TEXT_MAX } } as const;

const loadCompare = async (): Promise<CompareData> => {
  const [page, entries, engines] = await Promise.all([
    getEntry('comparePage', 'comparePage'),
    getCollection('compareTools'),
    allEngines,
  ]);
  if (page === undefined) throw new Error(`[compare] No "comparePage" entry in ${PAGE_FILE}.`);

  const filled = entries.map(({ id, data }) => {
    const result = fillContent(data, TOOL_TOKEN_FIELDS, engines, toolFile(id));
    return result.ok ? { tool: { id, ...result.value } satisfies CompareTool, problems: [] } : { tool: undefined, problems: result.problems };
  });
  const tokenProblems = filled.flatMap(({ problems }) => problems);
  if (tokenProblems.length > 0) throw new Error(`[engines] ${tokenProblems.length} problem(s):\n${tokenProblems.join('\n')}`);
  const tools = filled.flatMap(({ tool }) => (tool === undefined ? [] : [tool]));

  const model = compareModel(page.data.rows, tools, repoUrl);
  if (!model.ok) throw new Error(model.problem);
  staleCells(tools, new Date()).forEach((cell) => console.warn(staleLine(cell)));
  return { page: page.data, model: model.value, tools };
};

/** The compare copy and grid, checked once per build. Home #25 reads the same model. */
export const compareData: Promise<CompareData> = loadCompare();
