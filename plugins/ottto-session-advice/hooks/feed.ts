// Ottto's session advice feed (option C): the personal threshold and the open
// tips for this app, read through the user's own Ottto connector. Signed out,
// not granted, offline or slow: the mod simply works without it.
import type { EngineInterface } from 'claude-code'

import type { Feed, FeedItem, FeedSaving, FeedSession } from '../types'

const TOOL = 'get_ottto_session_advice'
/**
 * Ottto's MCP server as /mcp may list it: the Ottto plugin's copy first, then
 * a user-scope `claude mcp add ottto`, then the claude.ai connector. The mod
 * lists no server of its own: a copy in its manifest is a second server that
 * asks every user to sign in (seen on Desktop 2.1.331), even users who never
 * want Ottto.
 */
const SERVERS = ['plugin:ottto:ottto', 'ottto', 'claude.ai Ottto', 'Ottto']
/**
 * Every 15 minutes, plus when the panel opens and after a compaction.
 * The server keeps the account half 10 min; this session's cost and
 * compactions reach Ottto with a delay anyway.
 */
export const REFRESH_MS = 900_000
/** An open or a compaction asks again only if the last read is older than this. */
export const SOON_MS = 60_000

/** The Ottto server the last read reached; null when none. */
export let ottoServer: string | null = null
const TIMEOUT_MS = 30_000

const str = (v: unknown): string | null => (typeof v === 'string' && v.length > 0 ? v : null)

const LEVELS = new Set(['account', 'agent', 'machine', 'repository'])

const parseItem = (v: unknown): FeedItem | null => {
  if (typeof v !== 'object' || v === null) return null
  const o = v as Record<string, unknown>
  const id = str(o.id)
  const title = str(o.title)
  const link = str(o.link)
  if (id === null || title === null) return null
  const scope = (typeof o.scope === 'object' && o.scope !== null ? o.scope : {}) as Record<string, unknown>
  const action = (typeof o.action === 'object' && o.action !== null ? o.action : {}) as Record<string, unknown>
  const level = str(scope.level)
  return {
    id,
    kind: str(o.kind) ?? 'other',
    title: title.slice(0, 80),
    hover: (str(o.hover) ?? '').slice(0, 300),
    // Links only into Ottto's own app.
    link: link !== null && link.startsWith('https://app.ottto.net/') ? link : '',
    level: level !== null && LEVELS.has(level) ? level : '',
    appliesHere: typeof scope.applies_here === 'boolean' ? scope.applies_here : null,
    // Text for the user to send: only ever put in the prompt box or handed to
    // an agent the user starts, never run by the mod itself.
    prompt: action.kind === 'add_prompt' ? (str(action.prompt) ?? '').slice(0, 2000) : '',
  }
}

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)

const parseSession = (v: unknown): FeedSession | null => {
  if (typeof v !== 'object' || v === null) return null
  const o = v as Record<string, unknown>
  const state = o.state === 'found' || o.state === 'not_found' || o.state === 'ambiguous' || o.state === 'unavailable' ? o.state : null
  if (state === null) return null
  const c = (typeof o.compactions === 'object' && o.compactions !== null ? o.compactions : {}) as Record<string, unknown>
  const cost = (typeof o.cost === 'object' && o.cost !== null ? o.cost : {}) as Record<string, unknown>
  const link = str(o.link)
  return {
    state,
    model: str(o.model),
    compactions: num(c.count),
    costUsd: num(cost.amount_usd),
    link: link !== null && link.startsWith('https://app.ottto.net/') ? link : '',
  }
}

const obj = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {})

