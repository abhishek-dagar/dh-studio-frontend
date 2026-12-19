import type { Engine } from './list';

// Rules across the engine entries (spec 0013, AC-4). The schema checks one entry
// at a time and the file loader rejects a duplicate `id`; these check the set.
// Each problem names the entry, so a writer fixes them all in one pass.

export const ENGINES_FILE = 'src/content/engines/engines.yaml';

/** Ids used more than once, each named once. */
export const duplicateIds = (ids: readonly string[]): readonly string[] => [
  ...new Set(ids.filter((id, index) => ids.indexOf(id) !== index)),
];

export const engineProblems = (engines: readonly Engine[]): readonly string[] => {
  const kinds = engines.flatMap((engine) => [
    { appKind: engine.appKind, owner: engine.id },
    ...engine.compatible.map((item) => ({ appKind: item.appKind, owner: `${engine.id} > ${item.name}` })),
  ]);
  const duplicateKinds = kinds
    .filter(({ appKind }, index) => kinds.findIndex((other) => other.appKind === appKind) !== index)
    .map(
      ({ appKind, owner }) =>
        `${ENGINES_FILE}: "${owner}" repeats appKind "${appKind}"; each app DbKind belongs to one entry.`,
    );
  const missingIcons = engines
    .filter((engine) => engine.onSite && engine.icon === undefined)
    .map((engine) => `${ENGINES_FILE}: "${engine.id}" is on the site but has no icon.`);
  const repeatedIds = duplicateIds(engines.map((engine) => engine.id)).map(
    (id) => `${ENGINES_FILE}: the id "${id}" appears more than once; each engine id appears once.`,
  );
  return [...repeatedIds, ...duplicateKinds, ...missingIcons];
};
