// The compare fact rules (spec 0011, AC-15, AC-16). Pure: each problem names the
// file and the field, so a broken fact fails the build with a message you can act on.

import { CELL_TEXT_MAX, NOT_STATED, type CompareRowLabel, type CompareTool } from './model';

export const TOOLS_DIR = 'src/content/compare/tools';

export const toolFile = (id: string): string => `${TOOLS_DIR}/${id}.yaml`;

/** Days after which a cell's `checked` date logs a warning (AC-16). */
export const STALE_DAYS = 120;

const DAY_MS = 24 * 60 * 60 * 1000;

const setProblems = (tools: readonly CompareTool[]): readonly string[] => {
  const selves = tools.filter((tool) => tool.self);
  const lowest = Math.min(...tools.map((tool) => tool.order));
  const repeated = tools.filter((tool, index) => tools.findIndex((other) => other.order === tool.order) !== index);
  return [
    ...(selves.length === 1
      ? []
      : [`${TOOLS_DIR}/ has ${selves.length} tools with \`self: true\`; exactly one (DH Studio) must have it.`]),
    ...selves
      .filter((tool) => tool.order !== lowest)
      .map((tool) => `${toolFile(tool.id)} order: the self tool must have the lowest order, so it comes first.`),
    ...repeated.map((tool) => `${toolFile(tool.id)} order: ${tool.order} is used by another tool; each order is unique.`),
  ];
};

const sourceProblems = (tool: CompareTool): readonly string[] =>
  tool.sources.flatMap((source, index) => {
    const where = `${toolFile(tool.id)} sources.${index}`;
    if (tool.self) {
      return source.path === undefined || source.path.trim() === ''
        ? [`${where}.path: a DH Studio source needs the app repo path that proves it.`]
        : [];
    }
    return source.url === undefined || !source.url.startsWith('https://')
      ? [`${where}.url: a competitor source needs an https URL to its official page.`]
      : [];
  });

const cellProblems = (tool: CompareTool, rows: readonly CompareRowLabel[]): readonly string[] =>
  rows.flatMap((row) => {
    const where = `${toolFile(tool.id)} cells.${row.id}`;
    const cell = tool.cells[row.id];
    if (cell === undefined) return [`${where}: missing. Every tool needs a cell for each of the ${rows.length} rows.`];
    const text = cell.text.trim();
    return [
      ...(text === '' ? [`${where}.text: empty.`] : []),
      ...(cell.text.length > CELL_TEXT_MAX
        ? [`${where}.text: ${cell.text.length} characters, over the cap of ${CELL_TEXT_MAX}.`]
        : []),
      ...(cell.level !== 'info' && cell.source === null
        ? [`${where}.source: a \`${cell.level}\` cell needs a source.`]
        : []),
      ...(cell.source === null && cell.level === 'info' && text !== NOT_STATED
        ? [`${where}.source: a cell with no source must read \`${NOT_STATED}\`.`]
        : []),
      ...(cell.source !== null && !tool.sources.some((source) => source.id === cell.source)
        ? [`${where}.source: \`${cell.source}\` is not listed in this file's sources.`]
        : []),
    ];
  });

/** Every AC-15 problem, one per line, or undefined when the files are sound. Never throws. */
export const compareProblem = (rows: readonly CompareRowLabel[], tools: readonly CompareTool[]): string | undefined => {
  const problems = [
    ...setProblems(tools),
    ...tools.flatMap((tool) => [...sourceProblems(tool), ...cellProblems(tool, rows)]),
  ];
  return problems.length === 0 ? undefined : `[compare] ${problems.length} problem(s):\n${problems.join('\n')}`;
};

export interface StaleCell {
  readonly tool: string;
  readonly row: string;
  readonly checked: Date;
}

/** Cells checked more than `days` before `today` (AC-16). The page logs them; the build goes on. */
export const staleCells = (tools: readonly CompareTool[], today: Date, days = STALE_DAYS): readonly StaleCell[] =>
  tools.flatMap((tool) =>
    Object.entries(tool.cells).flatMap(([row, cell]) =>
      cell !== undefined && today.getTime() - cell.checked.getTime() > days * DAY_MS
        ? [{ tool: tool.id, row, checked: cell.checked }]
        : [],
    ),
  );

export const staleLine = ({ tool, row, checked }: StaleCell): string =>
  `[compare] ${toolFile(tool)} cells.${row} was checked on ${checked.toISOString().slice(0, 10)}, over ${STALE_DAYS} days ago. Recheck it against its source.`;
