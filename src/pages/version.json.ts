import type { APIRoute } from 'astro';
import { latestRelease } from '../lib/release';
import { versionPayload } from '../lib/release/version';

// /version.json (spec 0013, AC-1): the release this build shows, from the same
// memoized result Home uses. A production build never reaches the fallback (spec 0002).
export const GET: APIRoute = async () =>
  new Response(JSON.stringify(versionPayload(await latestRelease)), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
