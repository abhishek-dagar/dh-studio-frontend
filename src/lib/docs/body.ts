import { guideGroup } from './nav';

// The guide body split (spec 0009, Markers). Pure: the page passes the rendered
// Markdown in and gets back HTML parts with the blocks between them. A line
// holding only `{name}` renders to `<p>{name}</p>`, as privacy's `{files}` does.

/** Every block a guide can place, one component each in components/docs/. */
export const MARKERS = [
  'downloads',
  'install-command',
  'launch-tip',
  'requirements',
  'screenshot',
  'data-files',
  'shortcuts',
] as const;

export type Marker = (typeof MARKERS)[number];

/** A block part; `shot` names one of the guide's `shots` for a `{screenshot:<name>}` line (spec 0015). */
export type Part =
  | { readonly kind: 'html'; readonly html: string }
  | { readonly kind: 'block'; readonly name: Marker; readonly shot?: string | undefined };

export type Result<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: string };

export interface MarkerRules {
  readonly allowed: readonly Marker[];
  readonly required: readonly Marker[];
}

const INSTALL_MARKERS: readonly Marker[] = ['downloads', 'install-command', 'launch-tip', 'requirements'];

/** Which markers a guide may and must hold, from its id and its `screenshot` flag (spec 0009, Markers table; spec 0010, AC-6). */
export const markerRulesFor = (id: string, screenshot: boolean): MarkerRules => {
  if (guideGroup(id) === 'install') return { allowed: INSTALL_MARKERS, required: INSTALL_MARKERS };
  // A guide's own block, plus {screenshot} when it shows a picture (spec 0010, AC-6).
  const own: readonly Marker[] = id === 'app/data' ? ['data-files'] : id === 'app/shortcuts' ? ['shortcuts'] : [];
  const markers: readonly Marker[] = screenshot ? [...own, 'screenshot'] : own;
  return { allowed: markers, required: markers };
};

// `{name}`, or `{screenshot:<shot>}` for one of the guide's named pictures (spec 0015).
const MARKER_LINE = /<p>\{([a-z][a-z0-9-]*)(?::([a-z][a-z0-9-]*))?\}<\/p>/g;

const isMarker = (name: string): name is Marker => (MARKERS as readonly string[]).includes(name);

/**
 * Splits the body at its marker lines (AC-7, AC-12). An unknown, repeated or
 * not allowed marker, or a missing required one, is an error the page turns
 * into a build failure naming the file. `shots` are the guide's named pictures
 * (spec 0015): each must sit on its own `{screenshot:<name>}` line, exactly once.
 */
export const splitGuide = (
  html: string,
  allowed: readonly Marker[],
  required: readonly Marker[],
  shots: readonly string[] = [],
): Result<readonly Part[]> => {
  const found = [...html.matchAll(MARKER_LINE)].map((match) => ({
    start: match.index ?? 0,
    end: (match.index ?? 0) + match[0].length,
    name: match[1] ?? '',
    shot: match[2],
  }));
  const token = (marker: { readonly name: string; readonly shot?: string | undefined }): string =>
    marker.shot === undefined ? marker.name : `${marker.name}:${marker.shot}`;
  const plain = found.filter((marker) => marker.shot === undefined).map((marker) => marker.name);
  const named = found.flatMap((marker) => (marker.shot === undefined ? [] : [marker.shot]));
  const tokens = found.map(token);

  const unknown = found.find((marker) => !isMarker(marker.name) || (marker.shot !== undefined && marker.name !== 'screenshot'));
  if (unknown !== undefined) return { ok: false, error: `has an unknown marker {${token(unknown)}}` };

  const repeated = tokens.find((name, index) => tokens.indexOf(name) !== index);
  if (repeated !== undefined) return { ok: false, error: `has {${repeated}} more than once` };

  const stray = named.find((shot) => !shots.includes(shot));
  if (stray !== undefined) return { ok: false, error: `has {screenshot:${stray}}, but its \`shots\` has no "${stray}"` };

  const outside = plain.find((name) => !(allowed as readonly string[]).includes(name));
  if (outside !== undefined) {
    const may = allowed.length === 0 ? 'no markers' : allowed.map((name) => `{${name}}`).join(', ');
    return { ok: false, error: `has {${outside}}, which is not allowed here (this guide may hold ${may})` };
  }

  const missing = required.find((name) => !plain.includes(name));
  if (missing !== undefined) return { ok: false, error: `needs a line holding only {${missing}}` };

  const unplaced = shots.find((shot) => !named.includes(shot));
  if (unplaced !== undefined) return { ok: false, error: `needs a line holding only {screenshot:${unplaced}}` };

  // The HTML before each marker, then after the last one; blank chunks are dropped.
  const starts = [0, ...found.map((marker) => marker.end)];
  const parts = starts.flatMap((from, index): Part[] => {
    const block = found[index];
    const chunk = html.slice(from, block?.start ?? html.length);
    return [
      ...(chunk.trim() === '' ? [] : [{ kind: 'html' as const, html: chunk }]),
      ...(block === undefined ? [] : [{ kind: 'block' as const, name: block.name as Marker, shot: block.shot }]),
    ];
  });
  return { ok: true, value: parts };
};
