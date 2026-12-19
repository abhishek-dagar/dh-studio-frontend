import { getCollection } from 'astro:content';
import type { Engine } from './list';
import { engineProblems } from './rules';

// Loads the `engines` collection (spec 0013). The one edge of lib/engines:
// everything it calls is pure. A broken rule fails the build here, naming every entry.

const loadEngines = async (): Promise<readonly Engine[]> => {
  const engines: readonly Engine[] = (await getCollection('engines'))
    .toSorted((a, b) => a.data.position - b.data.position)
    .map(({ id, data: { position: _position, ...data } }) => ({ id, ...data }));
  const problems = engineProblems(engines);
  if (problems.length > 0) throw new Error(`[engines] ${problems.length} problem(s):\n${problems.join('\n')}`);
  return engines;
};

/** Every engine in file order, checked once per build. */
export const allEngines: Promise<readonly Engine[]> = loadEngines();