/** `compaction.saving` (schema v2): passed through as served; anything odd is no saving. */
const parseSaving = (c: Record<string, unknown>): FeedSaving | null => {
  const s = obj(c.saving)
  const cap = num(s.cap_tokens)
  const net = num(s.net_saving_usd)
  if (cap === null || net === null || net <= 0) return null
  if (s.money_availability !== 'complete' && s.money_availability !== 'known_subtotal') return null
  const band = s.range_basis === 'band'
  const p = obj(s.parts)
  const share = num(s.app_saving_share)
  return {
    capTokens: cap,
    netUsd: net,
    lowUsd: band ? num(s.range_low_usd) : null,
    highUsd: band ? num(s.range_high_usd) : null,
    share: share !== null && share > 0 && share < 1 ? share : null,
    parts: {
      rereads: num(p.fewer_rereads_usd),
      compactions: num(p.compactions_usd),
      rewrite: num(p.rewrite_usd),
      rework: num(p.rework_usd),
      priceStep: num(p.price_step_usd),
    },
    sessions: num(s.sessions_affected),
    extraCompactions: num(s.extra_compactions),
    complete: s.money_availability === 'complete',
    windowDays: num(c.window_days) ?? 7,
  }
}

/** Strict read of schema_version 1 or 2; anything else is treated as no feed. */
export const parseFeed = (raw: unknown, now: number): Feed | null => {
  if (typeof raw !== 'object' || raw === null) return null
  const o = raw as Record<string, unknown>
  if ((o.schema_version !== 1 && o.schema_version !== 2) || o.status === 'unavailable') return null
  const c = (typeof o.compaction === 'object' && o.compaction !== null ? o.compaction : {}) as Record<string, unknown>
  const cap = c.card_gate === 'passed' && typeof c.recommended_cap_tokens === 'number' ? c.recommended_cap_tokens : null
  const billing = c.billing_basis === 'subscription' || c.billing_basis === 'api' || c.billing_basis === 'mixed' ? c.billing_basis : null
  const items = (Array.isArray(o.opportunities) ? o.opportunities : [])
    .map(parseItem)
    .filter((i): i is FeedItem => i !== null)
    .filter(i => i.kind !== 'context_size') // the live compaction item covers this
    .slice(0, 8)
  return {
    fetchedAt: now,
    capTokens: cap !== null && cap >= 100_000 ? cap : null,
    billing,
    items,
    session: o.schema_version === 2 ? parseSession(o.session) : null,
    saving: o.schema_version === 2 && cap !== null ? parseSaving(c) : null,
  }
}

const jsonText = (text: string | undefined): unknown => {
  if (text === undefined || text.length > 200_000) return null
  try {
    return JSON.parse(text) as unknown
  } catch {
    return null
  }
}

function withTimeout<T>($: EngineInterface, p: Promise<T>): Promise<T> {
  return Promise.race([p, $.clock.sleep(TIMEOUT_MS).then((): T => { throw new Error('timeout') })])
}

/**
 * Reads the feed once. Never throws; null when there is nothing to use.
 *
 * Uses the first copy of Ottto's server the session already has; none means
 * the mod works on its own, with no sign-in prompt.
 */
export async function fetchFeed($: EngineInterface): Promise<Feed | null> {
  try {
    let server: string | null = null
    const tried: Record<string, string> = {}
    for (const name of SERVERS) {
      const c = await withTimeout($, $.mcp.connect(name))
      tried[name] = c.isConnected ? `connected as ${c.server}` : c.reason
      if (c.isConnected) {
        server = c.server
        break
      }
    }
    await $.store.set('mcpConnect', tried)
    ottoServer = server
    if (server === null) return null
    // v2 matches tips to this session; a v1 server refuses the extra key, so
    // retry without it.
    const sid = await $.session.id()
    let r = await withTimeout($, $.mcp.call(server, TOOL, { app: 'claude_code', native_session_id: sid }))
    if (r.isError) r = await withTimeout($, $.mcp.call(server, TOOL, { app: 'claude_code' }))
    if (r.isError) {
      await $.store.set('feedError', r.content.map(b => b.text ?? b.type).join(' ').slice(0, 300))
      return null
    }
    // The tool declares no output schema, so its JSON comes as the text block.
    const raw = r.structuredContent ?? jsonText(r.content.find(b => b.type === 'text')?.text)
    const feed = parseFeed(raw, await $.clock.now())
    await $.store.set('feedResult', {
      server,
      status: (raw as { status?: unknown } | null | undefined)?.status ?? null,
      items: feed?.items.length ?? null,
      cap: feed?.capTokens ?? null,
    })
    return feed
  } catch (err) {
    await $.store.set('feedError', String(err).slice(0, 300))
    return null
  }
}
