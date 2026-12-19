import { describe, expect, it } from 'vitest';
import { supportMatrix } from '../../src/lib/features/support';
import { engineList, fillTokens, type Engine } from '../../src/lib/engines/list';
import { connectLinks, engineColumns, enginesPayload, guideProblems, homeRows, type HomeRowCopy } from '../../src/lib/engines/views';
import { realEngines } from './real-engines';

// What each page draws from the engine file (spec 0013, AC-5, AC-6, AC-8, AC-10 to AC-12).

const rowFor = (engine: string): HomeRowCopy => ({ engine, what: `${engine} text`, fields: [{ name: 'a', type: 'b' }] });
const realRows = ['mongodb', 'sqlite', 'postgresql', 'mysql', 'mariadb'].map(rowFor);

const guidePages = [
  '/docs/connect/sqlite/',
  '/docs/connect/postgresql/',
  '/docs/connect/mysql/',
  '/docs/connect/mongodb/',
  '/docs/connect/documentdb/',
  '/docs/connect/ssh-tunnel/',
];
const labels = new Map([
  ['/docs/connect/sqlite/', 'SQLite'],
  ['/docs/connect/postgresql/', 'PostgreSQL'],
  ['/docs/connect/mysql/', 'MySQL and MariaDB'],
  ['/docs/connect/mongodb/', 'MongoDB'],
  ['/docs/connect/documentdb/', 'Amazon DocumentDB'],
]);

/** A fixture engine kept off the site (AC-11). */
const oracle: Engine = {
  id: 'oracle',
  name: 'Oracle',
  appKind: 'oracle',
  icon: 'sqlite',
  guide: '/docs/connect/oracle/',
  onSite: false,
  compatible: [{ name: 'Oracle Autonomous', short: 'Autonomous', appKind: 'autonomous' }],
};
const withOracle = [...realEngines.slice(0, 2), oracle, ...realEngines.slice(2)];

describe('homeRows (AC-5)', () => {
  it('draws the rows in file order with name and icon from the file', () => {
    const result = homeRows(realEngines, realRows);
    expect(result.ok && result.value.map((row) => [row.name, row.icon, row.what])).toEqual([
      ['SQLite', 'sqlite', 'sqlite text'],
      ['PostgreSQL', 'postgresql', 'postgresql text'],
      ['MySQL', 'mysql', 'mysql text'],
      ['MariaDB', 'mariadb', 'mariadb text'],
      ['MongoDB', 'mongodb', 'mongodb text'],
    ]);
  });

  it('names a missing, an unknown and a repeated row', () => {
    const rows = [...realRows.filter((row) => row.engine !== 'mysql'), rowFor('documentdb'), rowFor('sqlite')];
    const result = homeRows(realEngines, rows);
    expect(result.ok).toBe(false);
    const problem = result.ok ? '' : result.problem;
    expect(problem).toContain('missing mysql');
    expect(problem).toContain('not on the site: documentdb');
    expect(problem).toContain('more than once: sqlite');
  });
});

describe('engineColumns (AC-6)', () => {
  it('is the on site engines in file order, MongoDB with its second line', () => {
    expect(engineColumns(realEngines).map((column) => [column.key, column.name, column.also])).toEqual([
      ['sqlite', 'SQLite', undefined],
      ['postgresql', 'PostgreSQL', undefined],
      ['mysql', 'MySQL', undefined],
      ['mariadb', 'MariaDB', undefined],
      ['mongodb', 'MongoDB', 'Amazon DocumentDB too'],
    ]);
  });
});

describe('connectLinks (AC-8)', () => {
  it('gives one link per distinct guide in file order, DocumentDB right after MongoDB', () => {
    expect(connectLinks(realEngines, labels)).toEqual([
      { label: 'SQLite', href: '/docs/connect/sqlite/' },
      { label: 'PostgreSQL', href: '/docs/connect/postgresql/' },
      { label: 'MySQL and MariaDB', href: '/docs/connect/mysql/' },
      { label: 'MongoDB', href: '/docs/connect/mongodb/' },
      { label: 'Amazon DocumentDB', href: '/docs/connect/documentdb/' },
    ]);
  });
});

describe('guideProblems (AC-10)', () => {
  it('passes the real file', () => {
    expect(guideProblems(realEngines, guidePages)).toEqual([]);
  });

  it('names an engine whose guide is not a docs page, compatible entries too', () => {
    const broken = realEngines.map((engine) =>
      engine.id === 'mongodb' ? { ...engine, compatible: engine.compatible.map((item) => ({ ...item, guide: '/docs/connect/docdb/' })) } : engine,
    );
    expect(guideProblems(broken, guidePages)).toEqual([
      'src/content/engines/engines.yaml: "mongodb > Amazon DocumentDB" points its guide at /docs/connect/docdb/, which is not a docs page.',
    ]);
  });
});

describe('an engine with onSite: false (AC-11, AC-12)', () => {
  it('is absent from every token output', () => {
    const outputs = [
      engineList(withOracle, { join: 'and' }),
      engineList(withOracle, { join: 'or' }),
      engineList(withOracle, { join: 'comma' }),
      fillTokens('{engineLinks:or}', withOracle, { markdown: true, where: 'test' }),
      fillTokens('{engineLinks:or}', withOracle, { markdown: false, where: 'test' }),
    ];
    outputs.forEach((output) => {
      expect(output).not.toContain('Oracle');
      expect(output).not.toContain('Autonomous');
    });
    expect(outputs[0]).toBe(engineList(realEngines, { join: 'and' }));
  });

  it('gets no diagram box, matrix column, count or Connect link', () => {
    const rows = homeRows(withOracle, realRows);
    expect(rows.ok && rows.value.map((row) => row.name)).not.toContain('Oracle');
    const columns = engineColumns(withOracle);
    expect(columns.map((column) => column.key)).not.toContain('oracle');
    expect(supportMatrix([], columns).columns).toHaveLength(5);
    expect(connectLinks(withOracle, labels).map((link) => link.href)).not.toContain('/docs/connect/oracle/');
  });

  it('still makes the rows fail when home.yaml gives it a box', () => {
    expect(homeRows(withOracle, [...realRows, rowFor('oracle')]).ok).toBe(false);
  });

  it('stays in /engines.json, in file order', () => {
    const payload = enginesPayload(withOracle);
    expect(payload.engines.map((engine) => engine.id)).toEqual(['sqlite', 'postgresql', 'oracle', 'mysql', 'mariadb', 'mongodb']);
    expect(payload.engines[2]).toEqual({
      id: 'oracle',
      name: 'Oracle',
      appKind: 'oracle',
      onSite: false,
      compatible: [{ name: 'Oracle Autonomous', short: 'Autonomous', appKind: 'autonomous' }],
    });
  });
});

describe('enginesPayload (AC-12)', () => {
  it('lists the real file with only the published fields', () => {
    expect(enginesPayload(realEngines).engines.at(-1)).toEqual({
      id: 'mongodb',
      name: 'MongoDB',
      appKind: 'mongodb',
      onSite: true,
      compatible: [{ name: 'Amazon DocumentDB', short: 'DocumentDB', appKind: 'documentdb' }],
    });
  });
});
