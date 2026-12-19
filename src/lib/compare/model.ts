// The compare grid model (spec 0011, AC-4, AC-5, AC-18). Pure: lib/compare/load.ts
// hands in the page copy and the tool files, and gets back the rows, tools, cells,
// numbered sources and the oldest checked date. Home #25 can render a subset of
// the same model without copying a fact.

import { compareProblem } from './rules';

/** The seven fact rows, in the only order the page file may list them. */
export const COMPARE_ROWS = ['mongodb', 'price', 'license', 'edits', 'databases', 'builtOn', 'platforms'] as const;
export type CompareRowId = (typeof COMPARE_ROWS)[number];

/** `info` is a plain fact with no icon; the other three draw the Features level icons. */
export const CELL_LEVELS = ['yes', 'partly', 'no', 'info'] as const;
export type CellLevel = (typeof CELL_LEVELS)[number];

/** Long enough for `Free with limits (2 tabs, 2 windows); license from $99`. */
export const CELL_TEXT_MAX = 64;

/** The text of a cell no official page backs (AC-6). */
export const NOT_STATED = 'Not stated';

export interface CompareSource {
  readonly id: string;
  readonly title: string;
  /** A competitor's official page. */
  readonly url?: string | undefined;
  /** A file in the app repo, for DH Studio. */
  readonly path?: string | undefined;
}

export interface CompareCell {
  readonly level: CellLevel;
  readonly text: string;
  readonly source: string | null;
  readonly checked: Date;
}

export interface CompareNote {
  readonly wins: string;
  readonly differs: string;
  readonly bestFor: string;
}

export interface CompareTool {
  /** The file name, for example `tableplus`. */
  readonly id: string;
  readonly name: string;
  readonly edition: string | null;
  readonly order: number;
  readonly self: boolean;
  readonly site: string;
  readonly note?: CompareNote | undefined;
  readonly sources: readonly CompareSource[];
  /** Keyed by row id. A missing key is a rule problem, so the type allows it. */
  readonly cells: Readonly<Record<string, CompareCell | undefined>>;
}

export interface CompareRowLabel {
  readonly id: CompareRowId;
  readonly label: string;
}

export interface GridTool {
  readonly id: string;
  readonly name: string;
  readonly edition: string | null;
  /** `DBeaver Community`: the name with its edition, for labels. */
  readonly label: string;
  readonly self: boolean;
  readonly site: string;
  readonly note?: CompareNote | undefined;
}

export interface GridCell {
  readonly tool: string;
  readonly level: CellLevel;
  readonly text: string;
  /** The Sources list number; absent on a `Not stated` cell. */
  readonly footnote?: number | undefined;
}

export interface GridRow {
  readonly id: CompareRowId;
  readonly label: string;
  /** One cell per tool, in tool order. */
  readonly cells: readonly GridCell[];
}

export interface GridSource {
  readonly number: number;
  readonly tool: string;
  readonly toolLabel: string;
  readonly title: string;
  readonly href: string;
  /** The latest `checked` among the cells that cite it. */
  readonly checked: Date;
}

export interface CompareModel {
  readonly rows: readonly GridRow[];
  readonly tools: readonly GridTool[];
  readonly sources: readonly GridSource[];
  readonly oldestChecked: Date;
}

export type ModelResult = { readonly ok: true; readonly value: CompareModel } | { readonly ok: false; readonly problem: string };

/** The tools in display order: DH Studio first, then by `order`. */
export const orderTools = (tools: readonly CompareTool[]): readonly CompareTool[] =>
  tools.toSorted((a, b) => Number(b.self) - Number(a.self) || a.order - b.order);

export const toolLabel = (tool: Pick<CompareTool, 'name' | 'edition'>): string =>
  tool.edition === null ? tool.name : `${tool.name} ${tool.edition}`;

/** Where a source links: its official URL, or the proof file on GitHub. */
export const sourceHref = (source: CompareSource, repoUrl: string): string =>
  source.url ?? `${repoUrl}/blob/HEAD/${source.path ?? ''}`;

const latest = (dates: readonly Date[]): Date => new Date(Math.max(...dates.map((date) => date.getTime())));
const oldest = (dates: readonly Date[]): Date => new Date(Math.min(...dates.map((date) => date.getTime())));

/**
 * Builds the grid (AC-2 to AC-5, AC-18). Sources are numbered by tool order, then
 * by their order in the tool's file, so a recheck of one tool never renumbers
 * another's; a source cited by several cells keeps one number. A source no cell
 * cites is left out. Never throws: a broken file comes back as a problem string.
 */
export const compareModel = (
  rows: readonly CompareRowLabel[],
  tools: readonly CompareTool[],
  repoUrl: string,
): ModelResult => {
  const problem = compareProblem(rows, tools);
  if (problem !== undefined) return { ok: false, problem };

  const ordered = orderTools(tools);
  const cellsOf = (tool: CompareTool): readonly CompareCell[] =>
    rows.flatMap((row) => {
      const cell = tool.cells[row.id];
      return cell === undefined ? [] : [cell];
    });

  const cited = ordered.flatMap((tool) =>
    tool.sources
      .map((source) => ({ tool, source, citing: cellsOf(tool).filter((cell) => cell.source === source.id) }))
      .filter(({ citing }) => citing.length > 0),
  );
  const sources: readonly GridSource[] = cited.map(({ tool, source, citing }, index) => ({
    number: index + 1,
    tool: tool.id,
    toolLabel: toolLabel(tool),
    title: source.title,
    href: sourceHref(source, repoUrl),
    checked: latest(citing.map((cell) => cell.checked)),
  }));
  const numberOf = (toolId: string, sourceId: string | null): number | undefined =>
    sourceId === null ? undefined : cited.findIndex(({ tool, source }) => tool.id === toolId && source.id === sourceId) + 1;

  const gridRows: readonly GridRow[] = rows.map((row) => ({
    id: row.id,
    label: row.label,
    cells: ordered.map((tool) => {
      // compareProblem has checked every tool holds every row.
      const cell = tool.cells[row.id] as CompareCell;
      return { tool: tool.id, level: cell.level, text: cell.text, footnote: numberOf(tool.id, cell.source) };
    }),
  }));

  return {
    ok: true,
    value: {
      rows: gridRows,
      tools: ordered.map((tool) => ({
        id: tool.id,
        name: tool.name,
        edition: tool.edition,
        label: toolLabel(tool),
        self: tool.self,
        site: tool.site,
        note: tool.note,
      })),
      sources,
      oldestChecked: oldest(ordered.flatMap(cellsOf).map((cell) => cell.checked)),
    },
  };
};
