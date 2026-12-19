import { describe, expect, it } from 'vitest';
import { fillContent } from '../../src/lib/engines/content';
import { realEngines } from './real-engines';

// Token filling for structured content (spec 0013, AC-7, AC-8).

const FILE = 'src/content/home/home.yaml';

describe('fillContent', () => {
  it('fills the token fields and leaves the rest alone', () => {
    const data = { meta: { title: 'DH Studio', description: 'A client for {engines}.' }, card: { row: '{engines:comma}' } };
    const result = fillContent(data, { 'meta.description': {}, 'card.row': { max: 56 } }, realEngines, FILE);
    expect(result).toEqual({
      ok: true,
      value: {
        meta: { title: 'DH Studio', description: 'A client for SQLite, PostgreSQL, MySQL, MariaDB and MongoDB (Amazon DocumentDB too).' },
        card: { row: 'SQLite, PostgreSQL, MySQL, MariaDB, MongoDB, DocumentDB' },
      },
    });
  });

  it('does not change the data it was given', () => {
    const data = { hero: { subline: '{engines}' } };
    fillContent(data, { 'hero.subline': {} }, realEngines, FILE);
    expect(data.hero.subline).toBe('{engines}');
  });

  it('refuses a token in a field that does not fill tokens, naming file and field (AC-7)', () => {
    const result = fillContent({ hero: { headline: 'Works with {engines}' } }, {}, realEngines, FILE);
    expect(result).toEqual({
      ok: false,
      problems: [`${FILE} hero.headline holds an engine token, but this field does not fill tokens.`],
    });
  });

  it('finds a stray token inside a list', () => {
    const result = fillContent({ rows: [{ what: 'fine' }, { what: '{engines:or}' }] }, {}, realEngines, FILE);
    expect(result.ok ? [] : result.problems).toEqual([`${FILE} rows.1.what holds an engine token, but this field does not fill tokens.`]);
  });

  it('refuses an unknown token, naming file and field (AC-7)', () => {
    const result = fillContent({ meta: { description: 'For {engines:all}.' } }, { 'meta.description': {} }, realEngines, FILE);
    expect(result.ok).toBe(false);
    expect(result.ok ? '' : result.problems[0]).toContain(`Unknown token {engines:all} in ${FILE} meta.description`);
  });

  it('checks the filled length against the cap, naming the field (AC-8)', () => {
    const result = fillContent({ card: { row: '{engines:comma}, Redis' } }, { 'card.row': { max: 56 } }, realEngines, FILE);
    expect(result).toEqual({ ok: false, problems: [`${FILE} card.row is 62 characters once filled, over its cap of 56.`] });
  });

  it('checks the filled length against the minimum', () => {
    const result = fillContent({ meta: { description: '{engines}' } }, { 'meta.description': { min: 80 } }, realEngines, FILE);
    expect(result.ok ? [] : result.problems).toEqual([`${FILE} meta.description is 70 characters once filled, under its minimum of 80.`]);
  });
});
