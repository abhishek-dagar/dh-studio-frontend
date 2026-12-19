// The questions table (spec 0003, AC-21). Pure: the page reads the `faq`
// collection and renders what these return.

/** An answer's plain text as paragraphs: a blank line starts a new one. */
export const toParagraphs = (text: string): readonly string[] =>
  text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/\s*\n\s*/g, ' ').trim())
    .filter((paragraph) => paragraph.length > 0);

const REPO_TOKEN = '{repo}';

/**
 * A question's link as a real href (spec 0014.3, AC-4). A `{repo}/...` link is
 * filled from the site's repo URL, so the license, issue and Discussions links
 * follow GITHUB_REPO instead of a URL typed into content. Site paths and Home
 * anchors pass through unchanged.
 */
export const faqHref = (href: string, repoUrl: string): string =>
  href.startsWith(`${REPO_TOKEN}/`) ? `${repoUrl}${href.slice(REPO_TOKEN.length)}` : href;
