# Ottto plugin

Ask about your AI coding agents from Claude Code or Codex: what they cost, how you use them day to day, and where to spend less. Answers come from your own Ottto account. You need an Ottto account with at least one connected app.

## What the plugin contains

- Skills (instructions for your agent): `ask`, `cost`, `why-expensive`, `optimize`, `session` and `setup`.
- The address of Ottto's server, `https://mcp.ottto.net/mcp`, in `.mcp.json`.

It has no scripts, hooks, binaries or background processes.

## What it runs, sends and fetches

- **Sends to Ottto:** short usage questions, and for `/ottto:session` the current session or thread ID. The skills tell your agent to leave code, prompts, transcripts, file paths, credentials and local settings out.
- **Ottto then sends** each question, with limited account context, to Anthropic or OpenAI (Claude or GPT) to pick the data that answers it. Neither trains on it.
- **Fetches from Ottto:** the answer, read from your Ottto data, with links to the Ottto web app.
- **Reads on this computer:** only when you ask. `optimize` reads setting names and file sizes after you say yes, `setup` checks whether the Ottto app is installed and running (`ottto status`), and `session` reads only the Codex thread ID. Local settings are not sent to Ottto.
- **Changes on this computer:** only through `optimize`, one edit at a time, each after you approve it.

## More

- Privacy: [docs/privacy.md](https://github.com/ottto-ai/ottto-plugins/blob/main/docs/privacy.md) and the [privacy policy for AI apps](https://ottto.net/chatgpt-app/privacy)
- Help: [ottto.net/docs/mcp](https://ottto.net/docs/mcp/) and [support@ottto.net](mailto:support@ottto.net)
