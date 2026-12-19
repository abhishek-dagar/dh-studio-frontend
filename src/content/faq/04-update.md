---
order: 4
question: How do I update?
# Proof: src-tauri/src/updater.rs and the updater public key in src-tauri/tauri.conf.json (plugins.updater).
link: { label: See the install command, href: '#install' }
---
DH Studio checks for updates itself. When one is ready, it downloads it, checks its signature, and installs it for you.

You can also run the install command again at any time. It fetches the latest build and replaces the old one.
