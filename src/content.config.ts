import { defineCollection } from 'astro:content';
import { GITHUB_TOKEN, VERCEL_ENV } from 'astro:env/server';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { parse as parseYaml } from 'yaml';
import { CELL_LEVELS, COMPARE_ROWS } from './lib/compare/model';
import { NOTE_MAX, SUPPORT_LEVELS } from './lib/features/support';
import { duplicateIds, ENGINES_FILE } from './lib/engines/rules';
import { ENGINE_ICONS } from './lib/home/engines';
import { releasesLoader } from './lib/release/loader';
import { CARD_LIMITS } from './lib/seo/card';

// Home page content (spec 0003, Data model sketch). Validated at build time, so
// a missing or misspelled field fails the build instead of rendering blank.

const home = defineCollection({
  loader: file('src/content/home/home.yaml'),
  schema: z.object({
    meta: z.object({ title: z.string(), description: z.string() }),
    // The social card's words (spec 0004, AC-13). The caps keep the text inside the frame.
    card: z.object({
      comment: z.string().min(1).max(CARD_LIMITS.comment),
      query: z.string().min(1).max(CARD_LIMITS.query),
      row: z.string().min(1).max(CARD_LIMITS.row),
      alt: z.string().min(1).max(CARD_LIMITS.alt),
    }),
    // The hero (spec 0014, Content shape): headline, subhead, actions, trust line and video text.
    hero: z.object({
      headline: z.string().min(1),
      subline: z.string().min(1),
      trust: z.array(z.string().min(1)).min(1).max(4),
      star: z.string().min(1),
      allSystems: z.string().min(1),
      video: z.object({
        description: z.string().min(1),
        pause: z.string().min(1),
        play: z.string().min(1),
      }),
    }),
    query: z.object({
      otherComment: z.string(),
      yourSystemComment: z.string(),
      everySystem: z.string(),
      /** `{os}` is replaced by the system's name. */
      triggerLabel: z.string().includes('{os}'),
    }),
    download: z.object({
      fallback: z.string(),
      fallbackRow: z.string(),
      seeReleases: z.string(),
      allSystems: z.string(),
      hideTip: z.string(),
      rowLink: z.string(),
      rowsWord: z.string(),
      versionPrefix: z.string(),
      releasedWord: z.string(),
      // The download page's primary button, before the OS name (spec 0005, AC-2).
      detectedPrefix: z.string().min(1),
      // Home's status bar link to the download page (spec 0005, AC-19).
      pageLink: z.string().min(1),
    }),
    install: z.object({
      heading: z.string(),
      note: z.string(),
      unixLabel: z.string(),
      windowsLabel: z.string(),
      linuxNote: z.string(),
      copy: z.string(),
      copied: z.string(),
      copyFailed: z.string(),
    }),
    // The engines schema diagram (spec 0003, AC-17, AC-24). The caps keep every
    // diagram row on one line. Each row is keyed by an engine id in
    // src/content/engines/engines.yaml, which gives its name and icon (spec 0013,
    // AC-5); lib/engines/views.ts checks the rows match the on site engines.
    engines: z.object({
      heading: z.string(),
      hub: z.string().min(1).max(16),
      /** After `+N` in the stacked diagram's last box (below lg), for example `more engines`. */
      more: z.string().min(1).max(20),
      rows: z
        .array(
          z.object({
            engine: z.string().min(1),
            what: z.string(),
            fields: z
              .array(z.object({ name: z.string().min(1).max(16), type: z.string().min(1).max(12) }))
              .min(2)
              .max(3),
          }),
        )
        .min(1)
        .max(8),
    }),
    // `moreLink` starts each panel's link to its features page section (spec 0008, AC-8).
    // The benefits and the feature grid (spec 0014.2): the benefits heading is visually hidden.
    benefits: z.object({ heading: z.string().min(1) }),
    features: z.object({ heading: z.string().min(1), lead: z.string().min(1), moreLink: z.string().min(1), allLink: z.string().min(1) }),
    // The short comparison (spec 0014.3, AC-1, AC-2): which compare files and rows Home shows.
    // Cells come from src/content/compare/tools/, never from here.
    comparison: z.object({
      heading: z.string().min(1),
      caption: z.string().min(1),
      factHeader: z.string().min(1),
      /** Hidden at the end of each cell link: "(source for DBeaver Community)". */
      sourceLabel: z.string().includes('{tool}'),
      /** "As of December 2026". */
      asOf: z.string().min(1),
      fullLink: z.string().min(1),
      tools: z.array(z.string().min(1)).min(2).max(5),
      rows: z
        .array(z.object({ id: z.enum(COMPARE_ROWS), label: z.string().min(1) }))
        .min(1)
        .max(COMPARE_ROWS.length),
    }),
    questions: z.object({ heading: z.string() }),
    // The closing call (spec 0014.3, AC-6): the h2 comment line and the link to the install strip.
    closing: z.object({ comment: z.string(), install: z.string().min(1) }),
  }),
});

