import { fillTokens, hasEngineToken, type Engine } from './list';

// Token filling for structured content (spec 0013, AC-7, AC-8). Pure: a loader
// hands in a collection entry's data and the fields that may hold tokens, and
// gets back the filled data or every problem at once, each naming file and field.

/** A field that fills tokens, by dot path (`meta.description`), with the caps its filled text must meet. */
export interface TokenField {
  readonly min?: number | undefined;
  readonly max?: number | undefined;
}

export type TokenFields = Readonly<Record<string, TokenField>>;

export type FillResult<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly problems: readonly string[] };

type Plain = string | number | boolean | null | undefined | readonly Plain[] | { readonly [key: string]: Plain };

/** Every string in the data with its dot path; array items use their index (`rows.2.what`). */
const strings = (value: unknown, path: string): readonly { readonly path: string; readonly text: string }[] => {
  if (typeof value === 'string') return [{ path, text: value }];
  if (Array.isArray(value)) return value.flatMap((item, index) => strings(item, path === '' ? `${index}` : `${path}.${index}`));
  if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
    return Object.entries(value).flatMap(([key, item]) => strings(item, path === '' ? key : `${path}.${key}`));
  }
  return [];
};

/** Returns a copy of `data` with the string at `path` replaced. */
const setAt = (data: unknown, path: readonly string[], text: string): unknown => {
  const [head, ...rest] = path;
  if (head === undefined) return text;
  if (Array.isArray(data)) return data.map((item, index) => (`${index}` === head ? setAt(item, rest, text) : item));
  if (data !== null && typeof data === 'object') {
    return { ...(data as Record<string, unknown>), [head]: setAt((data as Record<string, unknown>)[head], rest, text) };
  }
  return data;
};

const capProblem = (where: string, length: number, { min, max }: TokenField): string | undefined => {
  if (min !== undefined && length < min) return `${where} is ${length} characters once filled, under its minimum of ${min}.`;
  if (max !== undefined && length > max) return `${where} is ${length} characters once filled, over its cap of ${max}.`;
  return undefined;
};

/**
 * Fills the engine tokens in `fields` and checks each filled string against its
 * caps (AC-8). A token anywhere else in the data is a problem (AC-7), so it can't
 * ship raw. `file` names the source in every message.
 */
export const fillContent = <T>(data: T, fields: TokenFields, engines: readonly Engine[], file: string): FillResult<T> => {
  const found = strings(data as Plain, '');
  const stray = found
    .filter(({ path, text }) => fields[path] === undefined && hasEngineToken(text))
    .map(({ path }) => `${file} ${path} holds an engine token, but this field does not fill tokens.`);

  const filled = found
    .filter(({ path }) => fields[path] !== undefined)
    .map(({ path, text }) => {
      const where = `${file} ${path}`;
      try {
        return { path, text: fillTokens(text, engines, { markdown: false, where }), problem: undefined };
      } catch (error) {
        return { path, text, problem: error instanceof Error ? error.message : String(error) };
      }
    });
  const tokenProblems = filled.flatMap(({ problem }) => (problem === undefined ? [] : [problem]));
  const caps = filled.flatMap(({ path, text, problem }) => {
    const field = fields[path];
    if (problem !== undefined || field === undefined) return [];
    const cap = capProblem(`${file} ${path}`, text.length, field);
    return cap === undefined ? [] : [cap];
  });

  const problems = [...stray, ...tokenProblems, ...caps];
  if (problems.length > 0) return { ok: false, problems };
  const value = filled.reduce<unknown>((acc, { path, text }) => setAt(acc, path.split('.'), text), data);
  return { ok: true, value: value as T };
};
