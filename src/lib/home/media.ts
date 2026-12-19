// The hero's staged edit recording (spec 0014, Media files, AC-10, AC-11). Pure:
// the page passes in which files exist, and this decides what each theme plays,
// which required files are missing, and which optional light twins are missing.

/** Every hero media file, as a path from the repo root. */
export const HERO_MEDIA = {
  darkVideo: 'public/media/staged-edit.mp4',
  lightVideo: 'public/media/staged-edit-light.mp4',
  darkPoster: 'src/assets/media/staged-edit-poster.png',
  lightPoster: 'src/assets/media/staged-edit-poster-light.png',
} as const;

export type ThemeMedia = {
  /** The URL the browser loads, the repo path without `public`. */
  readonly video: string;
  /** The poster's repo path, for the page to look up its imported image. */
  readonly poster: string;
};

export type HeroMedia = {
  /** The dark files, or undefined when one is missing (the page shows a placeholder). */
  readonly dark: ThemeMedia | undefined;
  /** The light twin, or undefined when it is not complete (dark plays in both themes). */
  readonly light: ThemeMedia | undefined;
  /** Required files that are missing. */
  readonly missing: readonly string[];
  /** Optional light files that are missing. Not an error; the build log lists them. */
  readonly missingTwins: readonly string[];
};

const publicUrl = (path: string): string => path.replace(/^public/, '');

const themeMedia = (present: ReadonlySet<string>, video: string, poster: string) => {
  const missing = [video, poster].filter((path) => !present.has(path));
  return { media: missing.length === 0 ? { video: publicUrl(video), poster } : undefined, missing };
};

/** What the hero plays in each theme, given the set of files that exist. */
export const heroMedia = (present: ReadonlySet<string>): HeroMedia => {
  const dark = themeMedia(present, HERO_MEDIA.darkVideo, HERO_MEDIA.darkPoster);
  const light = themeMedia(present, HERO_MEDIA.lightVideo, HERO_MEDIA.lightPoster);
  return {
    dark: dark.media,
    // Without the dark files the placeholder covers both themes, so a light twin alone is not used.
    light: dark.media === undefined ? undefined : light.media,
    missing: dark.missing,
    missingTwins: light.missing,
  };
};

/** A production build stops on a missing required file (AC-11); other builds show a placeholder. */
export const heroMediaProblem = (media: HeroMedia, { production }: { readonly production: boolean }): string | undefined =>
  production && media.missing.length > 0
    ? `[home] A production build needs the hero recording. Missing: ${media.missing.join(', ')}. See spec 0014, Media files.`
    : undefined;
