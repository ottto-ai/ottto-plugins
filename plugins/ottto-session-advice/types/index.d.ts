/** The main conversation's last model request, as the mod saw it. */
export type LastRequest = {
  /** When the request went out ($.clock.now() ms): the cache clock starts here. */
  at: number
  /** The lifetime the main conversation's cache writes got; null until one is seen. */
  ttl: '5m' | '1h' | null
  /** Input side of the response: uncached + cache read + cache write. */
  tokens: number
  model: string
}

/** One compaction of the main conversation, as the session.compact hook saw it. */
export type CompactEvent = {
  at: number
  trigger: 'manual' | 'auto' | 'plugin' | 'precompute'
  tokensBefore?: number
  tokensAfter?: number
  /** False when core reused a summary it had already computed (no request made). */
  hadRequest: boolean
  skipped?: string
  /** Input tokens of the first main request after this compaction: what a restart really costs. */
  restartTokens?: number
}

/** One open Ottto optimization that applies to this app (get_ottto_session_advice). */
export type FeedItem = {
  id: string
  kind: string
  title: string
  hover: string
  link: string
  /** v2: account | agent | machine | repository; '' from v1. */
  level: string
  /** v2: does the tip's repo or machine match this session? null: can't tell. */
  appliesHere: boolean | null
  /** v2: the web card's "Copy prompt" text; '' when none. */
  prompt: string
}

/** v2: this session as Ottto has it; numbers as served, unknown stays null. */
export type FeedSession = {
  state: 'found' | 'not_found' | 'ambiguous' | 'unavailable'
  model: string | null
  compactions: number | null
  costUsd: number | null
  link: string
}

/**
 * v2 `compaction.saving`: what the recommended limit would have saved over the
 * window, as Ottto's Optimize card has it. Null whenever that card is hidden
 * or the money is unknown; null is never $0.
 */
export type FeedSaving = {
  capTokens: number
  netUsd: number
  /** Only when Ottto's range basis is "band". */
  lowUsd: number | null
  highUsd: number | null
  /** Share of the window's whole spend (the "N% less" figure). */
  share: number | null
  parts: { rereads: number | null; compactions: number | null; rewrite: number | null; rework: number | null; priceStep: number | null }
  sessions: number | null
  extraCompactions: number | null
  /** known_subtotal: show the number alone. */
  complete: boolean
  windowDays: number
}

/** What the mod keeps from Ottto's session advice feed; null when signed out or unavailable. */
export type Feed = {
  fetchedAt: number
  /** Personal threshold, only when Ottto's card gate passed. */
  capTokens: number | null
  billing: 'subscription' | 'api' | 'mixed' | null
  items: FeedItem[]
  session: FeedSession | null
  saving: FeedSaving | null
}

/** What a row turned into after a click: a quiet line instead of the tip. */
export type RowState = {
  st: 'done' | 'dismissed' | 'sub' | 'subDone' | 'session' | 'filled' | 'failed'
  /** The quiet line's text, when the row's own done text is not it. */
  text?: string
  /** The subagent a "Run agent" started. */
  agentId?: string
  /** What Undo restores, as the action wrote it down (JSON). */
  undo?: string
}

/** Tokens of every answered request in this session, by type. */
export type Totals = { input: number; read: number; write: number; output: number }

declare module 'claude-code' {
  interface PluginState {
    'ottto-session-advice': {
      last: Shaped<LastRequest | null>
      compactions: Shaped<CompactEvent[]>
      route: string
      tick: number
      feed: Shaped<Feed | null>
      /** The row whose ⋯ menu is open, or ''. */
      menu: string
      /** Row ids pinned open by a click. */
      pinned: string[]
      /** "Across your sessions" open. */
      across: boolean
      rows: Shaped<Record<string, RowState>>
      /** "Compact" pressed, until the compaction lands. */
      compacting: boolean
      totals: Shaped<Totals>
    }
  }
}
