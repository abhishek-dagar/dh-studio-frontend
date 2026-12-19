---
order: 2
question: Does it collect any data?
# Proof: no analytics or crash reporting package in the app's package.json or any Cargo.toml
# (spec app 0033 ledger). If analytics (#10) ever adds collection to the site, update this
# answer in the same change (spec 0014.3, AC-5).
link: { label: Read the privacy page, href: /privacy/ }
---
No. The app has no telemetry, no analytics and no crash reporting. It only connects to the databases and SSH hosts you set up, to the update check, and to an AI provider if you configure one.

This website sets no cookies and runs no analytics either.
