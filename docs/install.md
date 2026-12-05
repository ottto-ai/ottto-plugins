# Install from the command line

The [README](../README.md#get-started) has the steps for the Claude and ChatGPT apps. On the command line:

## Claude Code

```bash
claude plugin marketplace add ottto-ai/ottto-plugins
claude plugin install ottto@ottto
claude mcp login plugin:ottto:ottto
```

For the optional panel (Claude Code only):

```bash
claude plugin install ottto-session-advice@ottto
```

## Codex CLI

```bash
codex plugin marketplace add ottto-ai/ottto-plugins
codex plugin add ottto@ottto
codex mcp login ottto
```

`ottto@ottto` is the plugin `ottto` from the marketplace `ottto`, which is this repository. Command-line installs stay on that computer.

## Update and remove

```bash
claude plugin update ottto@ottto
claude plugin uninstall ottto@ottto && claude plugin marketplace remove ottto
```

```bash
codex plugin marketplace upgrade ottto
codex plugin remove ottto@ottto && codex plugin marketplace remove ottto
```

Start a new session after an update. Removing the plugin deletes no data in your Ottto account.
