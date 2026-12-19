import { describe, expect, it } from 'vitest';
import {
  benefitLink,
  benefitListProblem,
  isDocsPage,
  missingBenefitImages,
  missingBenefitTwins,
  proofLedger,
} from '../../src/lib/home/benefits';

const benefit = (id: string, order: number, extra: { image?: string; imageLight?: string } = { image: `${id}.png` }) => ({
  id,
  data: { order, proof: ['src/a.tsx'], ...extra },
});

describe('benefitListProblem (AC-2, AC-4)', () => {
  it('passes a full list', () => {
    expect(benefitListProblem([benefit('review', 1), benefit('mongo', 2)], { production: true })).toBeUndefined();
  });

  it('names the entries that share an order', () => {
    const problem = benefitListProblem([benefit('review', 1), benefit('mongo', 1), benefit('plan', 3)], { production: false });
    expect(problem).toContain('review, mongo');
    expect(problem).not.toContain('plan');
  });

  it('lets a missing picture through outside production', () => {
    expect(benefitListProblem([benefit('review', 1, {})], { production: false })).toBeUndefined();
  });

  it('refuses a missing picture in production, naming it', () => {
    expect(benefitListProblem([benefit('review', 1, {}), benefit('mongo', 2)], { production: true })).toContain('Missing: review.');
  });

  it('refuses an empty list', () => {
    expect(benefitListProblem([], { production: false })).toBeDefined();
  });
});

describe('missing pictures and twins (AC-3, AC-4)', () => {
  const list = [benefit('review', 1), benefit('mongo', 2, {}), benefit('plan', 3, { image: 'p.png', imageLight: 'p-light.png' })];

  it('lists the benefits with no picture', () => {
    expect(missingBenefitImages(list)).toEqual(['mongo']);
  });

  it('lists only pictured benefits that lack a light twin', () => {
    expect(missingBenefitTwins(list)).toEqual(['review']);
  });
});

describe('benefitLink (AC-5)', () => {
  const docIds = ['app/data', 'install/macos'];
  const link = { label: 'How editing and review works', href: '/docs/app/data/' };

  it('keeps a link to a published docs page', () => {
    expect(benefitLink(link, docIds)).toEqual(link);
  });

  it('drops a link to a page that does not exist yet', () => {
    expect(benefitLink({ ...link, href: '/docs/app/editing/' }, docIds)).toBeUndefined();
  });

  it('passes no link through as none', () => {
    expect(benefitLink(undefined, docIds)).toBeUndefined();
  });

  it('needs the exact docs path, trailing slash included', () => {
    expect(isDocsPage('/docs/app/data', docIds)).toBe(false);
  });
});

describe('proofLedger (AC-10)', () => {
  it('prints one line per item with its paths', () => {
    expect(proofLedger([{ label: 'Review', proof: ['a.tsx', 'b.tsx'] }])).toEqual(['Review: a.tsx, b.tsx']);
  });
});
