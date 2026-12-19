// Home's benefits and feature grid checks (spec 0014.2). Pure: the page reads
// the collections and the docs ids, and decides what to log or refuse.
import { guideHref } from '../docs/nav';
import { duplicateOrders } from './features';

export interface BenefitEntryLike {
  readonly id: string;
  readonly data: {
    readonly order: number;
    readonly image?: unknown;
    readonly imageLight?: unknown;
    readonly link?: { readonly label: string; readonly href: string } | undefined;
    readonly proof: readonly string[];
  };
}

/** Ids of benefits with no picture yet; the page shows a placeholder for each (AC-4). */
export const missingBenefitImages = (entries: readonly BenefitEntryLike[]): readonly string[] =>
  entries.filter((entry) => entry.data.image === undefined).map((entry) => entry.id);

/** Ids of benefits with a dark picture but no `-light` twin; the dark one shows in both themes (AC-3). */
export const missingBenefitTwins = (entries: readonly BenefitEntryLike[]): readonly string[] =>
  entries.filter((entry) => entry.data.image !== undefined && entry.data.imageLight === undefined).map((entry) => entry.id);

/**
 * Why the benefits can't be built, or undefined. A shared order always fails (AC-2);
 * a missing picture fails only in production (AC-4), where Home must show the real app.
 */
export const benefitListProblem = (
  entries: readonly BenefitEntryLike[],
  { production }: { readonly production: boolean },
): string | undefined => {
  if (entries.length === 0) return '[benefits] Home needs the benefits in src/content/benefits/, and there are none.';
  const shared = duplicateOrders(entries);
  if (shared.length > 0) return `[benefits] These entries share an order: ${shared.join(', ')}.`;
  const missing = production ? missingBenefitImages(entries) : [];
  if (missing.length > 0) {
    return `[benefits] A production build needs a picture for every benefit. Missing: ${missing.join(', ')}. Add an image in src/content/benefits/.`;
  }
  return undefined;
};

/** Whether `href` is a published docs page, given the docs collection ids (AC-5). */
export const isDocsPage = (href: string, docIds: readonly string[]): boolean => docIds.some((id) => guideHref(id) === href);

/** The link to render, or undefined when it points at a docs page that doesn't exist yet (AC-5). */
export const benefitLink = <L extends { readonly href: string }>(link: L | undefined, docIds: readonly string[]): L | undefined =>
  link !== undefined && isDocsPage(link.href, docIds) ? link : undefined;

/** One build log line per item and its proof paths, for you to check in the PR (AC-10). */
export const proofLedger = (items: readonly { readonly label: string; readonly proof: readonly string[] }[]): readonly string[] =>
  items.map((item) => `${item.label}: ${item.proof.join(', ')}`);
