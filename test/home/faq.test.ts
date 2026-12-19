import { describe, expect, it } from 'vitest';
import { faqHref, toParagraphs } from '../../src/lib/home/faq';

const REPO = 'https://github.com/example/repo';

describe('faqHref', () => {
  it('fills a {repo} link from the repo URL', () => {
    expect(faqHref('{repo}/issues/new/choose', REPO)).toBe(`${REPO}/issues/new/choose`);
    expect(faqHref('{repo}/blob/HEAD/LICENSE', REPO)).toBe(`${REPO}/blob/HEAD/LICENSE`);
  });

  it('keeps site paths and Home anchors as they are', () => {
    expect(faqHref('/privacy/', REPO)).toBe('/privacy/');
    expect(faqHref('#install', REPO)).toBe('#install');
  });
});

describe('toParagraphs', () => {
  it('splits on blank lines and joins wrapped lines', () => {
    expect(toParagraphs('One\nline.\n\nTwo.')).toEqual(['One line.', 'Two.']);
  });
});
