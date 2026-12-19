---
meta:
  title: Privacy · DH Studio
  description: What the DH Studio site and app collect. No tracking on the site, nothing sent from the app unless you turn on its AI assistant, and every file it saves listed.
# Change this when the meaning changes, not for wording fixes.
updated: 2026-12-18
# Every fact below was checked against this app version. Recheck when the app changes what it stores or sends.
# AI assistant proof (spec 0016, AC-9), in the app repo: src-tauri/src/ai/settings.rs (ai-settings.json, off by default),
#   src-tauri/src/ai/secrets.rs (ai-secrets.bin), src-tauri/src/ai/chat/keychats.rs (ai/chats, no result rows),
#   src-tauri/src/ai/access.rs and src-tauri/src/local_connections/model.rs (access level on the saved connection),
#   src-tauri/src/ai/tools/read.rs (50 rows, 500 characters), src-tauri/src/ai/chat/history.rs and
#   src-tauri/src/commands/ai_history.rs (Claude Code chats, Clear history), src-tauri/src/ai/agent/workspace.rs
appVersion: 0.5.9
operator: OnlyDev India
contact: dagarabhishek584@gmail.com
files:
  - name: connections.json
    holds: Each saved connection's name, host, port, user and database, and how much the AI assistant may see of it
    encrypted: false
  - name: secrets.bin
    holds: Saved passwords and SSH key passphrases, sealed with AES 256 GCM
    encrypted: true
  - name: secrets.key
    holds: The key that opens secrets.bin
    encrypted: false
  - name: activity.json
    holds: Your last 500 queries
    encrypted: false
  - name: library.json
    holds: Your saved queries and snippets
    encrypted: false
  - name: workspace_state.json
    holds: Open tabs, the layout and the text in your editors
    encrypted: false
  - name: ai-settings.json
    holds: Whether the AI assistant is on, your AI providers and models, and its limits
    encrypted: false
  - name: ai-secrets.bin
    holds: Your AI provider API keys, sealed like secrets.bin
    encrypted: true
  - name: ai/chats/
    holds: Your last 50 AI assistant chats made with an API key, never with result rows
    encrypted: false
  - name: web view storage
    holds: Theme, font, and your recent and pinned connections
    encrypted: false
---

## The short version

- This website has no cookies, no analytics and no tracking.
- The DH Studio app sends nothing about you. It talks to the databases you connect to and checks GitHub for updates. If you turn on the AI assistant, it also sends what you allow to the AI provider you pick.
- Everything the app saves stays in one folder on your computer, and your passwords are encrypted.

## This website

This site is a set of static pages hosted by Vercel. To serve the pages and protect the site from abuse, Vercel receives the standard data every web request carries: your IP address, your browser's user agent, and the page you asked for. We add nothing to that. There are no cookies, analytics, ads or third party scripts, and the fonts come from this site, not from a font service.

The site remembers one thing: whether you picked the light or the dark theme. That choice sits in your browser's local storage and never leaves your browser.

When you download DH Studio or run the install command, the files come from GitHub, so GitHub sees those requests in the same way. [Vercel's privacy policy](https://vercel.com/legal/privacy-policy) and [GitHub's privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) explain what they do with request data.

## The DH Studio app

DH Studio has no telemetry, no analytics, no crash reports and no account. It connects only to the databases and SSH hosts you set up, and to an AI provider if you turn on the AI assistant (below). The one other request it makes on its own is an update check: when it starts, and every 6 hours while it stays open, it asks GitHub Releases whether a newer version exists. GitHub sees your IP address and that request. An update downloads only when you choose to install it.

Everything the app saves lives in its data folder on your computer:

{files}

Your saved passwords and SSH key passphrases are encrypted. That keeps them out of plain text files, and out of anything that copies or syncs other files. The key that opens them sits in the same folder, though, so anyone who can use your computer account can read them. Protect your account the way you would protect the passwords themselves.

Versions before 0.5.4 kept passwords in the system keychain. The first time a newer version starts, it moves those passwords into its own store and deletes the keychain copies.

### The AI assistant

The app has an AI assistant, and it is off until you turn it on in Settings. Once it is on, what you ask goes to the AI provider you set up with your own API key, or through an AI agent installed on your computer (Claude Code or OpenCode) to that agent's provider. With it go your table and column names, and the rows of the read queries it runs (at most 50 rows each, every cell cut to 500 characters), unless you lower that connection's level. A connection labeled Production sends only table and column names unless you raise it, and you can set any connection to send nothing. That provider handles the data under its own terms; DH Studio itself receives nothing. [How the assistant works and how to choose what it sees](/docs/app/ai-assistant/).

## Removing your data

To remove everything DH Studio saved, quit the app and delete its folders:

- **macOS:** `~/Library/Application Support/com.dh-studio.dev`, and the web view storage in `~/Library/WebKit/com.dh-studio.dev`
- **Windows:** `%APPDATA%\com.dh-studio.dev`, and the web view storage in `%LOCALAPPDATA%\com.dh-studio.dev`
- **Linux:** `~/.local/share/com.dh-studio.dev`, which also holds the web view storage

If you used the AI assistant through Claude Code, Claude Code keeps those chats itself, in `~/.claude/projects`, in the folder for DH Studio's assistant workspace. **Clear history** in Settings → AI deletes them along with the chats in `ai/chats/`, without touching your other Claude Code projects.

Uninstalling the app may leave these folders behind, so delete them yourself if you want a clean slate.

## Changes to this notice

When what the site or the app collects changes, this page changes with it, and the date at the top moves. Small wording fixes don't move the date.

## Questions and requests

DH Studio and this website are run by {operator}.

**Your choices.** We don't collect anything about you, so there is nothing for us to export or delete. Your own data lives in the folders above, under your control. If you have a question or a request anyway, write to {contact}.
