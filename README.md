# Ottto for your coding agent

Ottto shows what is right and what is wrong with your coding agents. This plugin brings it into Claude Code and Codex, so you can ask about it without leaving your session. Other agents can connect to Ottto's server directly.

- **What should you optimize:** where your cost goes and which setup problems hold your agents back, such as caching issues and `AGENTS.md` files that are too large.
- **Find where to spend less:** the biggest savings Ottto measured for you, turned into exact changes on this computer that you approve one by one.
- **Everyday work:** spend, usage and plan limits across your agents, models, Macs and repositories, and what changed when cost went up.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/how-it-works-dark.svg">
    <img alt="In Claude Code or Codex you ask in plain words, for example how to pay less for your agents, what to optimize, or what caused a rise in cost; the Ottto plugin, which is skills and Ottto's server address with no scripts, hooks or background processes, sends that short question signed in as you to your Ottto account, which holds your spend and usage, plan limits and savings to make from the data your Macs sent with the Ottto app, and the answer, read from your data, comes back to your agent, and the skills tell your agent to leave code, prompts, transcripts, file paths, credentials and local settings out of its questions." src="docs/assets/readme/how-it-works-light.svg" width="860">
  </picture>
</p>

## Get started

Ottto's plugin is not in the official Claude or Codex plugin directories yet. You add it from this repository's marketplace, `ottto-ai/ottto-plugins`, then sign in to Ottto once.

<table>
<tr><td width="1000">
<details>
<summary>&nbsp;<b>Claude app</b></summary>
<br>
<ol>
<li>Open <b>Customize</b> and select the <b>Plugins</b> tab. Select <b>Add &gt; Add marketplace</b> and enter <code>ottto-ai/ottto-plugins</code>.</li>
<li>Under <b>Discover</b>, find <b>Ottto</b> and select <b>Add</b>.</li>
<li>Select <b>Ottto</b> to open its plugin page. On that page's own <b>Connectors</b> tab (not the Connectors tab at the top of Customize), select <b>Connect</b>, sign in to Ottto and select <b>Allow</b>.</li>
</ol>
Works in Chat and Claude Code, on every computer signed in to your Claude account. Plugins need a paid Claude plan. If you already use the Ottto connector, connect here once more; both can stay.
<br><br>
</details>
</td></tr>
<tr><td width="1000">
<details>
<summary>&nbsp;<b>ChatGPT app (Codex)</b></summary>
<br>
<ol>
<li>Open <b>Plugins</b>, select <b>Add &gt; Add a marketplace</b> and enter <code>ottto-ai/ottto-plugins</code>.</li>
<li>On the <b>Personal</b> tab, find <b>Ottto</b> and add it.</li>
<li>Sign in to Ottto when asked.</li>
</ol>
<br>
</details>
</td></tr>
<tr><td width="1000">
<details>
<summary>&nbsp;<b>Command line (Claude Code CLI, Codex CLI)</b></summary>
<br>
<p>Three commands each: <a href="docs/install.md">docs/install.md</a>.</p>
</details>
</td></tr>
</table>

Ottto answers from the data in your Ottto account. If you haven't yet, [download Ottto for Mac](https://install.ottto.net/ottto-local-platform/releases/stable/latest/Ottto-macos-arm64.dmg) (Apple silicon, macOS 14 or later) to send your Claude Code and Codex usage; accounts and cloud bills you connect in [Ottto](https://app.ottto.net) count too.

Using Claude Code? The optional **Ottto for Claude Code** plugin (`ottto-session-advice`) adds a panel that says when to compact your session and shows Ottto's tips for it. Add it from the same marketplace; it is code that runs in Claude Code, described in [its README](plugins/ottto-session-advice/README.md).

Using another AI app or agent? Ottto's server works with any app that can connect a remote MCP server: [connect Ottto directly](https://ottto.net/docs/mcp/).

## What you can ask

Just ask any question about your agents and sessions, in plain words. You don't need a command or to say "Ottto": your agent knows to ask Ottto. For example:

1. *"What can I optimize in my agent work or repo?"*
2. *"How can I pay less for my agents?"*
3. *"What caused the rise in cost yesterday?"*
4. *"What is the state of all my subscriptions?"*

<table>
<tr><td width="1000">
<details>
<summary>&nbsp;<b>More things you can ask</b></summary>
<br>
<ul>
<li><i>"Which models cost me the most this month, and how does that compare with last month?"</i></li>
<li><i>"What were my five most expensive sessions last week?"</i></li>
<li><i>"Which repositories cost the most?"</i></li>
<li><i>"How much of my weekly Claude limit is left, and when does it reset?"</i></li>
<li><i>"Which MCP servers take up the most context?"</i></li>
<li><i>"How well is prompt caching working for me?"</i></li>
<li><i>"What does Ottto recommend I change first?"</i></li>
<li><i>"At what time of day am I most active?"</i></li>
<li><i>"Did any AI provider change its prices or limits recently?"</i></li>
<li><i>"Is Ottto getting data from all my Macs?"</i></li>
</ul>
Ottto answers from the same data as the <a href="https://app.ottto.net">Ottto web app</a>, with the same permissions. When data is missing or partial, the answer says so.
</details>
</td></tr>
</table>

Prefer shortcuts? There are a few commands too, and notes on reading costs: [docs/usage.md](docs/usage.md).

## Privacy

The `ottto` plugin is instructions for your agent (skills) and the address of Ottto's server; no scripts or background processes. The optional `ottto-session-advice` plugin is code that runs in Claude Code and sends Ottto only the session's ID. Your agent sends Ottto short usage questions. Ottto sends each question to Anthropic or OpenAI (Claude or GPT) to pick the data that answers it; neither trains on it. The numbers come from your Ottto data. Asking only reads: editing a settings file waits for your OK. Full detail: [docs/privacy.md](docs/privacy.md) and the [privacy policy for AI apps](https://ottto.net/chatgpt-app/privacy).

## Update and remove

Updates are not automatic for this marketplace unless you turn them on. To update or remove it, open Ottto under **Plugins** in your app ([command line](docs/install.md#update-and-remove)), then start a new session. What changed: [release notes](https://github.com/ottto-ai/ottto-plugins/releases).

Removing the plugin deletes no data in your Ottto account. To cut off access from Ottto's side, open [Ottto](https://app.ottto.net), go to **Settings > Connected apps** and select **Disconnect**.

## Support

- Something not working: [troubleshooting](docs/troubleshooting.md) and the [connection guide](https://ottto.net/docs/mcp/)
- Bugs and ideas for this plugin: [open an issue](https://github.com/ottto-ai/ottto-plugins/issues/new/choose). Issues are public, so leave out account details, session IDs and raw tool output.
- Your account or anything private: [support@ottto.net](mailto:support@ottto.net). All channels: [SUPPORT.md](SUPPORT.md).
- Security problems: see [SECURITY.md](SECURITY.md). Never in a public issue.

## Open source

This repository holds the plugin only: manifests and skills, under Apache-2.0. Ottto's local service and command-line tool are open source in [ottto-ai/ottto](https://github.com/ottto-ai/ottto). The hosted Ottto service is not here.

[Docs](https://ottto.net/docs/mcp/) · [Releases](https://github.com/ottto-ai/ottto-plugins/releases) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Privacy](https://ottto.net/chatgpt-app/privacy) · [Terms](https://app.ottto.net/terms) · Apache-2.0 [license](LICENSE)
