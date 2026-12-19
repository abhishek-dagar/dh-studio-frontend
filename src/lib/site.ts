import { GITHUB_REPO } from './release/config';

// Site wide links (spec 0002, Value sourcing). Header and Footer read only from here.

export interface SiteLink {
  readonly label: string;
  readonly href: string;
}

export const repoUrl = `https://github.com/${GITHUB_REPO}`;

// Every Download link on the site goes to the download page (spec 0005, AC-17).
export const downloadHref = '/download/';

export const licenseUrl = `${repoUrl}/blob/HEAD/LICENSE`;

export const licenseLine = 'Open source under the Apache 2.0 license';

export const changelogHref = '/changelog/';

export const featuresHref = '/features/';

export const docsHref = '/docs/';

// The compare page (spec 0011, AC-9): in the footer after Features, not in the header.
export const compareHref = '/compare/';

// Header links. Features is the features page (spec 0008, AC-8); Docs sits
// between it and Changelog (spec 0009, AC-15); Download is the header's own
// button, so it is not repeated here.
export const navLinks: readonly SiteLink[] = [
  { label: 'Features', href: featuresHref },
  { label: 'Docs', href: docsHref },
  { label: 'Changelog', href: changelogHref },
  { label: 'GitHub', href: repoUrl },
];

// GitHub Discussions; it must be turned on in the repo settings before this ships (spec 0014.3).
export const discussionsUrl = `${repoUrl}/discussions`;

// GitHub's issue template picker (spec 0014.3, AC-7).
export const newIssueUrl = `${repoUrl}/issues/new/choose`;

// TODO(contact): you will supply the real contact link; until then Contact goes to Discussions (spec 0014.3, AC-7).
export const contactHref = discussionsUrl;

// Features opens the list (spec 0008, AC-8), then Compare (spec 0011, AC-9), then
// Docs (spec 0009, AC-15); Discussions, Report a bug and Contact follow Releases
// (spec 0014.3, AC-7); Privacy closes it, after License (spec 0007, AC-1).
export const footerLinks: readonly SiteLink[] = [
  { label: 'Features', href: featuresHref },
  { label: 'Compare', href: compareHref },
  { label: 'Docs', href: docsHref },
  { label: 'Download', href: downloadHref },
  { label: 'Changelog', href: changelogHref },
  { label: 'GitHub', href: repoUrl },
  { label: 'Releases', href: `${repoUrl}/releases` },
  { label: 'Discussions', href: discussionsUrl },
  { label: 'Report a bug', href: newIssueUrl },
  { label: 'Contact', href: contactHref },
  { label: 'License', href: licenseUrl },
  { label: 'Privacy', href: '/privacy/' },
];
