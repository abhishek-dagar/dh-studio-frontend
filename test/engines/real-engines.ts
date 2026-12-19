import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import type { Engine } from '../../src/lib/engines/list';

// The real src/content/engines/engines.yaml with the schema's defaults applied
// (`onSite: true`, `compatible: []`), so tests see what the site shows (spec 0013).

export const ENGINES_PATH = 'src/content/engines/engines.yaml';

export const withDefaults = (entries: readonly Partial<Engine>[]): readonly Engine[] =>
  entries.map((entry) => ({ onSite: true, ...entry, compatible: entry.compatible ?? [] }) as Engine);

export const realEngines: readonly Engine[] = withDefaults(parse(readFileSync(ENGINES_PATH, 'utf8')) as readonly Partial<Engine>[]);
