import { describe, expect, it } from 'vitest';
import { compareProblem, staleCells, staleLine } from '../../src/lib/compare/rules';
import { day, other, rival, rows, self, withCell, withoutCell } from './fixtures';

const problem = (tools = [self, rival, other]) => compareProblem(rows, tools);

describe('compareProblem (AC-15)', () => {
  it('passes sound files', () => {
    expect(problem()).toBeUndefined();
  });

  it('names a missing row cell', () => {
    expect(problem([self, withoutCell(rival, 'platforms'), other])).toContain(
      'src/content/compare/tools/rival.yaml cells.platforms: missing.',
    );
  });

  it.each(['yes', 'partly', 'no'] as const)('needs a source on a %s cell', (level) => {
    expect(problem([self, withCell(rival, 'price', { level, source: null }), other])).toContain(
      `src/content/compare/tools/rival.yaml cells.price.source: a \`${level}\` cell needs a source.`,
    );
  });

  it('allows a Not stated info cell with no source (AC-6)', () => {
    expect(problem([self, withCell(rival, 'builtOn', { level: 'info', text: 'Not stated', source: null }), other])).toBeUndefined();
  });

  it('refuses any other unsourced text', () => {
    expect(problem([self, withCell(rival, 'builtOn', { level: 'info', text: 'Native', source: null }), other])).toContain(
      'cells.builtOn.source: a cell with no source must read `Not stated`.',
    );
  });

  it('names a source id the tool does not list', () => {
    expect(problem([self, withCell(rival, 'price', { source: 'missing' }), other])).toContain(
      'src/content/compare/tools/rival.yaml cells.price.source: `missing` is not listed',
    );
  });

  it('needs exactly one self tool', () => {
    expect(problem([rival, other])).toContain('has 0 tools with `self: true`');
    expect(problem([self, { ...self, id: 'twin', order: 5 }, rival])).toContain('has 2 tools with `self: true`');
  });

  it('needs the self tool first by order', () => {
    expect(problem([{ ...self, order: 9 }, rival, other])).toContain(
      'src/content/compare/tools/dh-studio.yaml order: the self tool must have the lowest order',
    );
  });

  it('refuses two tools with the same order', () => {
    expect(problem([self, rival, { ...other, order: 1 }])).toContain(
      'src/content/compare/tools/other.yaml order: 1 is used by another tool',
    );
  });

  it('refuses empty text and text over 64 characters', () => {
    expect(problem([self, withCell(rival, 'price', { text: ' ' }), other])).toContain('rival.yaml cells.price.text: empty.');
    expect(problem([self, withCell(rival, 'price', { text: 'x'.repeat(65) }), other])).toContain(
      'rival.yaml cells.price.text: 65 characters, over the cap of 64.',
    );
    expect(problem([self, withCell(rival, 'price', { text: 'x'.repeat(64) }), other])).toBeUndefined();
  });

  it('needs an https URL on a competitor source', () => {
    const plain = { ...rival, sources: [{ id: 'pricing', title: 'Pricing', url: 'http://rival.example/' }, ...rival.sources.slice(1)] };
    expect(problem([self, plain, other])).toContain('rival.yaml sources.0.url: a competitor source needs an https URL');
    const none = { ...rival, sources: [{ id: 'pricing', title: 'Pricing' }, ...rival.sources.slice(1)] };
    expect(problem([self, none, other])).toContain('rival.yaml sources.0.url');
  });

  it('needs a repo path on a DH Studio source', () => {
    const noPath = { ...self, sources: [{ id: 'license', title: 'LICENSE', url: 'https://example.com/' }, ...self.sources.slice(1)] };
    expect(problem([noPath, rival, other])).toContain('dh-studio.yaml sources.0.path: a DH Studio source needs the app repo path');
  });

  it('lists every problem at once', () => {
    const broken = withCell(withoutCell(rival, 'platforms'), 'price', { source: 'missing' });
    expect(problem([self, broken, other])).toMatch(/^\[compare\] 2 problem\(s\):/);
  });
});

describe('staleCells (AC-16)', () => {
  const today = day('2027-04-17');

  it('flags a cell checked 121 days before the build', () => {
    const tool = withCell(other, 'price', { checked: day('2026-12-17') });
    const fresh = { ...tool, cells: { price: tool.cells['price'] } };
    expect(staleCells([fresh], today)).toEqual([{ tool: 'other', row: 'price', checked: day('2026-12-17') }]);
  });

  it('keeps quiet at exactly 120 days', () => {
    const tool = { ...other, cells: { price: { ...(other.cells['price'] as NonNullable<(typeof other.cells)['price']>), checked: day('2026-12-18') } } };
    expect(staleCells([tool], today)).toEqual([]);
  });

  it('writes one line naming the tool, the row and the date', () => {
    expect(staleLine({ tool: 'other', row: 'price', checked: day('2026-12-17') })).toBe(
      '[compare] src/content/compare/tools/other.yaml cells.price was checked on 2026-12-17, over 120 days ago. Recheck it against its source.',
    );
  });
});
