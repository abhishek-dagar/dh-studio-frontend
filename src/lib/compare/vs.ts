// A where filter's pick in the URL (spec 0011, AC-13): `?vs=tableplus,compass` on
// Compare, `?engine=postgresql,mongodb` on Features. Pure. Ids are matched against
// the known list only, so nothing from the URL reaches the page.

/** The picked ids in `ids` order. Unknown ids are dropped; none known means all. */
export const parseVs = (search: string, ids: readonly string[], param = 'vs'): readonly string[] => {
  const raw = new URLSearchParams(search).get(param);
  if (raw === null) return ids;
  const asked = raw.split(',').map((id) => id.trim());
  const picked = ids.filter((id) => asked.includes(id));
  return picked.length === 0 ? ids : picked;
};

/**
 * The page's query string for a pick, keeping any other parameters: no `vs` when
 * every tool is picked (or none, which the picker never allows), else the ids in
 * `ids` order. Returns `''` or a string starting with `?`.
 */
export const formatVs = (picked: readonly string[], ids: readonly string[], search = '', param = 'vs'): string => {
  const kept = ids.filter((id) => picked.includes(id));
  const others = new URLSearchParams(search);
  others.delete(param);
  const rest = others.toString();
  const vs = kept.length === 0 || kept.length === ids.length ? '' : `${param}=${kept.join(',')}`;
  const query = [vs, rest].filter((part) => part !== '').join('&');
  return query === '' ? '' : `?${query}`;
};

/** `a`, `a and b`, `a, b and c`. */
export const joinNames = (names: readonly string[], and: string): string =>
  names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} ${and} ${names[names.length - 1]}`;

export interface WhereToken {
  readonly kind: 'keyword' | 'string' | 'punctuation' | 'ident';
  readonly text: string;
}

/**
 * The where clause of the pane's query: `tool in ('tableplus', 'compass')`, or
 * `tool = 'compass'` for one. With every item picked it lists them all, so the
 * query always says what the grid shows.
 */
export const whereTokens = (picked: readonly string[], ids: readonly string[], column: string): readonly WhereToken[] => {
  const kept = ids.filter((id) => picked.includes(id));
  if (kept.length === 0) return [];
  if (kept.length === 1) {
    return [
      { kind: 'ident', text: column },
      { kind: 'punctuation', text: ' = ' },
      { kind: 'string', text: `'${kept[0]}'` },
    ];
  }
  return [
    { kind: 'ident', text: column },
    { kind: 'keyword', text: ' in ' },
    { kind: 'punctuation', text: '(' },
    ...kept.flatMap((id, index): readonly WhereToken[] => [
      ...(index === 0 ? [] : [{ kind: 'punctuation' as const, text: ', ' }]),
      { kind: 'string', text: `'${id}'` },
    ]),
    { kind: 'punctuation', text: ')' },
  ];
};

/** An id as a query column: `dh-studio` becomes `dh_studio`. */
export const columnName = (id: string): string => id.replace(/-/g, '_');

/** The pane's select line for the picked ids: `select fact, dh_studio, tableplus`. */
export const selectLine = (lead: string, columns: readonly string[]): string =>
  `select ${[lead, ...columns.map(columnName)].join(', ')}`;
