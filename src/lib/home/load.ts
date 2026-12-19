import { getEntry, type CollectionEntry } from 'astro:content';
import { fillContent, type TokenFields } from '../engines/content';
import { allEngines } from '../engines/load';
import { CARD_LIMITS } from '../seo/card';

// Loads the Home copy with its engine tokens filled (spec 0013, AC-7, AC-8). Every
// page that reads home.yaml goes through here, so no page sees a raw token.

export type HomeData = CollectionEntry<'home'>['data'];

const HOME_FILE = 'src/content/home/home.yaml';

/** The fields that fill tokens, with the caps their filled text must still meet. */
export const HOME_TOKEN_FIELDS: TokenFields = {
  'meta.description': { min: 50, max: 160 },
  'card.row': { max: CARD_LIMITS.row },
  'card.alt': { max: CARD_LIMITS.alt },
  'hero.subline': {},
};

const loadHome = async (): Promise<HomeData> => {
  const [entry, engines] = await Promise.all([getEntry('home', 'home'), allEngines]);
  if (entry === undefined) throw new Error(`[home] No "home" entry in ${HOME_FILE}.`);
  const filled = fillContent(entry.data, HOME_TOKEN_FIELDS, engines, HOME_FILE);
  if (!filled.ok) throw new Error(`[engines] ${filled.problems.length} problem(s):\n${filled.problems.join('\n')}`);
  return filled.value;
};

/** The Home copy, tokens filled, loaded once per build. */
export const homeData: Promise<HomeData> = loadHome();
