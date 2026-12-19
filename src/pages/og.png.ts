import type { APIRoute } from 'astro';
import { homeData } from '../lib/home/load';
import { latestRelease } from '../lib/release';
import { cardModel, cardTree } from '../lib/seo/card';
import { loadCardFonts, renderCard } from '../lib/seo/render';

// The social card (spec 0004, AC-3, AC-4, AC-14), drawn once per build to dist/og.png.
export const GET: APIRoute = async () => {
  const [release, home, fonts] = await Promise.all([latestRelease, homeData, loadCardFonts()]);

  const png = await renderCard(cardTree(cardModel(home.card, home.download.versionPrefix, release)), fonts);
  return new Response(png, { headers: { 'Content-Type': 'image/png' } });
};
