// The Compaction row: always first, always named "Compaction".
import { k, minutes, usd } from './advice'
import type { Advice } from './advice'
import type { Feed, FeedSaving } from '../types'
import type { IconName } from './look'

export type CompactionView = {
  icon: IconName
  /** act: a band and a primary Compact button. */
  isAct: boolean
  /** Two to five words: "Not needed now". */
  state: string
  /** After the state: "cold in 4 min". */
  sub?: string
  /** Hover lines, plain words. */
  lines: string[]
  /** Hover facts: Auto-compact, Cache. */
  facts: { k: string; v: string }[]
  meter?: { value: number; max: number; text: string }
  offerCompact: boolean
}

export const cacheText = (a: Advice, ttl: '5m' | '1h' | null): string => {
  if (a.cacheLeftMs === null) return 'not seen yet'
  const life = ttl === '5m' ? '5 min' : ttl === '1h' ? '1 hour' : ''
  return a.cacheLeftMs > 0 ? `${life}, cold in ${minutes(a.cacheLeftMs)}` : 'cold'
}

export const compactionView = (
  a: Advice,
  ctx: { ttl: '5m' | '1h' | null; autoAt: number | null; window: number | null; isCompacting: boolean },
): CompactionView => {
  const facts = [
    { k: 'Auto-compact', v: ctx.autoAt === null ? 'off' : `on at ${k(ctx.autoAt)}` },
    { k: 'Cache', v: cacheText(a, ctx.ttl) },
  ]
  // The meter's limit is where this session compacts right now: the
  // auto-compact limit, else the model's window.
  const limit = ctx.autoAt ?? ctx.window
  const meter =
    a.meter !== undefined && limit !== null
      ? { value: Math.min(a.meter.value, limit), max: limit, text: `${k(Math.min(a.meter.value, limit))} of ${k(limit)}` }
      : undefined
  if (ctx.isCompacting) {
    return { icon: 'busy', isAct: false, state: 'Compacting', lines: ['Claude Code is writing the summary.'], facts: [], offerCompact: false }
  }
  const estimate =
    a.cost && a.offerCompact
      ? [`Estimate, not your bill: ${usd(a.cost.typeNow)} typing now, ${usd(a.cost.compactFirst)} after compacting, at list prices.`]
      : []
  switch (a.id) {
    case 'waiting':
      return {
        icon: 'busy',
        isAct: false,
        state: 'Measuring',
        sub: 'until the first reply',
        lines: ['The panel reads this session’s context and cache after the first reply.'],
        facts: [],
        offerCompact: false,
      }
    case 'idle-summary':
      return {
        icon: 'good',
        isAct: false,
        state: 'Already compacted while idle',
        lines: [`${a.why} Nothing to do: you see it when you send your next prompt.`],
        facts,
        offerCompact: false,
      }
    case 'compacted':
      return {
        icon: 'good',
        isAct: false,
        state: 'Compacted',
        sub: 'measuring the new size',
        lines: [a.why, ...a.facts],
        facts: [],
        offerCompact: false,
      }
    case 'step-away':
      return {
        icon: 'warn',
        isAct: true,
        state: 'Compact before a break',
        ...(a.cacheLeftMs !== null ? { sub: `cold in ${minutes(a.cacheLeftMs)}` } : {}),
        lines: [
          `The cache goes cold in ${minutes(a.cacheLeftMs ?? 0)} and no idle summary is coming. Compact now and your next message starts small.`,
          ...estimate,
        ],
        facts,
        ...(meter ? { meter } : {}),
        offerCompact: true,
      }
    case 'cold-big':
      return {
        icon: 'warn',
        isAct: true,
        state: 'Compact before typing',
        lines: [`The cache is cold, so your next message re-reads all ${k(meter?.value ?? 0)}.`, ...estimate],
        facts,
        ...(meter ? { meter } : {}),
        offerCompact: true,
      }
    case 'warm-big':
      // Past the size that fits this user, but nothing to do now: the setting
      // is the Auto-compact row's job (one meaning per row).
      return {
        icon: 'good',
        isAct: false,
        state: 'Not needed now',
        lines: [
          `Past ${k(a.meter?.max ?? 0)}, the size that fits you. Nothing to do now: compact when this task is done, or let auto-compact do it (the Auto-compact row).`,
          ...estimate,
        ],
        facts,
        ...(meter ? { meter } : {}),
        offerCompact: true,
      }
    default:
      return {
        icon: 'good',
        isAct: false,
        state: 'Not needed now',
        lines: [a.why],
        facts,
        ...(meter ? { meter } : {}),
        offerCompact: false,
      }
  }
}

/** Status line and widget text. */
export const compactionShort = (v: CompactionView): string => (v.sub && v.isAct ? `${v.state} · ${v.sub}` : v.state)

const dollars = (n: number): string => `$${Math.round(n).toLocaleString('en-US')}`

/**
 * What Ottto says the recommended limit would have saved: one line
 * at rest, the rest on click. Numbers as served; on a plan it is usage room.
 */
export const savingView = (s: FeedSaving, billing: Feed['billing']): { short: string; lines: string[] } => {
  const plan = billing === 'subscription' || billing === 'mixed'
  const days = `the last ${s.windowDays} days`
  const short =
    plan && s.share !== null
      ? `A ${k(s.capTokens)} limit would have used ${Math.round(s.share * 100)}% less of your plan in ${days}`
      : `A ${k(s.capTokens)} limit would have saved ${dollars(s.netUsd)} in ${days}`
  const lines: string[] = []
  const from = s.sessions !== null ? ` from ${s.sessions} of your sessions` : ''
  if (s.lowUsd !== null && s.highUsd !== null) lines.push(`Ottto's estimate${from}: ${dollars(s.lowUsd)} to ${dollars(s.highUsd)}.`)
  else if (from.length > 0) lines.push(`Ottto's estimate${from}.`)
  const rereads = s.parts.rereads
  if (rereads !== null && rereads > s.netUsd) {
    const extra = s.extraCompactions !== null && s.extraCompactions > 0 ? `the ${s.extraCompactions} extra compactions` : 'the extra compactions'
    lines.push(`Fewer re-reads save ${dollars(rereads)}; ${extra} and the work after them cost ${dollars(rereads - s.netUsd)}.`)
  }
  lines.push(plan ? `On a plan this is room under your usage limits, not your bill: ${dollars(s.netUsd)} at API list prices.` : 'At API list prices.')
  return { short, lines }
}
