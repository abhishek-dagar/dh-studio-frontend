import { describe, expect, it } from 'vitest';
import { homeComparison } from '../../src/lib/compare/home';
import type { CompareRowLabel } from '../../src/lib/compare/model';
import { day, other, rival, self, withCell, withoutCell } from './fixtures';

const REPO = 'https://github.com/example/repo';
const TODAY = day('2026-12-17');
const rows: readonly CompareRowLabel[] = [
  { id: 'mongodb', label: 'MongoDB in the free version' },
  { id: 'edits', label: 'Edits held until you commit' },
  { id: 'price', label: 'Price' },
];

const build = (tools = [other, rival, self], pick = { tools: ['rival', 'dh-studio'], rows }, today = TODAY) => {
  const result = homeComparison(tools, pick, REPO, today);
  if (!result.ok) throw new Error(result.problem);
  return result.value;
};

describe('homeComparison', () => {
  it('shows only the picked tools, DH Studio first, labeled with their edition', () => {
    expect(build().tools).toEqual([
      { id: 'dh-studio', label: 'DH Studio', self: true },
      { id: 'rival', label: 'Rival Community', self: false },
    ]);
  });

  it('keeps Home row order and labels, one cell per shown tool', () => {
    const table = build();
    expect(table.rows.map((row) => [row.id, row.label])).toEqual(rows.map((row) => [row.id, row.label]));
    expect(table.rows.every((row) => row.cells.map((cell) => cell.tool).join() === 'dh-studio,rival')).toBe(true);
  });

  it('links a competitor cell to its official page and a DH Studio cell to its proof file', () => {
    const [mongodb, edits, price] = build().rows;
    expect(mongodb?.cells[1]?.href).toBe('https://rival.example/pricing');
    expect(edits?.cells[1]?.href).toBe('https://rival.example/docs');
    expect(price?.cells[0]?.href).toBe(`${REPO}/blob/HEAD/LICENSE`);
  });

  it('leaves a Not stated cell unlinked', () => {
    const quiet = withCell(rival, 'mongodb', { source: null, level: 'info', text: 'Not stated' });
    expect(build([self, quiet]).rows[0]?.cells[1]?.href).toBeUndefined();
  });

  it('dates the table by the oldest shown cell only', () => {
    // self.price is 2026-11-01; rival.edits is 2026-12-01.
    expect(build().oldestChecked).toEqual(day('2026-11-01'));
    const noPrice = { tools: ['rival', 'dh-studio'], rows: rows.slice(0, 2) };
    expect(build(undefined, noPrice).oldestChecked).toEqual(day('2026-12-01'));
  });

  it('reports shown cells past the staleness limit, ignoring rows Home does not show', () => {
    const old = withCell(rival, 'databases', { checked: day('2025-01-01') });
    expect(build([self, old]).stale).toEqual([]);
    const oldShown = withCell(rival, 'price', { checked: day('2025-01-01') });
    expect(build([self, oldShown]).stale).toEqual([{ tool: 'rival', row: 'price', checked: day('2025-01-01') }]);
  });

  it('names an unknown tool id', () => {
    const result = homeComparison([self, rival], { tools: ['nope'], rows }, REPO, TODAY);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problem).toContain('`nope`');
  });

  it('names a missing shown cell and an unlisted source', () => {
    const missing = homeComparison([self, withoutCell(rival, 'edits')], { tools: ['rival'], rows }, REPO, TODAY);
    expect(!missing.ok && missing.problem).toContain('rival.yaml cells.edits: missing');
    const unlisted = homeComparison([self, withCell(rival, 'price', { source: 'ghost' })], { tools: ['rival'], rows }, REPO, TODAY);
    expect(!unlisted.ok && unlisted.problem).toContain('`ghost` is not listed');
  });
});
