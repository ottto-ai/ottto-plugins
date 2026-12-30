# Ottto for Claude Code

A panel beside your Claude Code session that says whether to compact now, keep going or wait, and shows Ottto's tips for this session. A band above the prompt appears only when compacting now saves money. Claude Code only; Codex does not run plugin code.

Needs Claude Code 2.1.331 or later. Tested in the Claude desktop app's Code tab. Without an Ottto account the panel still works from this session alone; with one, it adds your recommended auto-compact limit, what that limit would have saved, and tips from your other sessions.

## What it shows

- **Compaction:** how full the context is, whether the prompt cache is still warm, and whether compacting now pays. Open it for the details and for **Compact for me while I'm away** (off until you turn it on).
- **Auto-compact:** when your limit is well above the one that fits your sessions, the limit Ottto recommends and what it would have saved in the last 7 days.
- **Tips:** what Ottto found for this session, such as a `MEMORY.md` that takes a large share of what loads. Each tip has one button, and **×** hides it.
- **Across your sessions:** Ottto's other open tips, with links to the Ottto web app.

## Install

```bash
claude plugin marketplace add ottto-ai/ottto-plugins
claude plugin install ottto-session-advice@ottto
```

Open the panel with `/ottto-session-advice`.

## What it contains

A hooks module (`hooks/register.tsx` and the files next to it) that Claude Code runs in each session, and its type contract in `types/`. It installs the `ottto` plugin with it and uses that plugin's sign-in to Ottto.

## What it runs, sends and fetches

- **Sends to Ottto:** this session's ID and the app name (`claude_code`), when a session starts, every 15 minutes, when you open the panel and after a compaction. Nothing else: no prompts, code, file paths or settings.
- **Fetches from Ottto:** your recommended auto-compact limit and its measured saving, how your usage is billed, this session's cost and compactions, and the open tips that apply, with links to the Ottto web app.
- **Records in Ottto:** nothing. Hiding a tip hides it in this panel only.
- **Reads on this computer:** Claude Code's own token counts and compactions for this session, your auto-compact limit in your Claude Code settings, the size of the `MEMORY.md` Claude Code loads, and, in a git worktree, whether the main checkout has a `CLAUDE.local.md` the worktree lacks (it runs `git rev-parse` for that).
- **Changes on this computer:** only when you click, each with an Undo where it changes a file:
  - **Set to** the recommended limit writes it as the auto-compact limit in your Claude Code user settings (`settings.json`). Undo puts the old value back.
  - **Copy here** copies `CLAUDE.local.md` into the worktree. Undo removes the copy if you haven't edited it.
  - **Compact** compacts this session.
  - **Run agent** starts a background agent in this session to fix it. Like any agent it can edit files, under your Claude Code permission settings; its report comes into the chat.
  - **Discuss in this session** and **New session** put a request in your prompt box; nothing runs until you press Enter.
  - **Compact for me while I'm away**, once you turn it on, compacts after 55 minutes away when the session is past your limit and its cache lasts 1 hour, or after 30 minutes away when it is over 400K.
- **Keeps on this computer:** the tips you hid and the away setting, in Claude Code's plugin storage.

## More

- Privacy: [docs/privacy.md](https://github.com/ottto-ai/ottto-plugins/blob/main/docs/privacy.md#ottto-for-claude-code)
- Help: [ottto.net/docs/mcp](https://ottto.net/docs/mcp/) and [support@ottto.net](mailto:support@ottto.net)
