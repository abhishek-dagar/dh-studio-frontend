import type { APIRoute } from 'astro';
import { allEngines } from '../lib/engines/load';
import { enginesPayload } from '../lib/engines/views';

// /engines.json (spec 0013, AC-12): every engine in src/content/engines/engines.yaml,
// on site or not. The app's release workflow compares it with DbKind and the
// README (app spec 0034).
export const GET: APIRoute = async () =>
  new Response(JSON.stringify(enginesPayload(await allEngines)), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