// The download page (spec 0005, Data model sketch). One entry, id `download`.
// A missing or empty field fails the build and names it (AC-23).
const text = z.string().min(1);

const download = defineCollection({
  loader: file('src/content/download/download.yaml'),
  schema: z.object({
    meta: z.object({ title: text, description: text }),
    heading: text,
    skipNote: text,
    hashMissing: text,
    copyHash: text,
    /** `{file}` is replaced by the file name. */
    copyHashLabel: text.includes('{file}'),
    launch: z.object({ heading: text, note: text }),
    links: z.object({ releaseNotes: text, olderVersions: text }),
  }),
});

// The not found page (spec 0006, Data model sketch). One entry, id `notFound`.
// A missing or empty field fails the build and names it (AC-7).
const notFound = defineCollection({
  loader: file('src/content/not-found/not-found.yaml'),
  schema: z.object({
    meta: z.object({ title: text, description: text }),
    headline: text,
    subline: text,
    editor: z.object({
      tab: text,
      table: text,
      fallbackPath: text,
      columns: z.tuple([text, text]),
      empty: text,
      running: text,
      rows: text,
      code: text,
    }),
    buttons: z.object({ home: text, download: text }),
  }),
});

// The privacy notice (spec 0007, Data model sketch). One Markdown entry, id
// `privacy`: the body is the notice, the frontmatter holds the facts most likely
// to drift. A missing or invalid field fails the build and names it (AC-3).
const PLACEHOLDER_DOMAINS = ['example.com', 'example.org', 'example.net'];

const privacy = defineCollection({
  loader: glob({ pattern: 'privacy.md', base: './src/content/privacy' }),
  schema: z.object({
    meta: z.object({ title: text, description: text }),
    /** Set by hand when the meaning changes, not on every edit. */
    updated: z.coerce.date(),
    /** The app version the facts were checked against. */
    appVersion: z.string().regex(/^\d+\.\d+\.\d+$/, 'appVersion must look like 0.5.6'),
    operator: text,
    contact: z.email().refine((email) => !PLACEHOLDER_DOMAINS.includes(email.split('@')[1]?.toLowerCase() ?? ''), {
      message: 'contact is a placeholder address; set the real privacy contact',
    }),
    files: z.array(z.object({ name: text, holds: text, encrypted: z.boolean() })).min(1),
  }),
});

// The features page copy (spec 0008, AC-11). One entry, id `featuresPage`.
// A missing or empty field fails the build and names it.
const featuresPage = defineCollection({
  loader: file('src/content/features-page/features-page.yaml'),
  schema: z.object({
    title: text,
    description: text,
    tab: text,
    comment: text,
    lead: text,
    caption: text,
    levels: z.object({ full: text, partial: text, none: text }),
    worksWith: text,
    lineNotes: z.object({ partial: text, none: text }),
    capabilitiesHeading: text,
    indexLabel: text,
    statusRows: text,
    statusEngines: text,
    // The line under the opener that links to the compare page (spec 0011, AC-9).
    compare: z.object({ lead: text, link: text }),
    // The engine picker, the query's where clause, like the compare page's (islands/WhereFilter.tsx).
    filter: z.object({
      label: text,
      filterTitle: text,
      column: text,
      /** `{n}` is replaced by the number of engines picked. */
      tools: text.includes('{n}'),
      /** `{tools}` is replaced by the picked engine names. */
      live: text.includes('{tools}'),
      and: text,
      keepOne: text,
      search: text,
      empty: text,
    }),
  }),
});

