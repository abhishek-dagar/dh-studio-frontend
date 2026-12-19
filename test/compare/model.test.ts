import { describe, expect, it } from 'vitest';
import { compareModel, sourceHref, toolLabel } from '../../src/lib/compare/model';
import { day, other, rival, rows, self, withCell } from './fixtures';

const REPO = 'https://github.com/example/repo';

const build = (tools = [other, rival, self]) => {
  const result = compareModel(rows, tools, REPO);
  if (!result.ok) throw new Error(result.problem);
  return result.value;
};

describe('compareModel', () => {
  it('puts DH Studio first, then the tools by order', () => {
    expect(build().tools.map((tool) => tool.id)).toEqual(['dh-studio', 'rival', 'other']);
  });

  it('keeps the row order of the page file and one cell per tool', () => {
    const model = build();
    expect(model.rows.map((row) => row.id)).toEqual(rows.map((row) => row.id));
    expect(model.rows.every((row) => row.cells.length === 3)).toBe(true);
  });

  it('labels a tool with its edition', () => {
    expect(build().tools[1]?.label).toBe('Rival Community');
    expect(toolLabel({ name: 'DH Studio', edition: null })).toBe('DH Studio');
  });

  it('numbers sources by tool order, then file order, skipping uncited ones', () => {
    expect(build().sources.map((source) => `${source.number} ${source.tool} ${source.title}`)).toEqual([
      '1 dh-studio LICENSE',
      '2 dh-studio Code',
      '3 rival Pricing',
      '4 rival Docs',
      '5 other Pricing',
    ]);
  });

  it('gives a source cited by several cells one number', () => {
    const model = build();
    const rivalPricing = model.rows.flatMap((row) => row.cells).filter((cell) => cell.tool === 'rival' && cell.footnote === 3);
    expect(rivalPricing).toHaveLength(6);
  });

  it('never renumbers another tool when one tool gains a source', () => {
    const before = build().sources.filter((source) => source.tool !== 'other');
    const extra = { ...other, sources: [{ id: 'new', title: 'New', url: 'https://other.example/new' }, ...other.sources] };
    const after = build([self, rival, withCell(extra, 'price', { source: 'new' })]).sources.filter((source) => source.tool !== 'other');
    expect(after).toEqual(before);
  });

  it('links a DH Studio source to the repo file and a competitor to its URL', () => {
    const sources = build().sources;
    expect(sources[0]?.href).toBe(`${REPO}/blob/HEAD/LICENSE`);
    expect(sources[2]?.href).toBe('https://rival.example/pricing');
    expect(sourceHref({ id: 'x', title: 'X', path: 'a/b.rs' }, REPO)).toBe(`${REPO}/blob/HEAD/a/b.rs`);
  });

  it('dates a source by the latest cell citing it', () => {
    const tools = [self, withCell(rival, 'price', { checked: day('2026-10-01') }), other];
    expect(build(tools).sources.find((source) => source.tool === 'rival' && source.title === 'Pricing')?.checked).toEqual(day('2026-12-17'));
  });

  it('reports the oldest checked date of any cell', () => {
    expect(build().oldestChecked).toEqual(day('2026-11-01'));
  });

  it('leaves a Not stated cell without a footnote', () => {
    const tools = [self, withCell(rival, 'builtOn', { level: 'info', text: 'Not stated', source: null }), other];
    const cell = build(tools).rows.find((row) => row.id === 'builtOn')?.cells[1];
    expect(cell).toEqual({ tool: 'rival', level: 'info', text: 'Not stated', footnote: undefined });
  });

  it('returns the problem instead of throwing on a broken file', () => {
    const result = compareModel(rows, [rival, other], REPO);
    expect(result.ok).toBe(false);
  });
});
