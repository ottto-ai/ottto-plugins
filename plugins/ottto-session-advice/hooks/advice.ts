// The rule, as pure functions: Ottto's public compaction-and-prompt-caching
// guidance (general thresholds, the same for everyone), applied to one session.
import type { CompactEvent, LastRequest } from '../types'

export const NEVER_BELOW = 150_000
export const PLAN_THRESHOLD = 300_000
export const PER_TOKEN_THRESHOLD = 250_000
export const IDLE_COMPACT_MIN = 200_000
/** Summary output of a compaction, tokens (Ottto's cost table uses ~7K). */
const SUMMARY_OUT = 7_000
/** First request after a compaction when this session has not measured one. */
const DEFAULT_RESTART = 75_000

export type StateId =
  | 'waiting'
  | 'idle-summary'
  | 'compacted'
  | 'small'
  | 'warm-ok'
  | 'warm-big'
  | 'step-away'
  | 'cold-big'
  | 'cold-small'

/** ok: nothing to do. act: compacting pays now. info: something happened. */
export type Tone = 'ok' | 'act' | 'info'

export type Advice = {
  id: StateId
  tone: Tone
  headline: string
  /** One short sentence: why this state. */
  why: string
  /** Short facts drawn as chips: context, cache, route. */
  facts: string[]
  /** Context against the threshold that applies, for the meter. */
  meter?: { value: number; max: number; text: string }
  /** Whether a Compact now button belongs on this state. */
  offerCompact: boolean
  /** Ms until the cache lapses (negative once it has); null when unknown. */
  cacheLeftMs: number | null
  cost?: CostEstimate
}

export type CostEstimate = {
  typeNow: number
  compactFirst: number
  restartTokens: number
  /** True when restartTokens was measured in this session. */
  restartMeasured: boolean
  /** Which rate card the estimate used. */
  rates: string
}

type Rates = { input: number; read: number; w5m: number; w1h: number; out: number; name: string }

// Per million tokens, list price (Ottto advisor KB, Opus 5.5; Sonnet is half).
const OPUS: Rates = { input: 4, read: 0.2, w5m: 5, w1h: 8, out: 20, name: 'Opus list price' }
const SONNET: Rates = { input: 2, read: 0.1, w5m: 2.5, w1h: 4, out: 10, name: 'Sonnet list price' }

const ratesFor = (model: string): Rates | null =>
  /opus/i.test(model) ? OPUS : /sonnet/i.test(model) ? SONNET : null

export const k = (tokens: number): string =>
  tokens >= 1_000_000 ? `${(tokens / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M` : `${Math.round(tokens / 1000)}K`

export const minutes = (ms: number): string => {
  const m = Math.max(0, Math.round(ms / 60_000))
  if (m >= 36 * 60) return `${Math.round(m / 1440)} d`
  return m >= 90 ? `${Math.round(m / 60)} h` : `${m} min`
}

export const usd = (n: number): string => (n < 1 ? `$${n.toFixed(2)}` : `$${n.toFixed(1)}`)

/** Is the route one whose main conversation gets the one-hour cache? */
const isPlanRoute = (ttl: LastRequest['ttl'], route: string): boolean =>
  ttl !== null ? ttl === '1h' : route === 'claude.ai'

const estimate = (
  tokens: number,
  last: LastRequest,
  isWarm: boolean,
  restart: number,
  restartMeasured: boolean,
): CostEstimate | undefined => {
  const r = ratesFor(last.model)
  if (r === null) return undefined
  const write = last.ttl === '5m' ? r.w5m : r.w1h
  const m = 1_000_000
  const typeNow = isWarm ? (tokens * r.read) / m : (tokens * write) / m
  const summarize = ((isWarm ? r.read : r.input) * tokens + r.out * SUMMARY_OUT) / m
  const compactFirst = summarize + (restart * write) / m
  return { typeNow, compactFirst, restartTokens: restart, restartMeasured, rates: r.name }
}

export type AdviceInput = {
  now: number
  last: LastRequest | null
  /** The live context fill, from $.session.usage(); undefined right after a compaction. */
  contextTokens: number | undefined
  compactions: readonly CompactEvent[]
  route: string
  /** Ottto's personal threshold for this user, when its card gate passed. */
  capTokens?: number | null
  /** Ottto's billing basis, used only before a reply shows the cache lifetime. */
  billing?: 'subscription' | 'api' | 'mixed' | null
}