// The compare page copy (spec 0011, Data model sketch). One entry, id `comparePage`.
// `rows` fixes the seven fact rows and their order; a missing field fails the build.
const comparePage = defineCollection({
  loader: file('src/content/compare/compare-page.yaml'),
  schema: z.object({
    meta: z.object({ title: text, description: text }),
    tab: text,
    comment: text,
    lead: text,
    query: z.object({ lead: text, table: text }),
    caption: text,
    factHeader: text,
    checkedPrefix: text,
    issueLink: text,
    levels: z.object({ yes: text, partly: text, no: text }),
    statusRows: text,
    statusTools: text,
    picker: z.object({
      label: text,
      filterTitle: text,
      column: text,
      /** `{n}` is replaced by the number of tools picked. */
      tools: text.includes('{n}'),
      /** `{tools}` is replaced by the picked names. */
      live: text.includes('{tools}'),
      and: text,
      always: text,
      keepOne: text,
      search: text,
      empty: text,
    }),
    sourcesHeading: text,
    sourceLabel: text,
    checkedWord: text,
    notes: z.object({
      wins: text,
      /** `{self}` is replaced by DH Studio's name. */
      differs: text.includes('{self}'),
      bestFor: text,
      /** `{tool}` is replaced by the tool's name. */
      site: text.includes('{tool}'),
    }),
    links: z.object({ lead: text, features: text, download: text }),
    rows: z
      .array(z.object({ id: z.enum(COMPARE_ROWS), label: text }))
      .length(COMPARE_ROWS.length)
      .refine((rows) => rows.every((row, index) => row.id === COMPARE_ROWS[index]), {
        message: `rows lists each fact once, in this order: ${COMPARE_ROWS.join(', ')}.`,
      }),
  }),
});

// One fact file per tool (spec 0011, Data model sketch); the id is the file name.
// Rules that span cells, sources and tools (AC-15) live in lib/compare/rules.ts,
// so each message names the file and the field.
const compareTools = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/compare/tools' }),
  schema: z.object({
    name: text,
    edition: text.nullable(),
    order: z.number().int(),
    self: z.boolean(),
    site: z.url(),
    note: z.object({ wins: text, differs: text, bestFor: text }).optional(),
    sources: z.array(
      z.object({ id: text, title: text, url: z.string().optional(), path: z.string().optional() }),
    ),
    cells: z.record(
      z.string(),
      z.object({
        level: z.enum(CELL_LEVELS),
        text: z.string(),
        source: z.string().nullable(),
        checked: z.coerce.date(),
      }),
    ),
  })
    // Competitors carry a note (AC-7); DH Studio does not.
    .refine((tool) => tool.self === (tool.note === undefined), {
      message: 'A competitor needs a `note`; the self tool has none.',
      path: ['note'],
    }),
});

const launchTips = defineCollection({
  loader: file('src/content/home/launch-tips.yaml'),
  schema: z.object({
    title: z.string(),
    steps: z.array(z.string()).min(1),
    command: z.string().optional(),
  }),
});

// The features (spec 0003, AC-18 to AC-20; spec 0008). One Markdown file per
// feature; the body is the benefit text. A missing screenshot is allowed here
// and caught by the page, which fails a production build (AC-20). Home's grid
// (spec 0014.2, AC-6, AC-7) lists the `home: true` entries.

/** The popup cards drawn over features page screenshots, one component each in components/home/cards/. */
export const CARD_KINDS = [
  'filter',
  'autocomplete',
  'column',
  'join',
  'shortcut',
  'compare',
  'keychain',
  'pipelineStage',
  'shellResult',
] as const;

