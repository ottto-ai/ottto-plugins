// Ottto's in-session panel: "This session" (compaction and tips for the live
// session) and "Across your sessions". Every row is one line at rest; a click
// opens it. A band above the prompt shows only when acting pays now.
import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderChildren } from 'claude-code'

import type { CompactEvent, FeedItem, LastRequest, RowState, Totals } from '../types'
import {
  AWAY_NOTE,
  discuss,
  awayOn,
  awayRule,
  compactNow,
  dismissedIds,
  doIt,
  openAgent,
  runAgent,
  setAway,
  setDismissed,
  suggestSession,
  undoIt,
} from './actions'
import { advise } from './advice'
import type { Advice } from './advice'
import { REFRESH_MS, SOON_MS, fetchFeed } from './feed'
import { compactionShort, compactionView, savingView } from './items'
import type { CompactionView } from './items'
import { GLYPH, HEX, hairlineSvg, iconSvg, meterSvg } from './look'
import type { IconName } from './look'
import { KIND, autoCompactTip, feedTip, localTips } from './tips'
import type { Tip } from './tips'

const last = atom({ plugin: 'ottto-session-advice', key: 'last' } as const, null, { shape: 'last-1' })
const compactions = atom({ plugin: 'ottto-session-advice', key: 'compactions' } as const, [], { shape: 'compactions-1' })
const route = atom({ plugin: 'ottto-session-advice', key: 'route' } as const, 'unknown')
const tick = atom({ plugin: 'ottto-session-advice', key: 'tick' } as const, 0)
const feed = atom({ plugin: 'ottto-session-advice', key: 'feed' } as const, null, { shape: 'feed-3' })
/** The row whose ⋯ menu is open, or ''. */
const menu = atom({ plugin: 'ottto-session-advice', key: 'menu' } as const, '')
const pinned = atom({ plugin: 'ottto-session-advice', key: 'pinned' } as const, [] as string[])
const across = atom({ plugin: 'ottto-session-advice', key: 'across' } as const, false)
const rows = atom({ plugin: 'ottto-session-advice', key: 'rows' } as const, {} as Record<string, RowState>, { shape: 'rows-1' })
const compacting = atom({ plugin: 'ottto-session-advice', key: 'compacting' } as const, false)
const totals = atom({ plugin: 'ottto-session-advice', key: 'totals' } as const, { input: 0, read: 0, write: 0, output: 0 } as Totals, {
  shape: 'totals-1',
})

const PANE = 'panel'
const PANE_TITLE = 'oto'
const AUTO_TIP = 'local:auto-compact'
const ACROSS_SHOWN = 5
const OTTTO = 'https://app.ottto.net'
const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)

const current = async ($: EngineInterface): Promise<Advice> => {
  const usage = await $.session.usage()
  const f = await read($, feed)
  return advise({
    capTokens: f?.capTokens ?? null,
    billing: f?.billing ?? null,
    now: await $.clock.now(),
    last: await read($, last),
    contextTokens: usage.context.tokens,
    compactions: await read($, compactions),
    route: await read($, route),
  })
}

/** Where auto-compact runs for this session, and the model's window, from Claude Code's own breakdown. */
const limits = async ($: EngineInterface): Promise<{ autoAt: number | null; window: number | null }> => {
  try {
    const b = (await $.session.usage({ breakdown: 'summary' })).context.breakdown
    if (b === undefined) return { autoAt: null, window: null }
    return { autoAt: b.isAutoCompactEnabled ? (b.autoCompactThreshold ?? null) : null, window: b.rawMaxTokens }
  } catch {
    return { autoAt: null, window: null }
  }
}

/** Local checks are slow-ish (a git call, a file read): once a minute is plenty. */
let localCache: { at: number; tips: Tip[] } | null = null
const local = async ($: EngineInterface): Promise<Tip[]> => {
  const now = await $.clock.now()
  if (localCache === null || now - localCache.at > 60_000) localCache = { at: now, tips: await localTips($) }
  return localCache.tips
}

type View = {
  a: Advice
  c: CompactionView
  autoAt: number | null
  here: Tip[]
  others: Tip[]
  signedIn: boolean
  rowState: Record<string, RowState>
  saving: { short: string; lines: string[] } | null
}

