import { describe, expect, it } from 'vitest';
import { engineList, fillTokens, hasEngineToken, type Engine } from '../../src/lib/engines/list';
import { engineProblems } from '../../src/lib/engines/rules';
import { realEngines } from './real-engines';

const offSite: Engine = { id: 'oracle', name: 'Oracle', appKind: 'oracle', onSite: false, compatible: [] };

describe('the real engine file', () => {
  it('holds the five engines in order with DocumentDB under MongoDB (AC-4)', () => {
    expect(realEngines.map((engine) => engine.id)).toEqual(['sqlite', 'postgresql', 'mysql', 'mariadb', 'mongodb']);
    expect(realEngines.every((engine) => engine.onSite)).toBe(true);
    expect(realEngines[4]?.compatible.map((item) => item.appKind)).toEqual(['documentdb']);
  });

  it('has no problems', () => {
    expect(engineProblems(realEngines)).toEqual([]);
  });
});

describe('engineList (AC-7)', () => {
  it('joins with and', () => {
    expect(engineList(realEngines, { join: 'and' })).toBe(
      'SQLite, PostgreSQL, MySQL, MariaDB and MongoDB (Amazon DocumentDB too)',
    );
  });

  it('joins with or', () => {
    expect(engineList(realEngines, { join: 'or' })).toBe(
      'SQLite, PostgreSQL, MySQL, MariaDB or MongoDB (Amazon DocumentDB too)',
    );
  });

  it('lists compatible engines as their own items by short name with comma', () => {
    expect(engineList(realEngines, { join: 'comma' })).toBe('SQLite, PostgreSQL, MySQL, MariaDB, MongoDB, DocumentDB');
  });

  it('links each name to its guide in Markdown', () => {
    expect(engineList(realEngines, { join: 'or', links: 'markdown' })).toBe(
      '[SQLite](/docs/connect/sqlite/), [PostgreSQL](/docs/connect/postgresql/), [MySQL](/docs/connect/mysql/), ' +
        '[MariaDB](/docs/connect/mysql/) or [MongoDB](/docs/connect/mongodb/) ' +
        '([Amazon DocumentDB](/docs/connect/documentdb/) too)',
    );
  });

  it('links each name to its guide as <a> elements', () => {
    expect(engineList(realEngines.slice(0, 2), { join: 'or', links: 'html' })).toBe(
      '<a href="/docs/connect/sqlite/">SQLite</a> or <a href="/docs/connect/postgresql/">PostgreSQL</a>',
    );
  });

  it('leaves an engine off the site out of every list (AC-11)', () => {
    const withOff = [...realEngines, offSite];
    for (const join of ['and', 'or', 'comma'] as const) {
      expect(engineList(withOff, { join })).toBe(engineList(realEngines, { join }));
      expect(engineList(withOff, { join, links: 'html' })).not.toContain('Oracle');
    }
  });
});

describe('engineList short (spec 0014, AC-12)', () => {
  const extra = (id: string, name: string): Engine => ({ id, name, appKind: id, icon: id, onSite: true, compatible: [] });
  const [sqlite, postgresql, mysql] = realEngines;
  const firstThree = [sqlite, postgresql, mysql].filter((engine): engine is Engine => engine !== undefined);

  it('names the first three and counts the rest, compatible engines folded under their parent', () => {
    expect(engineList(realEngines, { join: 'short' })).toBe('SQLite, PostgreSQL, MySQL and 2 more engines');
  });

  it('grows the count when an engine is added', () => {
    expect(engineList([...realEngines, extra('redis', 'Redis')], { join: 'short' })).toBe(
      'SQLite, PostgreSQL, MySQL and 3 more engines',
    );
  });

  it('says one more engine when exactly one is left over', () => {
    expect(engineList([...firstThree, extra('redis', 'Redis')], { join: 'short' })).toBe(
      'SQLite, PostgreSQL, MySQL and 1 more engine',
    );
  });

  it('lists three or fewer engines in full with no more part', () => {
    expect(engineList(firstThree, { join: 'short' })).toBe('SQLite, PostgreSQL and MySQL');
    expect(engineList(firstThree.slice(0, 1), { join: 'short' })).toBe('SQLite');
  });

  it('counts only engines on the site', () => {
    expect(engineList([...firstThree, offSite], { join: 'short' })).toBe('SQLite, PostgreSQL and MySQL');
  });
});

describe('fillTokens (AC-7)', () => {
  const where = 'src/content/home/home.yaml hero.subline';

  it('fills every token', () => {
    expect(fillTokens('For {engines}.', realEngines, { markdown: false, where })).toBe(
      'For SQLite, PostgreSQL, MySQL, MariaDB and MongoDB (Amazon DocumentDB too).',
    );
    expect(fillTokens('{engines:comma}', realEngines, { markdown: false, where })).toBe(
      'SQLite, PostgreSQL, MySQL, MariaDB, MongoDB, DocumentDB',
    );
    expect(fillTokens('For {engines:short}.', realEngines, { markdown: false, where })).toBe(
      'For SQLite, PostgreSQL, MySQL and 2 more engines.',
    );
    expect(fillTokens('Pick {engineLinks:or}.', realEngines, { markdown: true, where })).toContain(
      '[SQLite](/docs/connect/sqlite/)',
    );
  });

  it('leaves other placeholders alone', () => {
    expect(fillTokens('Download for {os}', realEngines, { markdown: false, where })).toBe('Download for {os}');
  });

  it('throws on an unknown token, naming the file and field', () => {
    expect(() => fillTokens('{engines:and}', realEngines, { markdown: false, where })).toThrow(
      /Unknown token \{engines:and\} in src\/content\/home\/home\.yaml hero\.subline/,
    );
    expect(() => fillTokens('{engineLinks}', realEngines, { markdown: false, where })).toThrow(/engineLinks/);
  });

  it('spots tokens', () => {
    expect(hasEngineToken('Works with {engines}')).toBe(true);
    expect(hasEngineToken('Works with SQLite')).toBe(false);
  });
});

describe('engineProblems (AC-4)', () => {
  it('names an entry that repeats an appKind, across parents and compatible entries', () => {
    const repeated: Engine = { id: 'docdb', name: 'DocDB', appKind: 'documentdb', icon: 'mongodb', onSite: true, compatible: [] };
    const problems = engineProblems([...realEngines, repeated]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/"docdb" repeats appKind "documentdb"/);
  });

  it('names an on site engine with no icon, and allows one off the site', () => {
    const noIcon: Engine = { id: 'oracle', name: 'Oracle', appKind: 'oracle', onSite: true, compatible: [] };
    expect(engineProblems([...realEngines, noIcon])[0]).toMatch(/"oracle" is on the site but has no icon/);
    expect(engineProblems([...realEngines, offSite])).toEqual([]);
  });
});
