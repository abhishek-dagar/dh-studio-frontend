import { describe, expect, it } from 'vitest';
import type { Release } from '../../src/lib/release/types';
import { versionPayload } from '../../src/lib/release/version';

const release: Release = {
  version: '0.5.8',
  tag: 'v0.5.8',
  name: 'DH Studio 0.5.8',
  publishedAt: '2026-12-07T19:20:00Z',
  pageUrl: 'https://github.com/OnlyDev-India/data-hive-studio/releases/tag/v0.5.8',
  notes: '',
  downloads: [],
};

describe('versionPayload', () => {
  it('reports the live release version and date', () => {
    expect(versionPayload({ status: 'live', release })).toEqual({
      version: '0.5.8',
      publishedAt: '2026-12-07T19:20:00Z',
      status: 'live',
    });
  });

  it('reports nulls on the fallback path', () => {
    expect(
      versionPayload({ status: 'fallback', releasesPageUrl: 'https://example.com', reason: 'network' }),
    ).toEqual({ version: null, publishedAt: null, status: 'fallback' });
  });

  it('serializes to valid JSON with exactly three keys', () => {
    const parsed = JSON.parse(JSON.stringify(versionPayload({ status: 'live', release })));
    expect(Object.keys(parsed).sort()).toEqual(['publishedAt', 'status', 'version']);
  });
});
