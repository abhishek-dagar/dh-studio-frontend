---
eyebrow: AI assistant
order: 4
title: Ask in plain English, approve every write
points:
  - Claude Code, OpenCode or your own API key
  - Reads run on their own, writes wait for you
  - Off until you turn it on
image: ../../assets/screenshots/home/ai-assistant.png
imageLight: ../../assets/screenshots/home/ai-assistant-light.png
alt: The DH Studio assistant panel docked on the right of the products table, using Claude Code on the shop database, with the request to put every product with stock under 5 on backorder, one finished describe products step, and a write card for the UPDATE statement waiting with Reject and Run
link:
  label: Set up the AI assistant
  href: /docs/app/ai-assistant/
proof:
  - src/features/assistant/components/assistant-steps.tsx
  - src/features/assistant/components/chat-db-step.tsx
  - src-tauri/src/ai/tools/read.rs
  - src-tauri/src/ai/detect.rs
  - src/shared/api/ai.ts
  - src-tauri/src/ai/settings.rs
---
Ask for a query in plain English and the assistant writes it from your schema, explains it, or fixes one that failed. It runs read only queries on its own, and every write it wants waits for you to press Run.
