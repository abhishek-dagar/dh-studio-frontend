// The short comparison on Home (spec 0014.3, AC-1, AC-2). Pure: Home hands in the
// filled tool files and its pick of tools and rows from home.yaml, and gets back
// the table with each cell's source link, the oldest checked date shown, and the
// shown cells that are past the Compare page's staleness limit. It reads the same
// fact files as /compare/, so a fact rechecked once updates both pages.

import { orderTools, sourceHref, toolLabel, type CellLevel, type CompareCell, type CompareRowLabel, type CompareTool } from './model';
import { STALE_DAYS, staleCells, toolFile, type StaleCell } from './rules';

export interface HomeComparisonPick {
  /** Tool file ids, for example `dbeaver`. Shown DH Studio first, then by each file's `order`. */
  readonly tools: readonly string[];
  /** Fact rows in display order, each with Home's own label. */
  readonly rows: readonly CompareRowLabel[];
}

export interface HomeTool {
  readonly id: string;
  /** `DBeaver Community`: the name with its edition. */
  readonly label: string;
  readonly self: boolean;
}

export interface HomeCell {
  readonly tool: string;
  readonly level: CellLevel;
  readonly text: string;
  /** The official page (or, for DH Studio, the proof file on GitHub); absent on a `Not stated` cell. */
  readonly href?: string | undefined;
  readonly checked: Date;
}

export interface HomeRow {
  readonly id: string;
  readonly label: string;
  /** One cell per tool, in tool order. */
  readonly cells: readonly HomeCell[];
}

export interface HomeComparison {
  readonly tools: readonly HomeTool[];
  readonly rows: readonly HomeRow[];
  /** The oldest `checked` among the shown cells: the table's "As of" month. */
  readonly oldestChecked: Date;
  /** Shown cells checked more than STALE_DAYS ago. Home logs them; the build goes on. */
  readonly stale: readonly StaleCell[];
}

export type HomeComparisonResult =
  | { readonly ok: true; readonly value: HomeComparison }
  | { readonly ok: false; readonly problem: string };

const HOME_FILE = 'src/content/home/home.yaml';

/**
 * Builds Home's table from the compare fact files. Never throws: an unknown tool,
 * a missing cell or a source id the file does not list comes back as a problem
 * naming the file and field. `today` decides which shown cells are stale.
 */
export const homeComparison = (
  tools: readonly CompareTool[],
  pick: HomeComparisonPick,
  repoUrl: string,
  today: Date,
): HomeComparisonResult => {
  const unknown = pick.tools.filter((id) => !tools.some((tool) => tool.id === id));
  if (unknown.length > 0) {
    return {
      ok: false,
      problem: `[home] ${HOME_FILE} comparison.tools: no compare file for ${unknown.map((id) => `\`${id}\``).join(', ')}. Each id is a file name in src/content/compare/tools/.`,
    };
  }
  if (pick.tools.length === 0 || pick.rows.length === 0) {
    return { ok: false, problem: `[home] ${HOME_FILE} comparison: list at least one tool and one row.` };
  }

  const shown = orderTools(tools.filter((tool) => pick.tools.includes(tool.id)));

  const problems = shown.flatMap((tool) =>
    pick.rows.flatMap((row) => {
      const cell = tool.cells[row.id];
      if (cell === undefined) return [`${toolFile(tool.id)} cells.${row.id}: missing, and Home shows this row.`];
      return cell.source !== null && !tool.sources.some((source) => source.id === cell.source)
        ? [`${toolFile(tool.id)} cells.${row.id}.source: \`${cell.source}\` is not listed in this file's sources.`]
        : [];
    }),
  );
  if (problems.length > 0) return { ok: false, problem: `[home] ${problems.length} comparison problem(s):\n${problems.join('\n')}` };

  const rows: readonly HomeRow[] = pick.rows.map((row) => ({
    id: row.id,
    label: row.label,
    cells: shown.map((tool) => {
      // Checked above: every shown tool holds every shown row.
      const cell = tool.cells[row.id] as CompareCell;
      const source = tool.sources.find((entry) => entry.id === cell.source);
      return {
        tool: tool.id,
        level: cell.level,
        text: cell.text,
        href: source === undefined ? undefined : sourceHref(source, repoUrl),
        checked: cell.checked,
      };
    }),
  }));

  const checked = rows.flatMap((row) => row.cells.map((cell) => cell.checked.getTime()));
  // Only the shown cells count toward staleness, so a recheck owed on /compare/ alone stays off Home's log.
  const shownCells = shown.map((tool) => ({
    ...tool,
    cells: Object.fromEntries(pick.rows.map((row) => [row.id, tool.cells[row.id]])),
  }));

  return {
    ok: true,
    value: {
      tools: shown.map((tool) => ({ id: tool.id, label: toolLabel(tool), self: tool.self })),
      rows,
      oldestChecked: new Date(Math.min(...checked)),
      stale: staleCells(shownCells, today, STALE_DAYS),
    },
  };
};