const card = z.object({ kind: z.enum(CARD_KINDS), x: z.string(), y: z.string(), width: z.string() });

const features = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/features' }),
  schema: ({ image }) =>
    z.object({
      order: z.number().int(),
      title: z.string(),
      /** The short name in the sidebar. */
      tab: z.string(),
      image: image().optional(),
      /** The same capture in the app's light theme, shown when the site is light. */
      imageLight: image().optional(),
      alt: z.string(),
      // The features page (spec 0008, AC-5, AC-10). The exact engine key set is a
      // cross collection rule (engines.yaml, spec 0013 AC-6), so supportProblem checks it in the page.
      /** One cell per on site engine id in src/content/engines/engines.yaml. */
      engines: z.record(
        z.string(),
        z.object({ level: z.enum(SUPPORT_LEVELS), note: z.string().min(1).max(NOTE_MAX).optional() }),
      ),
      /** What you can do, 2 to 6 items. */
      capabilities: z.array(z.object({ title: z.string().min(1).max(40), text: z.string().min(1).max(140) })).min(2).max(6),
      /** The one card over the screenshot on the features page. */
      pageCard: card.optional(),
      /** Whether Home's feature grid lists it (spec 0014.2, AC-6). The features page lists every entry. */
      home: z.boolean().default(false),
      /** The grid card's lucide icon, by its kebab case name (`square-terminal`), imported in components/home/grid/feature-icons.ts. Required with `home: true`. */
      icon: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'a lucide icon name in kebab case, for example square-terminal').optional(),
      /** App repo paths that prove the card's claim (spec 0014.2, AC-10). Never rendered. Required with `home: true`. */
      proof: z.array(z.string().min(1)).min(1).optional(),
    })
    // A Home card needs its icon and its proof (spec 0014.2, AC-7).
    .refine((entry) => !entry.home || (entry.icon !== undefined && entry.proof !== undefined), {
      message: 'A feature on Home (`home: true`) needs an `icon` (a lucide icon name) and a `proof` list of app repo paths.',
      path: ['home'],
    }),
});

// The Home benefits (spec 0014.2, AC-1 to AC-5). One Markdown file per benefit;
// the body is the benefit text. A missing picture is allowed here and caught by
// the page, which shows a placeholder or fails a production build (AC-4).
const benefits = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/benefits' }),
  schema: ({ image }) =>
    z.object({
      order: z.number().int(),
      /** A short label above the title, `text-caption` in `--fg-muted`. */
      eyebrow: z.string().min(1).max(32),
      title: z.string().min(1),
      /** Two or three short points restating what the body claims; same proof applies. */
      points: z.array(z.string().min(1).max(48)).min(2).max(3),
      image: image().optional(),
      /** The same capture in the app's light theme. Optional: the dark one shows in both themes. */
      imageLight: image().optional(),
      alt: z.string().min(1),
      /** A docs page that says more. Dropped, and logged, until that page exists (AC-5). */
      link: z.object({ label: z.string().min(1), href: z.string().startsWith('/docs/') }).optional(),
      /** App repo paths that prove the benefit (AC-10). Never rendered. */
      proof: z.array(z.string().min(1)).min(1),
    }),
});