const view = async ($: EngineInterface): Promise<View> => {
  const a = await current($)
  const f = await read($, feed)
  const lr = await read($, last)
  const { autoAt, window } = await limits($)
  const c = compactionView(a, { ttl: lr?.ttl ?? null, autoAt, window, isCompacting: await read($, compacting) })
  const rowState = await read($, rows)
  const gone = await dismissedIds($)
  // A tip dismissed in this session stays as its quiet line, with Undo.
  const keep = (t: Tip) => !gone.has(t.id) || rowState[t.id]?.st === 'dismissed'
  const auto = a.meter ? autoCompactTip(autoAt, a.meter.max, (f?.capTokens ?? null) !== null) : null
  const here = [...(auto ? [auto] : []), ...(await local($))].filter(keep)
  // Ottto's tips that apply here join "This session"; the rest stay "Across".
  const isHere = (i: FeedItem) => i.appliesHere === true || (i.appliesHere === null && (i.level === 'account' || i.level === 'agent'))
  const items = f?.items ?? []
  here.push(...items.filter(isHere).map(feedTip).filter(keep))
  // A change done here keeps its row and Undo even when the tip itself is gone
  // (Set to 300K ends the auto-compact tip).
  for (const [id, r] of Object.entries(rowState)) {
    if (r.st !== 'done' || r.undo === undefined || here.some(t => t.id === id)) continue
    const text = r.text ?? (id === 'local:auto-compact' ? 'Auto-compact limit set to 300K.' : 'Done.')
    here.unshift({ id, kind: 'money', headline: text, topic: text, short: '', why: '', paths: [], type: 'none', done: text, inOttto: false })
  }
  const others = items.filter(i => !isHere(i)).map(feedTip).filter(keep)
  const sv = f?.saving ?? null
  const saving = sv !== null ? savingView(sv, f?.billing ?? null) : null
  return { a, c, autoAt, here, others, signedIn: f !== null, rowState, saving }
}

let feedAskedAt = 0
const refreshFeed = async ($: EngineInterface) => {
  feedAskedAt = await $.clock.now()
  const next = await fetchFeed($)
  await update($, feed, () => next)
}

/** On opening the panel or after a compaction: a fresh read, at most once a minute. */
const refreshSoon = async ($: EngineInterface) => {
  if ((await $.clock.now()) - feedAskedAt >= SOON_MS) void refreshFeed($)
}

const openPane = async ($: EngineInterface) => {
  void refreshSoon($)
  return $.ui.open({ id: PANE, title: PANE_TITLE, focus: true })
}

const setRow = async ($: EngineInterface, id: string, st: RowState | null) => {
  await update($, rows, prev => {
    const next = { ...prev }
    if (st === null) delete next[id]
    else next[id] = st
    return next
  })
}

const togglePin = async ($: EngineInterface, id: string) => {
  await update($, pinned, prev => (prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]))
}

/** The meter grows from where it was drawn last (220 ms), then stays still. */
let meterSeen: number | null = null
const meterFrom = (value: number, max: number): number | null => {
  const to = Math.min(1, value / max)
  const from = meterSeen
  meterSeen = to
  return from === null ? 0 : from
}

