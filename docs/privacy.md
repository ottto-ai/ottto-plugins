# Privacy

This page describes what the Ottto plugin for Claude Code and Codex does with your data. The [Ottto privacy policy](https://app.ottto.net/privacy) and its [supplement for AI apps](https://app.ottto.net/chatgpt-app/privacy) cover the Ottto service itself, including retention.

The plugin is instructions for your agent (skills) and the address of Ottto's server (`https://mcp.ottto.net/mcp`). It has no scripts, hooks, binaries or background processes: everything it does, your coding agent does by following these instructions. You can read every file in [`plugins/ottto`](../plugins/ottto).

## What goes where

| What | Goes to | When | Your control |
| --- | --- | --- | --- |
| Your usage question, and IDs Ottto needs to answer it (the current session or thread for `/ottto:session`, an answer page or an investigation) | Ottto | Each time your agent calls Ottto | Ask or don't ask; remove the plugin or disconnect it |
| The question with limited account context: your calendar settings, your apps, and the names of your recent models and computers. For plan or limit questions also your subscriptions: their names as Ottto shows them, which can include account emails, their prices, and current limit readings | Anthropic (Claude) or OpenAI (GPT), so Ottto can work out which of your data answers it. Neither trains its models on it | Each question | Disconnect |
| The answer | Your coding agent, and from there its own model provider | Each answer | Your agent's settings |
| Your local agent setup, read by `/ottto:optimize` and `/ottto:setup` | Stays with your agent; the skills tell it not to send this to Ottto | When you run those commands | Don't run them |
| Usage from your Macs | Ottto, through the Ottto app for Mac | Only after you connect a Mac | See [the Ottto app's privacy notes](https://github.com/ottto-ai/ottto/blob/main/docs/privacy.md) |

## What your agent sends

Claude Code or Codex connects to Ottto and signs in for you. The skills tell your agent to send a short usage question and to leave code, prompts, transcripts, file paths, credentials and local settings out of it. They are instructions to a model, not a filter, so keep sensitive text out of your own usage questions.

Your agent can pick a skill on its own when your request matches it, and in Claude Code the skills pre-approve Ottto's read tools for that turn. Other approval prompts depend on your settings.

Like anything your agent reads, your local setup and Ottto's answers can become part of what your agent sends to its own model provider.

## How Ottto answers

An AI model reads your question to pick which of your data answers it: Claude, from Anthropic, or GPT, from OpenAI, when Claude is unavailable or Ottto uses GPT for questions. Both receive it through their APIs under Ottto's own account, and neither trains its models on it. The numbers and rows in an answer come from your Ottto data, not from that model. The model writes only short text around them: how it understood the question, a clarifying question with choices, and the wording of an investigation it proposes.

## What needs your OK

Asking only reads. Two things go further, and both wait for you:

- To apply a saving, your agent may suggest editing a settings file on this computer. It shows you each edit first and makes it only if you approve.
- Ottto may suggest a deeper investigation of your costs. It runs in Ottto's cloud, can take several minutes, counts toward your organization's investigation limits and saves a report in Ottto. It needs organization admin permission, and it starts only after you say yes in your session and then confirm it, in your agent's form or in Ottto.

## Sign-in and disconnecting

You sign in to Ottto in your browser. Claude Code or Codex stores the resulting token, not the plugin. Removing the plugin deletes no data in your Ottto account. To cut off access from Ottto's side, open [Ottto](https://app.ottto.net), go to **Settings > Connected apps** and select **Disconnect**.