// The questions table (spec 0003, AC-21). One Markdown file per question; the
// body is the answer as plain text, a blank line between paragraphs.
const faq = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/faq' }),
  schema: z.object({
    order: z.number().int(),
    question: z.string(),
    /** A site page that says more, shown after the answer (spec 0007, AC-12). */
    /** A site page (`/`), an anchor on Home (`#`), or a GitHub page (`{repo}/...`, filled from repoUrl). */
    link: z
      .object({ label: text, href: z.string().regex(/^(\/|#|\{repo\}\/)/, 'starts with /, # or {repo}/') })
      .optional(),
  }),
});

// Every listed GitHub release (spec 0005, Data model sketch), refilled from
// GitHub on every build. The notes are each entry's rendered HTML.
const releases = defineCollection({
  loader: releasesLoader({ fetch: globalThis.fetch, token: GITHUB_TOKEN, strict: VERCEL_ENV === 'production' }),
  schema: z.object({
    version: z.string(),
    tag: z.string(),
    publishedAt: z.iso.datetime(),
    prerelease: z.boolean(),
    pageUrl: z.url(),
  }),
});

const perFilter = { all: z.string().min(1), stable: z.string().min(1), prereleases: z.string().min(1) };
const queryLines = z.array(z.string().min(1)).min(1);

// Changelog copy (spec 0005, AC-17). A missing field fails the build and names it.
const changelog = defineCollection({
  loader: file('src/content/changelog/changelog.yaml'),
  schema: z.object({
    heading: z.string().min(1),
    titles: z.object({ ...perFilter, page: z.string().includes('{page}'), version: z.string().includes('{version}') }),
    descriptions: z.object({
      ...perFilter,
      page: z.string().includes('{page}'),
      version: z.string().includes('{version}'),
    }),
    editor: z.object({
      tab: z.string().min(1),
      rowsWord: z.string().min(1),
      queries: z.object({ all: queryLines, stable: queryLines, prereleases: queryLines }),
    }),
    filter: z.object({ ...perFilter, label: z.string().min(1) }),
    pages: z.object({
      label: z.string().min(1),
      newer: z.string().min(1),
      older: z.string().min(1),
      position: z.string().includes('{page}'),
    }),
    entry: z.object({
      latest: z.string().min(1),
      prerelease: z.string().min(1),
      github: z.string().min(1),
      emptyNotes: z.string().min(1),
    }),
    index: z.object({ label: z.string().min(1) }),
    release: z.object({
      heading: z.string().includes('{version}'),
      notesHeading: z.string().min(1),
      allReleases: z.string().min(1),
    }),
    subscribe: z.string().min(1),
    everyRelease: z.string().min(1),
    everyReleaseLink: z.string().min(1),
    unavailable: z.string().min(1),
    unavailableLink: z.string().min(1),
  }),
});

// The docs guides (spec 0009, Data model sketch). One Markdown file per guide in
// `src/content/docs/<group>/<slug>.md`; the id is that path, so the group, the URL
// and the breadcrumb all come from it. Rules that span guides or collections
// (groups, order, one install guide per system, markers) live in lib/docs/rules.ts.
const semver = z.string().regex(/^\d+\.\d+\.\d+$/, 'appVersion must look like 0.5.6');

const docs = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/docs' }),
  schema: z.object({
    /** The h1; the <title> adds ` · DH Studio`. */
    title: text,
    description: z.string().min(50).max(160),
    sidebarLabel: z.string().min(1).max(28),
    /** Position in its group, unique within it. */
    order: z.number().int(),
    /** The app version every fact was checked against (AC-10). */
    appVersion: semver,
    /** Set by hand when the meaning changes, not on every edit. */
    updated: z.coerce.date(),
    /** Install guides only, one per system. */
    os: z.enum(['macos', 'windows', 'linux']).optional(),
    /** Install guides only. */
    requirements: z.array(z.object({ label: text, value: text })).min(1).max(6).optional(),
    /** Connect and app guides only; needs a `{screenshot}` line and its pair in src/assets/screenshots/docs/ (spec 0010). */
    screenshot: z.boolean().default(false),
    screenshotAlt: text.optional(),
    /** Extra pictures placed by `{screenshot:<name>}` lines, name to alt (spec 0015). */
    shots: z
      .record(z.string().regex(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/, 'a shot name is lowercase words joined by single hyphens'), text)
      .optional(),
  }),
});

const DOCS_GROUP_KEYS = ['install', 'connect', 'app'] as const;
const docsPath = z.string().startsWith('/docs/');

