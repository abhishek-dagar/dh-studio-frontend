import { describe, expect, it } from 'vitest';
import { formatVs, joinNames, parseVs, selectLine, whereTokens } from '../../src/lib/compare/vs';

const ids = ['dbeaver', 'tableplus', 'beekeeper', 'compass'] as const;

describe('parseVs (AC-13)', () => {
  it('picks every tool with no vs', () => {
    expect(parseVs('', ids)).toEqual(ids);
  });

  it('applies known ids in tool order', () => {
    expect(parseVs('?vs=compass,tableplus', ids)).toEqual(['tableplus', 'compass']);
  });

  it('ignores unknown ids', () => {
    expect(parseVs('?vs=compass,foo', ids)).toEqual(['compass']);
  });

  it('shows all four when none are known or vs is empty', () => {
    expect(parseVs('?vs=foo', ids)).toEqual(ids);
    expect(parseVs('?vs=', ids)).toEqual(ids);
  });

  it('reads an encoded comma', () => {
    expect(parseVs('?vs=tableplus%2Ccompass', ids)).toEqual(['tableplus', 'compass']);
  });
});

describe('formatVs (AC-13)', () => {
  it('writes the pick in tool order', () => {
    expect(formatVs(['compass', 'tableplus'], ids)).toBe('?vs=tableplus,compass');
  });

  it('drops vs when every tool is picked', () => {
    expect(formatVs(ids, ids)).toBe('');
    expect(formatVs(ids, ids, '?vs=compass')).toBe('');
  });

  it('keeps other parameters', () => {
    expect(formatVs(['compass'], ids, '?ref=home&vs=dbeaver')).toBe('?vs=compass&ref=home');
    expect(formatVs(ids, ids, '?ref=home')).toBe('?ref=home');
  });

  it('round trips through parseVs', () => {
    expect(parseVs(formatVs(['dbeaver', 'beekeeper'], ids), ids)).toEqual(['dbeaver', 'beekeeper']);
  });
});

describe('joinNames', () => {
  it('joins with commas and the last word', () => {
    expect(joinNames(['TablePlus'], 'and')).toBe('TablePlus');
    expect(joinNames(['TablePlus', 'MongoDB Compass'], 'and')).toBe('TablePlus and MongoDB Compass');
    expect(joinNames(['A', 'B', 'C'], 'and')).toBe('A, B and C');
  });
});

describe('whereTokens', () => {
  const text = (tokens: readonly { readonly text: string }[]) => tokens.map((token) => token.text).join('');

  it('lists every tool when all are picked', () => {
    expect(text(whereTokens(ids, ids, 'tool'))).toBe("tool in ('dbeaver', 'tableplus', 'beekeeper', 'compass')");
  });

  it('uses = for one tool', () => {
    expect(text(whereTokens(['compass'], ids, 'tool'))).toBe("tool = 'compass'");
  });

  it('uses in for several, in tool order', () => {
    expect(text(whereTokens(['compass', 'tableplus'], ids, 'tool'))).toBe("tool in ('tableplus', 'compass')");
  });
});

describe('another parameter', () => {
  const engines = ['sqlite', 'postgresql', 'mongodb'];

  it('reads and writes its own parameter and leaves vs alone', () => {
    expect(parseVs('?engine=mongodb&vs=sqlite', engines, 'engine')).toEqual(['mongodb']);
    expect(formatVs(['sqlite', 'mongodb'], engines, '?vs=compass', 'engine')).toBe('?engine=sqlite,mongodb&vs=compass');
  });
});

describe('selectLine', () => {
  it('names the lead column, then the ids as columns', () => {
    expect(selectLine('fact', ['dh-studio', 'tableplus'])).toBe('select fact, dh_studio, tableplus');
  });
});
