# Privacy

This page describes what the Ottto plugin for Claude Code and Codex does with your data. The [Ottto privacy policy](https://app.ottto.net/privacy) and its [supplement for AI apps](https://ottto.net/chatgpt-app/privacy) cover the Ottto service itself, including retention.

The `ottto` plugin is instructions for your agent (skills) and the address of Ottto's server (`https://mcp.ottto.net/mcp`). It has no scripts, hooks, binaries or background processes: everything it does, your coding agent does by following these instructions. You can read every file in [`plugins/ottto`](../plugins/ottto).

## What goes where

| What | Goes to | When | Your control |
| --- | --- | --- | --- |
| Your usage question, and IDs Ottto needs to answer it (the current session or thread for `/ottto:session`, or an answer page) | Ottto | Each time your agent calls Ottto | Ask or don't ask; remove the plugin or disconnect it |
| The question with limited account context: your calendar settings, your apps, and the names of your recent models and computers. For plan or limit questions also your subscriptions: their names as Ottto shows them, which can include account emails, their prices, and current limit readings | Anthropic (Claude) or OpenAI (GPT), so Ottto can work out which of your data answers it. Neither trains its models on it | Each question | Disconnect |
| The answer | Your coding agent, and from there its own model provider | Each answer | Your agent's settings |
| Your local agent setup, read by `/ottto:optimize` and `/ottto:setup` | Not sent to Ottto (the skills tell your agent not to); your agent's own model provider can see it | When you run those commands | Don't run them |
| Usage from your Macs | Ottto, through the Ottto app for Mac | Only after you connect a Mac | See [the Ottto app's privacy notes](https://github.com/ottto-ai/ottto/blob/main/docs/privacy.md) |

## What your agent sends

Claude Code or Codex connects to Ottto and signs in for you. The skills tell your agent to send a short usage question and to leave code, prompts, transcripts, file paths, credentials and local settings out of it. They are instructions to a model, not a filter, so keep sensitive text out of your own usage questions.

Your agent can pick a skill on its own when your request matches it. The plugin pre-approves nothing: whether your agent asks before calling Ottto depends on your app's settings.

Like anything your agent reads, your local setup and Ottto's answers can become part of what your agent sends to its own model provider.

## How Ottto answers

An AI model reads your question to pick which of your data answers it: Claude, from Anthropic, or GPT, from OpenAI, when Claude is unavailable or Ottto uses GPT for questions. Both receive it through their APIs under Ottto's own account, and neither trains its models on it. The numbers and rows in an answer come from your Ottto data, not from that model. The model writes only short text around them: how it understood the question, and a clarifying question with choices.

## What needs your OK

Asking only reads. To apply a saving, your agent may suggest editing a settings file on this computer. It shows you each edit first and makes it only if you approve.

## Sign-in and disconnecting

You sign in to Ottto in your browser. Claude Code or Codex stores the resulting token, not the plugin. Removing the plugin deletes no data in your Ottto account. To cut off access from Ottto's side, open [Ottto](https://app.ottto.net), go to **Settings > Connected apps** and select **Disconnect**.

## Ottto for Claude Code

The optional `ottto-session-advice` plugin (Ottto for Claude Code) is different: it is code that Claude Code runs in each session, a hooks module you can read in [`plugins/ottto-session-advice`](../plugins/ottto-session-advice). It works only in Claude Code and uses the `ottto` plugin's sign-in.

| What | Goes to | When | Your control |
| --- | --- | --- | --- |
| This session's ID and the app name (`claude_code`) | Ottto, to read the advice for this session | When a session starts, every 15 minutes, when you open the panel and after a compaction | Remove the plugin, or disconnect the `ottto` plugin |
| Your recommended auto-compact limit and its saving, how your usage is billed, this session's cost and compactions, and the open tips that apply | This computer, shown in the panel | Each read | Same |
| This session's token counts and compactions, your auto-compact limit, the size of `MEMORY.md`, and whether a worktree lacks the main checkout's `CLAUDE.local.md` | Read on this computer, not sent anywhere | Each session | Remove the plugin |
| The tips you hid and the "Compact for me while I'm away" setting | Kept on this computer, in Claude Code's plugin storage | When you change them | Undo in the panel, or remove the plugin |

The panel records nothing in your Ottto account. It changes your settings or files only when you click a button, and each change of a file has an Undo. "Compact for me while I'm away" is off until you turn it on. Full list: [the panel's README](../plugins/ottto-session-advice/README.md).
