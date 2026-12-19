---
# Every fact below was checked against the app at 0.5.9 (spec 0016, AC-6). Proof, in the app repo:
#   src-tauri/src/ai/settings.rs (off by default, limits 25 and 30), src/features/settings/components/ai-section.tsx,
#   src-tauri/src/ai/detect.rs (offered agents), src/features/settings/components/ai-agents.tsx,
#   src/shared/api/ai.ts (API key providers, access level labels), src-tauri/src/ai/secrets.rs,
#   src/features/assistant/components/assistant-dock.tsx, src/shared/hooks/shortcut-registry.ts,
#   src/features/assistant/components/chat-panel.tsx, src/shared/components/query-editor/editor-context-menu.tsx,
#   src/shared/components/data-grid/query-results-grid.tsx, src/shared/components/query-editor/inline-suggestion.ts,
#   src/features/assistant/components/chat-composer.tsx (model search), src-tauri/src/ai/tools/read.rs (50 rows, 500 characters),
#   crates/dh-core/src/db/read_one.rs, src/features/assistant/components/assistant-steps.tsx (write card),
#   src/features/assistant/components/chat-db-step.tsx, src/shared/hooks/use-sql-run-gate.tsx, src-tauri/src/ai/chat/db.rs,
#   src-tauri/src/ai/access.rs (default follows the label), src/shared/components/ai-production-confirm.tsx,
#   src/features/assistant/components/off-note.tsx, src-tauri/src/ai/chat/history.rs, src-tauri/src/ai/chat/keychats.rs
title: Use the AI assistant
description: Turn on DH Studio's AI assistant, connect Claude Code, OpenCode or your own API key, and choose exactly what each connection may send.
sidebarLabel: AI assistant
order: 4
appVersion: 0.5.9
updated: 2026-12-18
screenshot: true
screenshotAlt: The Connection access list in DH Studio's Settings, AI section, with the Shop connection at Schema and results and Shop (production) at Schema only, both PostgreSQL.
shots:
  ask-chat: DH Studio after asking the assistant which products bring in the most revenue. The query it wrote sums revenue per product from order_items, orders and products in a new SQL tab, the result lists the 34 inch ultrawide first at 39920.00, and the chat on the right ends with a ranking table and a What stands out summary.
  ask-editor: An assistant suggestion in DH Studio's SQL editor after asking it to count only shipped orders as revenue. Two old lines are struck through in red, the two new lines are tinted green with Accept and Reject below them, and Accept all and Reject all sit above the editor.
  explain: DH Studio after Explain with AI on a revenue query. The query stays in the SQL editor, and the chat on the right opens with a short summary, a copy of the query with Insert into editor and Copy, and a Step by step list.
  fix: A failed run in DH Studio's SQL editor. The query sums a total column on orders, and the result area reads The query failed, error returned from database, column "total" does not exist, with a Fix with AI button below the error.
  write: The assistant's write card in DH Studio's chat, after the request to put every product with stock under 5 on backorder. It reads Wants to run a write, shows UPDATE products SET status = 'backorder' WHERE stock < 5; and waits with Reject and Run.
---

The AI assistant writes, explains and fixes queries through an AI you already use. It works on {engines}, it runs only read queries on its own, and every write it wants waits for you.

## Turn it on

Open **Settings** and go to **AI**. Add an installed agent or an API key (below), then turn on the **Query assistant** switch. It is off by default, and nothing is sent anywhere until you turn it on. Turning it off ends every conversation at once.

The assistant lives in a panel docked on the right of the window. Press ⌘ ⌥ B on macOS, or Ctrl Alt B on Windows and Linux, to open and close it.

{screenshot}

## Use an installed agent

Under **Installed agents**, DH Studio looks for **Claude Code** and **OpenCode** on your computer. Choose **Add** next to one to use it. The agent signs in with its own account, so your requests go to that agent's provider under that agent's terms, and you need no extra key.

**Another ACP agent** lets you enter the command for any agent that speaks the Agent Client Protocol (a standard way for an app to talk to an AI agent).

## Or use your own API key

Choose **Add API key** and pick **Anthropic**, **OpenAI**, **Gemini** or **OpenAI compatible**. An OpenAI compatible provider asks for a **Name**, a **Base URL** and a **Model**, and its key is optional, so a model server running on your own computer works too.

Your keys are sealed in `ai-secrets.bin`, with the same key and format as your saved passwords. Once saved, a key is never shown again: the screen only tells you whether one is set.

Pick a model from the provider's list, or type its id. When a provider offers more than 8 models, the model menu in the chat opens with a search box.

## Ask, explain and fix

### Ask in the chat

Type what you want in plain English, for example which products bring in the most revenue. The assistant reads your connection's schema and writes the SQL or Mongo query.

{screenshot:ask-chat}

### Ask about the query in front of you

Right click in the editor and choose **Ask the assistant…**, or press ⌘ K (Ctrl K), to have it write or change the query. The edits it proposes show in the editor. Choose **Accept** on each one, or **Accept all**.

{screenshot:ask-editor}

### Explain a query

Right click in the editor and choose **Explain with AI**.

{screenshot:explain}

### Fix a failed run

When a query fails, choose **Fix with AI** below the error.

{screenshot:fix}

## Reads and writes

The assistant may run read queries on its own to look at your data: one statement at a time, always checked as read only, whatever the connection allows. Each one shows up in the Activity log as the assistant's.

It never writes on its own. A write it wants shows as a card that reads **Wants to run a write**, with the exact statement, **Reject** and **Run**. **Run** goes through the same checks as a query you run yourself, so a connection that confirms writes still asks you first. A connection marked read only refuses the assistant's writes outright.

{screenshot:write}

## Choose what it can see

In **Settings**, **AI**, **Connection access**, set each connection to one of three levels:

| Level | What the assistant gets |
| --- | --- |
| **Off** | Nothing. The chat tells you it can't see this connection, with a link to Settings. |
| **Schema only** | Table and column names. It can't run reads here, so it gives you the query to run instead. |
| **Schema and results** | Names, plus the rows of the reads it runs. |

A connection you haven't set follows its label. A connection labeled **Production** starts at **Schema only**. Any other label, or no label, starts at **Schema and results**. Raising a Production connection to results asks you first: **Send production rows to** the connection's name, with **Cancel** and **Allow results**.

## What leaves your computer

Once the assistant is on, what you ask and what it reads go to the provider you picked, or through your installed agent to that agent's provider. DH Studio itself receives nothing.

- At **Schema only**: table and column names.
- At **Schema and results**: the names, and the rows of each read it runs, at most 50 rows per read, with every cell cut to 500 characters.

Results are sent by default for every connection not labeled Production. If you'd rather keep rows on your computer, lower that connection to **Schema only** or **Off** before you ask.

## History and limits

**History** in the chat lists your past chats, up to 50. Chats made with an API key are saved in the app's data folder without any result rows. Chats made through Claude Code are kept by Claude Code itself. **Settings**, **AI**, **History** has **Clear history**, which deletes both.

Under **Limits**, **Tool calls per task** caps how many steps the assistant may take for one request (25 by default), and **Read timeout (seconds)** stops a read that runs too long (30 by default).

## Shortcuts

| Action | macOS | Windows and Linux |
| --- | --- | --- |
| Toggle assistant panel | ⌘ ⌥ B | Ctrl Alt B |
| Ask the assistant to write or change the query | ⌘ K | Ctrl K |

Both can be changed in **Settings**, **Shortcuts**, like the [other shortcuts](/docs/app/shortcuts/).
