// The engine list every page and sentence reads (spec 0013, AC-7, AC-11). Pure:
// lib/engines/load.ts loads the `engines` collection and hands it here.

import { COMPACT_SHOWN, compactSplit } from '../home/engines';

export interface CompatibleEngine {
  /** `Amazon DocumentDB`. */
  readonly name: string;
  /** `DocumentDB`, used where engines are listed one by one. */
  readonly short: string;
  readonly appKind: string;
  readonly guide?: string | undefined;
}

export interface Engine {
  readonly id: string;
  readonly name: string;
  /** The app's DbKind serde value. */
  readonly appKind: string;
  readonly icon?: string | undefined;
  readonly guide?: string | undefined;
  readonly onSite: boolean;
  readonly compatible: readonly CompatibleEngine[];
}

export type EngineJoin = 'and' | 'or' | 'comma' | 'short';

export interface EngineListOptions {
  readonly join: EngineJoin;
  /** Link each name to its guide: Markdown links, or `<a>` elements. Off by default. */
  readonly links?: 'markdown' | 'html' | undefined;
}

/** The engines a visitor sees, in file order. */
export const onSiteEngines = (engines: readonly Engine[]): readonly Engine[] => engines.filter((engine) => engine.onSite);

const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const linked = (name: string, guide: string | undefined, links: EngineListOptions['links']): string => {
  if (links === undefined || guide === undefined) return links === 'html' ? escapeHtml(name) : name;
  return links === 'markdown' ? `[${name}](${guide})` : `<a href="${escapeHtml(guide)}">${escapeHtml(name)}</a>`;
};

/** `MongoDB (Amazon DocumentDB too)`: a parent with its compatible engines folded in. */
const withCompatible = (engine: Engine, links: EngineListOptions['links']): string => {
  const parent = linked(engine.name, engine.guide, links);
  if (engine.compatible.length === 0) return parent;
  const names = engine.compatible.map((item) => linked(item.name, item.guide, links));
  return `${parent} (${joinWords(names, 'and')} too)`;
};

/** `a, b and c`. */
const joinWords = (items: readonly string[], word: 'and' | 'or'): string =>
  items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} ${word} ${items[items.length - 1]}`;

/**
 * `SQLite, PostgreSQL, MySQL and 2 more engines` (spec 0014, AC-12): the first
 * engines the Home diagram draws in full, then a count of the rest, split by the
 * same `compactSplit`, so the two always agree. Three or fewer list them all.
 */
const shortList = (engines: readonly Engine[], links: EngineListOptions['links']): string => {
  const { shown, more } = compactSplit(engines, COMPACT_SHOWN);
  const names = shown.map((engine) => withCompatible(engine, links));
  if (more.length === 0) return joinWords(names, 'and');
  return `${names.join(', ')} and ${more.length} more ${more.length === 1 ? 'engine' : 'engines'}`;
};

/**
 * The on site engines as one phrase, in file order. `and` and `or` fold compatible
 * engines under their parent; `comma` lists them as their own items by `short`;
 * `short` names the first few and counts the rest.
 */
export const engineList = (engines: readonly Engine[], { join, links }: EngineListOptions): string => {
  const shown = onSiteEngines(engines);
  if (join === 'short') return shortList(shown, links);
  if (join === 'comma') {
    return shown
      .flatMap((engine) => [
        linked(engine.name, engine.guide, links),
        ...engine.compatible.map((item) => linked(item.short, item.guide, links)),
      ])
      .join(', ');
  }
  return joinWords(
    shown.map((engine) => withCompatible(engine, links)),
    join,
  );
};

/** Every token a content string may hold, and the list it becomes. */
const TOKENS: Readonly<Record<string, Omit<EngineListOptions, 'links'> & { readonly linked: boolean }>> = {
  '{engines}': { join: 'and', linked: false },
  '{engines:or}': { join: 'or', linked: false },
  '{engineLinks:or}': { join: 'or', linked: true },
  '{engines:comma}': { join: 'comma', linked: false },
  '{engines:short}': { join: 'short', linked: false },
};

export const ENGINE_TOKENS: readonly string[] = Object.keys(TOKENS);

/** Anything shaped like an engine token, known or not, so a typo fails instead of rendering raw. */
const TOKEN_PATTERN = /\{engine[A-Za-z]*(?::[A-Za-z]*)?\}/g;

/** Whether a string holds anything shaped like an engine token. */
export const hasEngineToken = (text: string): boolean => new RegExp(TOKEN_PATTERN.source).test(text);

export interface FillOptions {
  /** Linked tokens become Markdown links (docs pages) or `<a>` elements (everything else). */
  readonly markdown: boolean;
  /** Where the string lives, for the error: `src/content/home/home.yaml hero.subline`. */
  readonly where: string;
}

/**
 * Replaces each engine token with its list (AC-7). An unknown token is a content
 * mistake that must not ship, so it throws naming the file and field, and the build fails.
 */
export const fillTokens = (text: string, engines: readonly Engine[], { markdown, where }: FillOptions): string =>
  text.replace(TOKEN_PATTERN, (token) => {
    const rule = TOKENS[token];
    if (rule === undefined) {
      throw new Error(`[engines] Unknown token ${token} in ${where}. Known tokens: ${ENGINE_TOKENS.join(', ')}.`);
    }
    return engineList(engines, { join: rule.join, links: rule.linked ? (markdown ? 'markdown' : 'html') : undefined });
  });
