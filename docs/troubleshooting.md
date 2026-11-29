# Troubleshooting

- **Ottto doesn't answer, or the shortcuts are missing.** Start a new session. Check that Ottto is installed and turned on: in the Claude app under **Customize > Plugins**, in Codex under **Plugins**, or with `claude plugin list` / `codex plugin list`.
- **Your agent asks you to sign in.** Repeat the sign-in step in the [README](../README.md#get-started), or run `/ottto:setup` (Codex: `$ottto:setup`).
- **Signed in, but no numbers.** Ottto has no data from your Mac yet. Check that the Ottto app is running and connected; `/ottto:setup` checks this for you.
- **"Session not found" right after you start.** A running session can take a few minutes to reach Ottto. Try again shortly.
- **You connected Ottto another way before** (`claude mcp add`, `codex mcp add`, or the Ottto connector in Claude). You can keep it. Claude may list the plugin's connection beside the old one; sign in to the plugin's connection too (see [Get started](../README.md#get-started)). In Codex, run `codex mcp list` to check that `ottto` points at `https://mcp.ottto.net/mcp`.

Still stuck? See [SUPPORT.md](../SUPPORT.md).