export const advise = ({ now, last, contextTokens, compactions, route, capTokens = null, billing = null }: AdviceInput): Advice => {
  if (last === null) {
    return {
      id: 'waiting',
      tone: 'info',
      headline: 'Measuring',
      why: 'No reply yet in this session.',
      facts: [],
      offerCompact: false,
      cacheLeftMs: null,
    }
  }
  const lastCompaction = compactions.at(-1)
  const ttlMs = last.ttl === '5m' ? 5 * 60_000 : last.ttl === '1h' ? 60 * 60_000 : null
  const cacheLeftMs = ttlMs === null ? null : last.at + ttlMs - now
  const isWarm = cacheLeftMs === null ? true : cacheLeftMs > 0
  const isPlan = last.ttl === null && billing !== null ? billing === 'subscription' : isPlanRoute(last.ttl, route)
  const threshold = capTokens ?? (isPlan ? PLAN_THRESHOLD : PER_TOKEN_THRESHOLD)
  const measured = compactions.findLast(c => c.restartTokens !== undefined)?.restartTokens
  const restart = measured ?? DEFAULT_RESTART
  const compactedSinceLast = lastCompaction !== undefined && lastCompaction.at > last.at

  const cacheFact =
    cacheLeftMs === null
      ? 'cache lifetime not seen yet'
      : isWarm
        ? `${last.ttl} cache · warm ${minutes(cacheLeftMs)}`
        : `${last.ttl} cache · cold ${minutes(-cacheLeftMs)}`
  const routeFact =
    capTokens !== null
      ? `your threshold ${k(capTokens)} (Ottto)`
      : isPlan
        ? 'plan threshold 300K'
        : 'per-token threshold 250K'

  if (compactedSinceLast && lastCompaction.trigger !== 'precompute' && !lastCompaction.skipped) {
    return {
      id: 'compacted',
      tone: 'ok',
      headline: 'Compacted',
      why: 'Your next message starts from the summary.',
      facts: [
        ...(lastCompaction.tokensBefore && lastCompaction.tokensAfter
          ? [`${k(lastCompaction.tokensBefore)} to ${k(lastCompaction.tokensAfter)}`]
          : []),
      ],
      offerCompact: false,
      cacheLeftMs,
    }
  }
  if (compactedSinceLast && lastCompaction.trigger === 'precompute' && !lastCompaction.skipped) {
    return {
      id: 'idle-summary',
      tone: 'info',
      headline: 'Idle summary ready',
      why: `Claude Code summarized this session ${minutes(lastCompaction.at - last.at)} after your last request. Your next message starts from it.`,
      facts: [
        ...(lastCompaction.tokensBefore ? [`${k(lastCompaction.tokensBefore)} summarized`] : []),
        cacheFact,
      ],
      offerCompact: false,
      cacheLeftMs,
    }
  }
  const tokens = compactedSinceLast
    ? (lastCompaction.tokensAfter ?? contextTokens ?? last.tokens)
    : (contextTokens ?? last.tokens)
  const facts = [`${k(tokens)} context`, cacheFact, routeFact]
  const meter = { value: tokens, max: threshold, text: `${k(tokens)} of ${k(threshold)}` }

  if (tokens < NEVER_BELOW) {
    return {
      id: isWarm ? 'small' : 'cold-small',
      tone: 'ok',
      headline: 'Keep going',
      why: `Under ${k(NEVER_BELOW)}, compacting does not pay.`,
      facts,
      meter,
      offerCompact: false,
      cacheLeftMs,
    }
  }
  const cost = estimate(tokens, last, isWarm, restart, measured !== undefined)
  if (!isWarm && cost !== undefined && cost.compactFirst >= cost.typeNow) {
    // The measured restart is big enough that compacting a cold session costs
    // more on the next message than just typing.
    return {
      id: 'cold-small',
      tone: 'ok',
      headline: 'Keep going',
      why: `Cache is cold, but compacting costs more than it saves here (~${usd(cost.compactFirst)} vs ~${usd(cost.typeNow)}). Task done? /clear or a new session.`,
      facts,
      meter,
      offerCompact: false,
      cacheLeftMs,
      cost,
    }
  }
  if (!isWarm) {
    return {
      id: 'cold-big',
      tone: 'act',
      headline: 'Cache is cold: compact before your next message',
      why: 'Typing now re-sends the whole context at the write price. Task done? /clear or a new session instead.',
      facts,
      meter,
      offerCompact: true,
      cacheLeftMs,
      cost,
    }
  }
  // Only when no idle summary can happen: one seen in this session says it will.
  const idleSummaries = compactions.some(c => c.trigger === 'precompute' && !c.skipped)
  if (last.ttl === '5m' && !idleSummaries) {
    return {
      id: 'step-away',
      tone: 'act',
      headline: `Compact before you step away · cold in ${minutes(cacheLeftMs ?? 0)}`,
      why: 'A 5-minute cache: any longer break re-sends it all.',
      facts,
      meter,
      offerCompact: true,
      cacheLeftMs,
      cost,
    }
  }
  if (tokens >= threshold) {
    return {
      id: 'warm-big',
      // A nudge, not an alarm: past the threshold while warm is a settings
      // question (auto-compact earlier), not a "compact now" moment.
      tone: 'info',
      headline: 'Past your threshold',
      why: 'Every request re-reads all of it. Compact when this task is done, or let auto-compact do it earlier.',
      facts,
      meter,
      offerCompact: true,
      cacheLeftMs,
      cost,
    }
  }
  return {
    id: 'warm-ok',
    tone: 'ok',
    headline: 'Keep going',
    why:
      isPlan && tokens >= IDLE_COMPACT_MIN
        ? 'Under the threshold. Idle compaction covers a long break.'
        : `Under the threshold. A break over ${minutes(cacheLeftMs ?? 0)} makes the cache cold.`,
    facts,
    meter,
    offerCompact: false,
    cacheLeftMs,
    cost,
  }
}

/** Status line text: short, always present once measured. */
export const statusText = (a: Advice): string => {
  const short: Record<StateId, string> = {
    waiting: 'measuring',
    'idle-summary': 'already compacted while idle',
    compacted: 'compacted',
    small: 'keep going',
    'cold-small': 'keep going',
    'warm-ok': 'keep going',
    'warm-big': 'compact at next pause',
    'step-away': 'compact before a break',
    'cold-big': 'cold: compact first',
  }
  const size = a.meter ? ` · ${k(a.meter.value)}` : ''
  const cache =
    a.cacheLeftMs === null ? '' : a.cacheLeftMs > 0 ? ` · warm ${minutes(a.cacheLeftMs)}` : ' · cold'
  return `${a.tone === 'act' ? '◆' : '●'} ${short[a.id]}${size}${cache}`
}