// The /docs/ page copy, the groups and the shared docs copy (spec 0009). One entry, id `docsIndex`.
const docsIndex = defineCollection({
  loader: file('src/content/docs-index/docs-index.yaml'),
  schema: z.object({
    meta: z.object({ title: text, description: text }),
    opener: z.object({ tab: text, comment: text, query: z.array(text).min(1) }),
    // Each step lists its links, or sets `engineGuides: true` to get one link per
    // engine guide from src/content/engines/engines.yaml (spec 0013, AC-8).
    gettingStarted: z
      .array(
        z
          .object({
            title: text,
            text,
            links: z.array(z.object({ label: text, href: docsPath })).min(1).optional(),
            engineGuides: z.literal(true).optional(),
          })
          .refine((step) => (step.links === undefined) !== (step.engineGuides === undefined), {
            message: 'A getting started step has either `links` or `engineGuides: true`, not both.',
          }),
      )
      .length(3),
    groups: z
      .array(z.object({ key: z.enum(DOCS_GROUP_KEYS), label: text, description: text, order: z.number().int() }))
      .min(1)
      .refine((groups) => new Set(groups.map((group) => group.key)).size === groups.length, {
        message: 'Each group key appears once.',
      }),
    search: z.object({
      label: text,
      placeholder: text,
      loading: text,
      /** `{n}` is replaced by the number of guides found. */
      found: text.includes('{n}'),
      empty: text,
      devUnavailable: text,
      unavailable: text,
    }),
    page: z.object({
      docsCrumb: text,
      onThisPage: text,
      previous: text,
      next: text,
      checkedAgainst: text,
      updated: text,
      menu: text,
      /** `{os}` is replaced by the system's name. */
      fullGuideFor: text.includes('{os}'),
      canChange: text,
    }),
  }),
});

// The keyboard shortcuts table (spec 0009, AC-9). One entry, id `shortcuts`.
const keys = z.array(text).min(1).max(4);

const shortcuts = defineCollection({
  loader: file('src/content/docs-data/shortcuts.yaml'),
  schema: z.object({
    appVersion: semver,
    rows: z
      .array(z.object({ area: text, action: text, mac: keys, other: keys, remappable: z.boolean() }))
      .min(1)
      .refine((rows) => new Set(rows.map((row) => row.action)).size === rows.length, {
        message: 'Each action appears once.',
      }),
  }),
});

// The one engine list every page reads (spec 0013, AC-4). File order is display
// order. The parser rejects a duplicate `id`, and lib/engines/rules.ts checks
// the set (a repeated `appKind`, an on site engine with no icon) when pages load it.
const engines = defineCollection({
  // getCollection sorts by id, so each entry carries its place in the file.
  loader: file('src/content/engines/engines.yaml', {
    parser: (text) => {
      const entries = parseYaml(text) as readonly Record<string, unknown>[];
      const repeated = duplicateIds(entries.map((entry) => String(entry['id'])));
      if (repeated.length > 0) throw new Error(`[engines] ${ENGINES_FILE} repeats the id ${repeated.join(', ')}; each engine id appears once.`);
      return entries.map((entry, position) => ({ ...entry, position }));
    },
  }),
  schema: z.object({
    /** Set by the parser: the entry's place in the file, which is display order. */
    position: z.number().int(),
    name: text,
    /** The app's DbKind serde value, for example `postgres`. */
    appKind: z.string().regex(/^[a-z]+$/, 'appKind is the app DbKind value, lowercase letters only'),
    /** An `engineIcons` key; `ENGINE_ICONS` and `engineIcons` must cover the same keys, so every icon has an SVG. */
    icon: z.enum(ENGINE_ICONS).optional(),
    guide: docsPath.endsWith('/').optional(),
    onSite: z.boolean().default(true),
    compatible: z
      .array(
        z.object({
          name: text,
          short: text,
          appKind: z.string().regex(/^[a-z]+$/, 'appKind is the app DbKind value, lowercase letters only'),
          guide: docsPath.endsWith('/').optional(),
        }),
      )
      .default([]),
  }),
});

export const collections = {
  engines,
  home,
  download,
  notFound,
  privacy,
  launchTips,
  features,
  benefits,
  featuresPage,
  comparePage,
  compareTools,
  faq,
  releases,
  changelog,
  docs,
  docsIndex,
  shortcuts,
};
