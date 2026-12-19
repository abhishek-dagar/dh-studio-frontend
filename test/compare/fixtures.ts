import { COMPARE_ROWS, type CompareCell, type CompareRowLabel, type CompareTool } from '../../src/lib/compare/model';

// Small, valid compare files for the tests; each test breaks one thing.

export const rows: readonly CompareRowLabel[] = COMPARE_ROWS.map((id) => ({ id, label: `Label ${id}` }));

export const day = (iso: string): Date => new Date(`${iso}T00:00:00Z`);

const cell = (source: string, level: CompareCell['level'] = 'info', checked = '2026-12-17'): CompareCell => ({
  level,
  text: `Text from ${source}`,
  source,
  checked: day(checked),
});

const allCells = (source: string): Record<string, CompareCell> =>
  Object.fromEntries(COMPARE_ROWS.map((id) => [id, cell(source)]));

export const self: CompareTool = {
  id: 'dh-studio',
  name: 'DH Studio',
  edition: null,
  order: 0,
  self: true,
  site: 'https://github.com/example/repo',
  sources: [
    { id: 'license', title: 'LICENSE', path: 'LICENSE' },
    { id: 'code', title: 'Code', path: 'src/code.ts' },
  ],
  cells: { ...allCells('code'), price: { ...cell('license', 'yes'), checked: day('2026-11-01') } },
};

export const rival: CompareTool = {
  id: 'rival',
  name: 'Rival',
  edition: 'Community',
  order: 1,
  self: false,
  site: 'https://rival.example/',
  note: { wins: 'Wins', differs: 'Differs', bestFor: 'Best for' },
  sources: [
    { id: 'pricing', title: 'Pricing', url: 'https://rival.example/pricing' },
    { id: 'unused', title: 'Unused', url: 'https://rival.example/unused' },
    { id: 'docs', title: 'Docs', url: 'https://rival.example/docs' },
  ],
  cells: { ...allCells('pricing'), edits: { ...cell('docs', 'partly'), checked: day('2026-12-01') } },
};

export const other: CompareTool = {
  ...rival,
  id: 'other',
  name: 'Other',
  edition: null,
  order: 2,
  sources: [{ id: 'pricing', title: 'Pricing', url: 'https://other.example/pricing' }],
  cells: allCells('pricing'),
};

export const withCell = (tool: CompareTool, row: string, change: Partial<CompareCell>): CompareTool => ({
  ...tool,
  cells: { ...tool.cells, [row]: { ...(tool.cells[row] as CompareCell), ...change } },
});

export const withoutCell = (tool: CompareTool, row: string): CompareTool => ({
  ...tool,
  cells: Object.fromEntries(Object.entries(tool.cells).filter(([id]) => id !== row)),
});
