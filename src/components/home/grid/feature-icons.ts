import Blocks from '@lucide/astro/icons/blocks';
import Command from '@lucide/astro/icons/command';
import GitCompare from '@lucide/astro/icons/git-compare';
import KeyRound from '@lucide/astro/icons/key-round';
import Network from '@lucide/astro/icons/network';
import SquareTerminal from '@lucide/astro/icons/square-terminal';

// The lucide icons a Home grid card may name in its `icon` field (spec 0014.2,
// AC-7), imported one by one. Importing lucide's whole barrel pulls ~1,900 modules
// into the dev server and broke the first request after a dependency re-optimize.
// To use a new icon, import it here under its kebab case lucide name.
export const featureIcons = {
  blocks: Blocks,
  command: Command,
  'git-compare': GitCompare,
  'key-round': KeyRound,
  network: Network,
  'square-terminal': SquareTerminal,
} as const;

type FeatureIconName = keyof typeof featureIcons;

const isFeatureIcon = (name: string): name is FeatureIconName => Object.hasOwn(featureIcons, name);

/** The icon for a feature entry, or a build error naming the entry and the file to add it to. */
export const featureIcon = (id: string, name: string | undefined): (typeof featureIcons)[FeatureIconName] => {
  if (name !== undefined && isFeatureIcon(name)) return featureIcons[name];
  throw new Error(`[features] ${id}: no grid icon "${name ?? ''}". Import it in src/components/home/grid/feature-icons.ts.`);
};
