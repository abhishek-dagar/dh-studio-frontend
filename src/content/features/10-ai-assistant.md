---
order: 10
title: Ask for a query in plain English
tab: AI assistant
home: false
# Spec 0016, AC-3 and AC-4. The picture is the chat capture shared with the Home benefit (AC-12).
image: ../../assets/screenshots/home/ai-assistant.png
imageLight: ../../assets/screenshots/home/ai-assistant-light.png
proof:
  - src/features/assistant/components/assistant-dock.tsx
  - src/features/assistant/components/chat-panel.tsx
  - src/shared/components/query-editor/editor-context-menu.tsx
  - src/shared/components/data-grid/query-results-grid.tsx
  - src/shared/components/query-editor/inline-suggestion.ts
  - src-tauri/src/ai/tools/read.rs
  - src/features/assistant/components/assistant-steps.tsx
  - src-tauri/src/ai/detect.rs
  - src/shared/api/ai.ts
  - src-tauri/src/ai/access.rs
alt: The DH Studio assistant panel docked on the right of the products table, using Claude Code on the shop database, with the request to put every product with stock under 5 on backorder, one finished describe products step, and a write card for the UPDATE statement waiting with Reject and Run
engines:
  sqlite: { level: full }
  postgresql: { level: full }
  mysql: { level: full }
  mariadb: { level: full }
  mongodb: { level: full, note: writes Mongo queries }
capabilities:
  - title: Writes the query for you
    text: Ask in plain English and it writes SQL or a Mongo query from your connection's schema.
  - title: Explains and fixes
    text: Explain with AI on any query in the editor, and Fix with AI when a run fails.
  - title: Changes you accept
    text: Edits it proposes to your query show in the editor, to Accept one at a time or Accept all.
  - title: Reads alone, writes wait
    text: It runs read only queries on its own. Every write shows a card with Reject and Run.
  - title: Your agent or your key
    text: Works through Claude Code or OpenCode on your machine, or an Anthropic, OpenAI, Gemini or OpenAI compatible key.
  - title: You choose what it sees
    text: 'Per connection: Off, Schema only, or Schema and results. Production starts at Schema only.'
---
An assistant docked on the right that writes, explains and fixes queries through the AI you already use. Turn it on in Settings → AI.
