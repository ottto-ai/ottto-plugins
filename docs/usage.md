# Using Ottto in your agent

Ask in plain words; the [README](../README.md#what-you-can-ask) has examples.

## Shortcuts

You never need these, but they are quicker for common questions. In Codex, start them with `$` instead of `/`.

| Shortcut | What you get |
| --- | --- |
| `/ottto:cost [period]` | Your spend for a period, by model, app or machine, compared with the period before |
| `/ottto:why-expensive [period]` | What drives your spend, and what you can do about each part |
| `/ottto:optimize [focus]` | Savings Ottto measured for you, as exact changes on this computer that you approve one by one |
| `/ottto:session` | What the session you are in has used so far |
| `/ottto:ask [question]` | Anything else about your usage |
| `/ottto:setup` | Sign in, and check that Ottto has data from this computer |

## How to read costs

- **Value at API prices:** what a session's tokens would cost at the provider's pay-as-you-go API prices. On a subscription such as Claude Max or ChatGPT Pro you pay a flat fee instead, so this measures usage, not your bill.
- **Spend:** Ottto's view of what a period cost you: usage charges, plan fees and credits, with the basis shown beside the number. A number Ottto had to calculate is labeled as an estimate.
