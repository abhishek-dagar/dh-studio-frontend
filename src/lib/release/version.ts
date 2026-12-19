import type { ReleaseResult } from './types';

// The body of /version.json (spec 0013, AC-1). The app's release workflow polls it
// to prove a new release reached the live site.
export type VersionPayload =
  | { readonly version: string; readonly publishedAt: string; readonly status: 'live' }
  | { readonly version: null; readonly publishedAt: null; readonly status: 'fallback' };

export const versionPayload = (result: ReleaseResult): VersionPayload =>
  result.status === 'live'
    ? { version: result.release.version, publishedAt: result.release.publishedAt, status: 'live' }
    : { version: null, publishedAt: null, status: 'fallback' };
