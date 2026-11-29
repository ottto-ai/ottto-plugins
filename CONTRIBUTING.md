# Contributing

Thanks for helping improve the Ottto plugin. This repository holds the plugin's manifests, skills and documentation for Claude Code and Codex.

## Find your path

- **Fix a typo or a doc:** edit the file on GitHub and open a pull request. No issue needed.
- **Fix a bug:** open a pull request that says what a user will notice and how you checked it. Link the issue if there is one.
- **Add or rename a skill, or change what a skill sends to Ottto:** open an issue first (see below).
- **Report a bug or suggest an idea:** use the [issue forms](https://github.com/ottto-ai/ottto-plugins/issues/new/choose).
- **Report a vulnerability:** privately, as described in [SECURITY.md](SECURITY.md), never in a public issue or pull request.
- **Report a conduct problem:** email [conduct@ottto.net](mailto:conduct@ottto.net).
- **Get help using the plugin or your account:** see [SUPPORT.md](SUPPORT.md).

Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Open an issue first

For a new skill, a renamed or removed skill, or any change to what a skill reads on your computer or sends to Ottto, open an issue before you write it and wait for a maintainer to agree on the approach. The Ottto maintainers triage new issues and aim to give a first response within 5 working days.

We are unlikely to merge changes that add scripts, hooks or background processes, or that weaken the privacy rules in the skills.

Use redacted examples and made-up data. Keep account details, credentials, session IDs, transcripts and private logs out of issues and pull requests.

## Pull requests

Pull requests are squash-merged, and the pull request title becomes the commit message, so write it as one clear line (for example `fix(skills): clearer sign-in step in setup`).

## Checking a change

From the repository root, with Claude Code 2.1.281 or later:

```bash
claude plugin validate . --strict
```

```bash
claude plugin validate ./plugins/ottto --strict
```

Then load the plugin for one session and try the skill you changed:

```bash
claude --plugin-dir ./plugins/ottto
```

For a Codex change, register your checkout as a local marketplace (`codex plugin marketplace add <path to checkout>`), install `ottto@ottto`, and try the changed skill in a new session.

## Versions

The plugin follows semantic versioning. Its public interface is the install ID (`ottto@ottto`), the skill names, their arguments, and what each one sends to Ottto.

- **Major:** a skill is renamed or removed, the install ID changes, or a skill starts sending a new kind of data to Ottto.
- **Minor:** a new skill or argument, or a skill that behaves differently in a way users will notice.
- **Patch:** wording fixes and clearer instructions, with no change in what users can do.

Claude Code keeps an installed copy until the version changes, so every change under `plugins/ottto/` that users should get needs a version bump in both `plugins/ottto/.claude-plugin/plugin.json` and `plugins/ottto/.codex-plugin/plugin.json`, and a GitHub release with notes in user language. Version numbers only rise.
