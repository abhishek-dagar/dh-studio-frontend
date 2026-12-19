// The engines schema diagram layout (spec 0003, AC-24, Lane rule). Pure, so
// Engines.astro only maps the result to grid placement and anchor names, and
// adding an engine to the content never touches the component.

/**
 * The icon keys an engine in src/content/engines/engines.yaml may name; each one
 * has an SVG in editor/engine-icons.ts. Only the icon registry: which engines exist
 * is the engine file's job (spec 0013).
 */
export const ENGINE_ICONS = ['sqlite', 'postgresql', 'mysql', 'mariadb', 'mongodb'] as const;

export type EngineIcon = (typeof ENGINE_ICONS)[number];

export type DiagramSide = 'left' | 'right';

export interface EnginePlacement {
  /** The engine's icon key, also its hub link row name and its anchor suffix. */
  readonly key: string;
  /** Index 0 goes left, then the sides alternate. */
  readonly side: DiagramSide;
  /** Position within its side, from 0, top to bottom. */
  readonly sideIndex: number;
  /** The lane's step away from the gutter's middle toward the boxes; 0 is nearest the middle. */
  readonly lane: number;
  readonly hubAnchor: string;
  readonly engineAnchor: string;
}

export interface DiagramLayout {
  readonly engines: readonly EnginePlacement[];
  /** Grid rows the taller side needs. */
  readonly rowsPerSide: number;
}

/**
 * The lane for the engine at `sideIndex` on a side holding `count` engines.
 * Engines in the top half step down to their rows and those in the bottom half
 * step up, so a stub never crosses a neighbour's lane.
 */
export const laneFor = (sideIndex: number, count: number): number =>
  sideIndex < Math.ceil(count / 2) ? sideIndex : count - 1 - sideIndex;

export const diagramLayout = (rows: readonly { readonly icon: string }[]): DiagramLayout => {
  const leftCount = Math.ceil(rows.length / 2);
  const rightCount = Math.floor(rows.length / 2);

  const engines = rows.map(({ icon }, index): EnginePlacement => {
    const side: DiagramSide = index % 2 === 0 ? 'left' : 'right';
    const sideIndex = Math.floor(index / 2);
    return {
      key: icon,
      side,
      sideIndex,
      lane: laneFor(sideIndex, side === 'left' ? leftCount : rightCount),
      hubAnchor: `--hub-${icon}`,
      engineAnchor: `--engine-${icon}`,
    };
  });

  return { engines, rowsPerSide: leftCount };
};

/** How many engines the stacked diagram (below lg) draws in full; the rest fold into one "+N" box. */
export const COMPACT_SHOWN = 3;

export interface CompactSplit<T> {
  /** Drawn as full tables. */
  readonly shown: readonly T[];
  /** Listed by icon and name in the "+N" box; empty when everything fits. */
  readonly more: readonly T[];
}

/** Splits the rows for the stacked diagram, in content order. */
export const compactSplit = <T>(rows: readonly T[], shown: number = COMPACT_SHOWN): CompactSplit<T> => ({
  shown: rows.slice(0, shown),
  more: rows.slice(shown),
});
