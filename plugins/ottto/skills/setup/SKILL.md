---
name: setup
description: "Connects this plugin to the user's Ottto account and checks that usage data is arriving. Use when Ottto tools are missing, ask for sign-in or return no data, or when the user asks to set up, connect or troubleshoot Ottto."
---

# Set up Ottto

This plugin adds the Ottto MCP server at `https://mcp.ottto.net/mcp`. It needs a one-time sign-in to the user's Ottto account. Sign-in happens in the browser. Never ask the user for a password, token or API key, and never put one in a file.

## 1. Sign in

- **Claude app:** ask the user to open **Customize > Plugins > Ottto**, then on its **Connectors** tab select **Connect**.
- **Claude Code in a terminal:** ask the user to run `claude mcp login plugin:ottto:ottto`, or to type `/mcp`, select the Ottto server and select **Authenticate**.
- **Codex:** ask the user to run `codex mcp login ottto` in a terminal, then start a new session.

The browser opens the Ottto sign-in page.

If the user added Ottto before (by hand or as a claude.ai connector), they can keep it. Claude may list the plugin's connection (`plugin:ottto:ottto`) beside the old one; the user signs in to the one they want this plugin to use. In Codex, a server the user added under the name `ottto` is used instead of the plugin's; `codex mcp list` shows where it points.

If the Ottto tools are missing altogether, check that the plugin is enabled and start a new session.

## 2. Check

Call `ask_ottto` with "How much did I spend on AI coding agents in the last 7 days?".

- A number: setup is done. Tell the user they can now ask about their agents, sessions and plans in plain words, and that the shortcuts are `ask`, `optimize`, `session` and `setup`.
- Sign-in needed: repeat step 1.
- Empty or partial: ask Ottto "Which of my AI coding apps are reporting data to Ottto?" and go to step 3 if this computer's apps are not among them.

## 3. No data from this computer

Ottto reads usage through the Ottto app for Mac (Apple silicon, macOS 14 or later), which runs on the computer where the coding agents run and includes the `ottto` command-line tool. On a computer without the Mac app, explain that answers use the data already in the user's Ottto account, and skip the steps below.

1. Check whether it is installed: `command -v ottto`.
2. If it is installed, run `ottto status --json` and read only whether the service is running and the account is connected. Do not print or paste the rest of the output.
3. If it is not installed, point the user to the install guide at https://ottto.net/docs/quickstart/ and stop. Do not install software unless the user asks for it.
