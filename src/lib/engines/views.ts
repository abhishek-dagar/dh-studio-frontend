import { onSiteEngines, type Engine } from './list';

// What each page draws from the engine file (spec 0013, AC-5, AC-6, AC-8, AC-10,
// AC-12). Pure: pages and loaders pass the collections in and turn a problem
// into a build failure. Only on site engines reach a page; /engines.json lists all.

/** A Home diagram row as `home.yaml` writes it: keyed by engine id, its own copy only. */
export interface HomeRowCopy {
  readonly engine: string;
  readonly what: string;
  readonly fields: readonly { readonly name: string; readonly type: string }[];
}

export interface HomeRow extends Omit<HomeRowCopy, 'engine'> {
  readonly name: string;
  readonly icon: string;
}

export type ViewResult<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly problem: string };

/**
 * The diagram rows in file order, each with its name and icon from the file
 * (AC-5). The row ids must be exactly the on site engine ids.
 */
export const homeRows = (engines: readonly Engine[], rows: readonly HomeRowCopy[]): ViewResult<readonly HomeRow[]> => {
  const shown = onSiteEngines(engines);
  const ids = shown.map((engine) => engine.id);
  const keys = rows.map((row) => row.engine);
  const missing = ids.filter((id) => !keys.includes(id));
  const extra = keys.filter((key) => !ids.includes(key));
  const repeated = keys.filter((key, index) => keys.indexOf(key) !== index);
  if (missing.length + extra.length + repeated.length > 0) {
    const parts = [
      ...(missing.length > 0 ? [`missing ${missing.join(', ')}`] : []),
      ...(extra.length > 0 ? [`not on the site: ${extra.join(', ')}`] : []),
      ...(repeated.length > 0 ? [`more than once: ${[...new Set(repeated)].join(', ')}`] : []),
    ];
    return {
      ok: false,
      problem: `[engines] src/content/home/home.yaml engines.rows must hold one row per on site engine in src/content/engines/engines.yaml (${ids.join(', ')}): ${parts.join('; ')}.`,
    };
  }
  return {
    ok: true,
    value: shown.map((engine) => {
      const { engine: _engine, ...copy } = rows.find((row) => row.engine === engine.id)!;
      return { ...copy, name: engine.name, icon: engine.icon ?? engine.id };
    }),
  };
};

/** A Features matrix column, or an engine on a feature's line (AC-6). */
export interface EngineColumn {
  readonly key: string;
  readonly name: string;
  readonly icon: string;
  /** `Amazon DocumentDB too`, the compatible engines read under the parent; absent when it has none. */
  readonly also?: string | undefined;
}

export const engineColumns = (engines: readonly Engine[]): readonly EngineColumn[] =>
  onSiteEngines(engines).map((engine) => ({
    key: engine.id,
    name: engine.name,
    icon: engine.icon ?? engine.id,
    also: engine.compatible.length === 0 ? undefined : `${engine.compatible.map((item) => item.name).join(', ')} too`,
  }));

/** The guide paths on the site, parents first then their compatible engines, in file order. */
const siteGuides = (engines: readonly Engine[]): readonly { readonly owner: string; readonly guide: string | undefined }[] =>
  onSiteEngines(engines).flatMap((engine) => [
    { owner: engine.id, guide: engine.guide },
    ...engine.compatible.map((item) => ({ owner: `${engine.id} > ${item.name}`, guide: item.guide })),
  ]);

/** Every `guide` in the file, on site or not, that is not a docs page (AC-10). */
export const guideProblems = (engines: readonly Engine[], pages: readonly string[]): readonly string[] =>
  engines
    .flatMap((engine) => [
      { owner: engine.id, guide: engine.guide },
      ...engine.compatible.map((item) => ({ owner: `${engine.id} > ${item.name}`, guide: item.guide })),
    ])
    .filter(({ guide }) => guide !== undefined && !pages.includes(guide))
    .map(({ owner, guide }) => `src/content/engines/engines.yaml: "${owner}" points its guide at ${guide}, which is not a docs page.`);

/**
 * The docs index Connect links (AC-8): one per distinct guide, in file order,
 * compatible guides right after their parent, labelled with the guide's sidebar label.
 */
export const connectLinks = (
  engines: readonly Engine[],
  labels: ReadonlyMap<string, string>,
): readonly { readonly label: string; readonly href: string }[] =>
  siteGuides(engines)
    .flatMap(({ guide }) => (guide === undefined ? [] : [guide]))
    .filter((guide, index, all) => all.indexOf(guide) === index)
    .map((href) => ({ label: labels.get(href) ?? href, href }));

/** The body of /engines.json (AC-12): every engine in file order, on site or not. */
export interface EnginesPayload {
  readonly engines: readonly {
    readonly id: string;
    readonly name: string;
    readonly appKind: string;
    readonly onSite: boolean;
    readonly compatible: readonly { readonly name: string; readonly short: string; readonly appKind: string }[];
  }[];
}

export const enginesPayload = (engines: readonly Engine[]): EnginesPayload => ({
  engines: engines.map(({ id, name, appKind, onSite, compatible }) => ({
    id,
    name,
    appKind,
    onSite,
    compatible: compatible.map(({ name: itemName, short, appKind: itemKind }) => ({ name: itemName, short, appKind: itemKind })),
  })),
});