/** "Compact for me while I'm away": one compaction per break, on the rules in actions.ts. */
let awayDoneFor = 0
const awayCheck = async ($: EngineInterface) => {
  if (!(await awayOn($))) return
  const lr = await read($, last)
  if (lr === null || awayDoneFor === lr.at || (await read($, compacting))) return
  const list = await read($, compactions)
  const lastC = list.at(-1)
  if (lastC !== undefined && lastC.at > lr.at && lastC.skipped === undefined) return // done in this break
  const a = await current($)
  if (a.meter === undefined) return
  const now = await $.clock.now()
  const rule = awayRule(now - lr.at, a.meter.value, a.meter.max, lr.ttl)
  if (rule === null) return
  awayDoneFor = lr.at
  try {
    await $.session.compact()
  } catch {
    awayDoneFor = 0 // mid-turn: try again on the next check
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    for (const name of ['ottto-session-advice']) {
      await $.command.register({ name, description: 'Open the session panel: compaction and tips for this session' })
    }
    const identity = await $.session.identity().catch(() => undefined)
    await update($, route, () => identity?.kind ?? 'unknown')
    $.clock.every(30_000, async () => {
      await update($, tick, n => n + 1)
      await awayCheck($)
    })
    // No status line: the band above the prompt says when to act.
    $.ui.status(undefined)
    // Ottto's tips and the outbox: in the background, never blocking the session.
    void refreshFeed($)
    $.clock.every(REFRESH_MS, () => refreshFeed($))
    // Asks for the small widget form; a surface without one docks the panel.
    void $.ui.open({ id: PANE, title: PANE_TITLE, placement: 'widget' })
    return started
  })

  on('turn.step', async function* ($, e, next) {
    const at = await $.clock.now()
    const result = yield* next(e)
    if (result.usage !== null) {
      const u = result.usage
      await update($, totals, t => ({
        input: t.input + u.input_tokens,
        read: t.read + u.cache_read_input_tokens,
        write: t.write + u.cache_creation_input_tokens,
        output: t.output + u.output_tokens,
      }))
    }
    if (e.agentId === undefined && result.usage !== null) {
      const u = result.usage
      const ttl: LastRequest['ttl'] =
        (u.ephemeral_1h_input_tokens ?? 0) > 0 ? '1h' : (u.ephemeral_5m_input_tokens ?? 0) > 0 ? '5m' : null
      const tokens = u.input_tokens + u.cache_read_input_tokens + u.cache_creation_input_tokens
      const prevAt = (await read($, last))?.at ?? 0
      await update($, compactions, list => {
        const c = list.at(-1)
        // The first main request after a compaction is what a restart really costs.
        if (c === undefined || c.trigger === 'precompute' || c.skipped !== undefined) return list
        if (c.restartTokens !== undefined || c.at < prevAt) return list
        return [...list.slice(0, -1), { ...c, restartTokens: tokens }]
      })
      await update($, last, prev => ({ at, ttl: ttl ?? prev?.ttl ?? null, tokens, model: u.model }))
    }
    return result
  })

  // A subagent the panel started has finished: its row says so.
  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    if (e.agentId !== undefined) {
      const id = e.agentId
      await update($, rows, prev => {
        const hit = Object.entries(prev).find(([, r]) => r.agentId === id && r.st === 'sub')
        return hit === undefined ? prev : { ...prev, [hit[0]]: { ...hit[1], st: 'subDone' as const } }
      })
    }
    return result
  }).catch(($, e, next) => next(e))

  // Every compaction of the main conversation, the idle one (precompute) included.
  on('session.compact', async ($, e, next) => {
    const at = await $.clock.now()
    const result = await next(e)
    if (e.agentId === undefined) {
      const event: CompactEvent = { at, trigger: e.trigger, hadRequest: result.skip === undefined && result.usage !== undefined }
      if (result.skip !== undefined) event.skipped = result.skip
      else {
        if (result.tokensBefore !== undefined) event.tokensBefore = result.tokensBefore
        if (result.tokensAfter !== undefined) event.tokensAfter = result.tokensAfter
      }
      await update($, compactions, list => [...list, event].slice(-50))
      if (e.trigger !== 'precompute') await update($, compacting, () => false)
      if (e.trigger !== 'precompute') void refreshSoon($)
    }
    return result
  }).catch(($, e, next) => next(e)) // observe only: never block a compaction


  for (const command of ['ottto-session-advice']) {
    on('command.run', { command }, async $ => {
      await openPane($)
      const v = await view($)
      const lines = [
        `${GLYPH[v.c.icon].text} Compaction: ${compactionShort(v.c)}${v.c.meter ? ` · ${v.c.meter.text}` : ''}`,
        ...v.here.map(t => `${GLYPH[KIND[t.kind].icon].text} ${t.topic}: ${t.short}`),
        ...(v.others.length > 0 ? [`Across your sessions: ${v.others.length} · app.ottto.net/optimize`] : []),
      ]
      return { text: lines.join('\n') }
    }).catch(($, e, next) => next(e))
  }

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    await read($, tick)
    const ui = $.ui.resolve(e)
    const { Box, Button, Link, Text } = ui
    const SvgEl = e.surface === 'desktop' && 'Svg' in ui ? ui.Svg : undefined
    const rich = SvgEl !== undefined
    const svg = (source: string, alt: string, height: number, width?: number) =>
      SvgEl === undefined ? null : <SvgEl source={source} alt={alt} height={height} {...(width !== undefined ? { width } : {})} />
    const v = await view($)
    const pins = await read($, pinned)

    /** Solid between rows and under the header; dashed above opened lines. */
    const hairline = (key: string, dashed = false) =>
      rich ? <Box key={key}>{svg(hairlineSvg(dashed), '', 1)}</Box> : null

    const icon = (name: IconName, alt: string) =>
      rich ? (
        svg(iconSvg(name), alt, 14, 14)
      ) : (
        <Text color={GLYPH[name].color}>{GLYPH[name].text}</Text>
      )

    // The widget form: one glance line per item, no clicks needed.
    const m = v.c.meter
    const widgetCard = (
        <Box key="widget-card" flexDirection="column" gap="xs">
          <Box gap={1} alignItems="center">
            <Text color={HEX.primary} weight="semibold">
              oto
            </Text>
            {icon(v.c.icon, v.c.isAct ? 'Act' : 'OK')}
            <Text weight="semibold">Compaction</Text>
            <Text color={v.c.isAct ? HEX.primary : undefined} dimColor={!v.c.isAct} wrap="truncate-end">
              {compactionShort(v.c)}
            </Text>
          </Box>
          {m !== undefined && rich && (
            <Box gap={1} alignItems="center">
              <Box flexGrow={1}>{svg(meterSvg(m.value, m.max, meterFrom(m.value, m.max)), `Context: ${m.text}`, 4)}</Box>
              <Text dimColor size="footnote" tabular>
                {m.text}
              </Text>
            </Box>
          )}
          {v.here
            .filter(t => v.rowState[t.id] === undefined)
            .map(t => (
              <Box key={t.id} gap={1} alignItems="center">
                {icon(KIND[t.kind].icon, KIND[t.kind].label)}
                <Text weight="semibold">{t.topic}</Text>
                <Text dimColor wrap="truncate-end">
                  {t.short}
                </Text>
              </Box>
            ))}
          {v.others.length > 0 && (
            <Text dimColor size="footnote">
              {v.others.length} across your sessions
            </Text>
          )}
        </Box>
    )
    if (e.props.placement === 'widget') return widgetCard

    const covered = e.props.isPromptCovered

    const meterRow = (m: { value: number; max: number; text: string }, key: string) => (
      <Box key={key} gap={1} alignItems="center">
        <Box flexGrow={1}>
          {rich ? (
            svg(meterSvg(m.value, m.max, meterFrom(m.value, m.max)), `Context: ${m.text}`, 6)
          ) : (
            <Text dimColor>{'━'.repeat(Math.max(1, Math.round(Math.min(1, m.value / m.max) * 20)))}</Text>
          )}
        </Box>
        <Text dimColor size="footnote" tabular>
          {m.text}
        </Text>
      </Box>
    )

    const compactionRow = () => {
      const c = v.c
      const open = pins.includes('compaction')
      return (
        <Box key="compaction" flexDirection="column" gap="xs" paddingX={1} paddingY="xs">
          <Box gap={1} alignItems="flex-start">
            {icon(c.icon, c.isAct ? 'Act' : 'OK')}
            <Button key="compaction:head" plain onPress={() => togglePin($, 'compaction')}>
              <Text weight="semibold">Compaction</Text> <Text weight="medium">{c.state}</Text>
              <Text dimColor>{c.sub !== undefined ? ` · ${c.sub}` : ''}</Text>
            </Button>
            <Box flexGrow={1} />
            {c.isAct && c.offerCompact && !covered && (
              <Button
                key="compaction:do"
                label="Compact"
                variant="primary"
                hotkey="c"
                onPress={async () => {
                  if (await compactNow($)) await update($, compacting, () => true)
                }}
              />
            )}
          </Box>
          {c.meter !== undefined && meterRow(c.meter, 'compaction:meter')}
          <Box display={open ? 'flex' : 'none'} flexDirection="column" gap="xs" paddingLeft={2}>
            {hairline('compaction:rule', true)}
            {c.lines.map((line, i) => (
              <Text key={`cl${i}`} dimColor size="footnote">
                {line}
              </Text>
            ))}
            {c.facts.map(f => (
              <Text key={`cf-${f.k}`} size="footnote">
                <Text dimColor>{f.k} </Text>
                {f.v}
              </Text>
            ))}
            {c.offerCompact && !c.isAct && !covered && (
              <Box>
                <Button key="compaction:quiet" label="Compact now" variant="secondary" onPress={() => compactNow($)} />
              </Box>
            )}
            {awayToggle()}
          </Box>
        </Box>
      )
    }

    let away = await awayOn($)
    const awayToggle = () => (
      <Box flexDirection="column">
        <Button
          key="compaction:away"
          plain
          onPress={async () => {
            away = !away
            await setAway($, away)
            await update($, tick, n => n + 1)
          }}
        >
          <Text color={away ? HEX.good : undefined}>{away ? '☑' : '☐'}</Text>{' '}
          <Text size="footnote">Compact for me while I’m away</Text>
        </Button>
        <Text dimColor size="footnote">
          {AWAY_NOTE}
        </Text>
      </Box>
    )

    const xButton = (t: Tip) => {
      return (
        <Button
          key={`${t.id}:x`}
          label="×"
          plain
          dimColor
          onPress={async () => {
            await setDismissed($, t.id, true)
            await setRow($, t.id, { st: 'dismissed' })
          }}
        />
      )
    }

    const quiet: Record<RowState['st'], { icon: IconName; text: string; act: string }> = {
      done: { icon: 'check', text: '', act: 'Undo' },
      dismissed: { icon: 'check', text: 'Marked not useful. It comes back only if it gets clearly worse.', act: 'Undo' },
      // Open agent is gone: Desktop refuses to switch the chat ("no main view here").
      sub: { icon: 'busy', text: 'Agent running in the background. Its report comes into this chat.', act: '' },
      subDone: { icon: 'check', text: 'Agent finished. Its report is in this chat.', act: '' },
      session: { icon: 'check', text: 'In your prompt box: press Enter and Claude suggests the session.', act: '' },
      filled: { icon: 'check', text: 'In your prompt box, with what Ottto found and why. Press Enter to discuss it here.', act: '' },
      failed: { icon: 'warn', text: 'Couldn’t do that.', act: 'Retry' },
    }

    const quietRow = (t: Tip, r: RowState) => {
      const q = quiet[r.st]
      const text = r.text ?? (r.st === 'done' ? (t.done ?? 'Done.') : q.text)
      const press = async () => {
        if (r.st === 'done' && r.undo !== undefined) {
          try {
            await undoIt($, r.undo)
            localCache = null
            await setRow($, t.id, null)
          } catch (err) {
            $.ui.toast(`Couldn't undo: ${String(err).slice(0, 120)}`)
          }
        } else if (r.st === 'dismissed') {
          await setDismissed($, t.id, false)
          await setRow($, t.id, null)
        } else if ((r.st === 'sub' || r.st === 'subDone') && r.agentId !== undefined) {
          await openAgent($, r.agentId)
        } else if (r.st === 'failed') await setRow($, t.id, null)
      }
      return (
        <Box key={t.id} gap={1} alignItems="flex-start" paddingX={1} paddingY="xs">
          {icon(q.icon, r.st)}
          <Box flexShrink={1} minWidth={0}>
            <Text dimColor size="footnote">
              {text}
            </Text>
          </Box>
          <Box flexGrow={1} />
          {q.act.length > 0 && <Button key={`${t.id}:q`} label={q.act} plain onPress={press} />}
        </Box>
      )
    }

    const fail = async (t: Tip, err: unknown) =>
      setRow($, t.id, { st: 'failed', text: `Couldn’t do that: ${String(err).replace(/^Error: /, '').slice(0, 80)}` })

    /** A control with its hover hint: how it runs is said here, never in the row. */
    // Hover hints read badly in the pane: how a button works is
    // said in the opened row instead.
    const hinted = (_key: string, control: RenderChildren, _hint: string) => control

    const menuOf = await read($, menu)

    const tipRow = (t: Tip, group: 'here' | 'across') => {
      const r = v.rowState[t.id]
      if (r !== undefined) return quietRow(t, r)
      const open = pins.includes(t.id)
      // ONE button, the way Ottto recommends: the change itself, or an agent.
      const primary =
        t.type === 'do'
          ? hinted(
              `${t.id}:doh`,
              <Button
                key={`${t.id}:do`}
                label={t.action ?? 'Do it'}
                variant="secondary"
                onPress={async () => {
                  try {
                    const undo = await doIt($, t)
                    localCache = null
                    await setRow($, t.id, { st: 'done', undo, ...(t.done !== undefined ? { text: t.done } : {}) })
                  } catch (err) {
                    await fail(t, err)
                  }
                }}
              />,
              capital(t.actionNote ?? ''),
            )
          : t.type === 'fix'
            ? hinted(
                `${t.id}:agenth`,
                <Button
                  key={`${t.id}:agent`}
                  label="Run agent"
                  variant="secondary"
                  onPress={async () => {
                    const agentId = await runAgent($, t)
                    if (agentId !== null) await setRow($, t.id, { st: 'sub', agentId })
                  }}
                />,
                'Runs in the background of this session. Its report comes into this chat.',
              )
            : null
      // What Ottto says the recommended limit would have saved belongs to the
      // Auto-compact row: one meaning per row, and only while the tip stands.
      const saving = t.id === AUTO_TIP && v.saving !== null ? v.saving : null
      return (
        <Box key={t.id} flexDirection="column" gap="xs" paddingX={1} paddingY="xs">
          <Box gap={1} alignItems="flex-start">
            {icon(KIND[t.kind].icon, KIND[t.kind].label)}
            <Box flexGrow={1} flexShrink={1} minWidth={0}>
              {/* Wraps to a second line instead of cutting off. */}
              <Button key={`${t.id}:head`} plain onPress={() => togglePin($, t.id)}>
                <Text weight="medium">{t.headline}</Text>
              </Button>
            </Box>
            {!covered && primary}
            {/* Per tip, "oto" and an arrow in the brand orange opens it in Ottto. */}
            {t.link !== undefined && v.signedIn && (
              <Link key={`${t.id}:oto`} href={t.link}>
                <Text color={HEX.primary} weight="semibold" size="footnote">
                  oto↗
                </Text>
              </Link>
            )}
            {xButton(t)}
          </Box>
          {saving !== null && (
            <Box paddingLeft={2}>
              <Button key={`${t.id}:saving`} plain onPress={() => togglePin($, t.id)}>
                <Text size="footnote" weight="medium">
                  {saving.short}
                </Text>
              </Button>
            </Box>
          )}
          {/* The other ways live in the opened row, not a ⋮ menu (
              the menu opened as a loose box, often with one item). */}
          <Box display={open ? 'flex' : 'none'} flexDirection="column" gap="xs" paddingLeft={2}>
            {hairline(`${t.id}:rule`, true)}
            <Text size="footnote">
              <Text weight="semibold">{KIND[t.kind].label}.</Text> <Text dimColor>{t.why}</Text>
            </Text>
            {(saving?.lines ?? []).map((line, i) => (
              <Text key={`${t.id}:s${i}`} dimColor size="footnote">
                {line}
              </Text>
            ))}
            {t.paths.map(p => (
              <Text key={`${t.id}:p:${p}`} mono size="caption" wrap="truncate-middle">
                {p}
              </Text>
            ))}
            {t.type === 'do' && t.actionNote !== undefined && (
              <Text size="footnote">
                <Text weight="semibold">{t.action}:</Text> {t.actionNote}
              </Text>
            )}
            {t.type === 'fix' && (
              <Text size="footnote">
                <Text weight="semibold">Run agent:</Text> works on it in the background of this session. Its report comes into this chat.
              </Text>
            )}
            {!covered && (
              <Box key={`${t.id}:ways`} gap={1} flexWrap="wrap" alignItems="center">
                <Button
                  key={`${t.id}:discuss`}
                  label="Discuss in this session"
                  plain
                  onPress={async () => {
                    if (await discuss($, t)) await setRow($, t.id, { st: 'filled' })
                  }}
                />
                {t.type === 'fix' && (
                  <Button
                    key={`${t.id}:session`}
                    label="New session"
                    plain
                    onPress={async () => {
                      if (await suggestSession($, t)) await setRow($, t.id, { st: 'session' })
                    }}
                  />
                )}
              </Box>
            )}
            <Text dimColor size="footnote">
              '× Not useful: hides it in this panel.'
            </Text>
          </Box>
        </Box>
      )
    }

    const infoOpen = menuOf === 'info'
    const header = (
      <Box key="head" flexDirection="column" gap="xs">
        <Box gap={1} alignItems="center">
          <Text weight="bold" color={HEX.primary}>
            oto
          </Text>
          <Text weight="semibold" size="footnote" dimColor>
            This session
          </Text>
          <Box flexGrow={1} />
          {!v.signedIn && (
            <Button key="info" label="ⓘ" plain dimColor onPress={() => update($, menu, m => (m === 'info' ? '' : 'info'))} />
          )}
        </Box>
        {!v.signedIn && infoOpen && (
          <Text dimColor size="footnote">
            Sign in to Ottto for tips from all your sessions. Everything here works without it.
          </Text>
        )}
        {hairline('head:rule')}
      </Box>
    )

    const acrossOpen = await read($, across)
    return (
      <Box flexDirection="column" gap="sm">
        {header}
        <Box key="here" flexDirection="column" borderStyle="round" borderColor="promptBorder">
          {compactionRow()}
          {v.here.flatMap(t => [hairline(`${t.id}:sep`), tipRow(t, 'here')])}
        </Box>
        {v.signedIn && v.others.length > 0 && (
          <Box key="across" flexDirection="column" gap="xs">
            <Button key="across:toggle" plain onPress={() => update($, across, o => !o)}>
              <Text dimColor>{acrossOpen ? '⌄' : '›'}</Text>{' '}
              <Text dimColor weight="semibold" size="footnote">
                Across your sessions
              </Text>{' '}
              <Text dimColor size="footnote" mono>
                {String(v.others.length)}
              </Text>
            </Button>
            {acrossOpen && (
              <Box key="across:list" flexDirection="column" borderStyle="round" borderColor="promptBorder">
                {v.others.slice(0, ACROSS_SHOWN).flatMap((t, i) => [i > 0 ? hairline(`${t.id}:sep`) : null, tipRow(t, 'across')])}
              </Box>
            )}
            {acrossOpen && v.others.length > ACROSS_SHOWN && (
              <Link href={`${OTTTO}/optimize?tab=opportunities`} label={`${v.others.length - ACROSS_SHOWN} more in Ottto`} />
            )}
          </Box>
        )}
      </Box>
    )
  })

  // The band speaks only when acting pays now.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    await read($, tick)
    // Never while Claude is working: the band is for the pause before you type.
    if (e.props.hasSurvey || e.props.isWorking) return next(e)
    const v = await view($)
    const { Box, Button, Text } = $.ui.resolve(e)
    if (!v.c.isAct && v.c.state !== 'Compacting') return next(e)
    return (
      <Box key="band" gap={1} alignItems="center" borderStyle="round" borderColor={HEX.warn} paddingX={1}>
        <Text color={v.c.isAct ? 'warning' : 'subtle'}>{v.c.isAct ? '!' : '…'}</Text>
        <Text weight="semibold">Compaction</Text>
        <Text>{v.c.state}</Text>
        {v.c.sub !== undefined && <Text dimColor>{`· ${v.c.sub}`}</Text>}
        <Box flexGrow={1} />
        {v.c.isAct && (
          <Button
            key="compact"
            label="Compact"
            variant="primary"
            hotkey="c"
            onPress={async () => {
              if (await compactNow($)) await update($, compacting, () => true)
            }}
          />
        )}
      </Box>
    )
  })
}
