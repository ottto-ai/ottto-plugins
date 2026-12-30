// What the panel's buttons do. Every change it makes it can undo, and each one
// goes to an outbox for Ottto, so Ottto knows which changes the panel made.
import type { EngineInterface } from 'claude-code'

import { KIND } from './tips'
import type { Tip } from './tips'

// ---------- Outbox: the panel's actions, for Ottto ----------

// ---------- Dismissals, kept across sessions ----------

const DISMISSED = 'dismissed'

export async function dismissedIds($: EngineInterface): Promise<Set<string>> {
  return new Set(Object.keys(((await $.store.get(DISMISSED)) as Record<string, number> | undefined) ?? {}))
}

export async function setDismissed($: EngineInterface, id: string, on: boolean) {
  const map = { ...(((await $.store.get(DISMISSED)) as Record<string, number> | undefined) ?? {}) }
  if (on) map[id] = await $.clock.now()
  else delete map[id]
  await $.store.set(DISMISSED, map)
}

// ---------- Compaction ----------

/** Runs /compact as if typed: queued until the session is idle, never refused mid-turn. */
export async function compactNow($: EngineInterface): Promise<boolean> {
  try {
    await $.command.run({ command: 'compact' })
    return true
  } catch (err) {
    $.ui.toast(`Couldn't start /compact: ${String(err).slice(0, 120)}`)
    return false
  }
}

// ---------- Auto-compact limit in the Claude Code settings ----------

async function settingsPath($: EngineInterface): Promise<string | null> {
  const dir = (await $.env.get('CLAUDE_CONFIG_DIR')) ?? (await $.env.get('HOME'))?.concat('/.claude')
  return dir === undefined ? null : `${dir}/settings.json`
}

/**
 * Writes CLAUDE_CODE_AUTO_COMPACT_WINDOW into the env block of the user's
 * settings; null value removes it. Returns the value it replaced (null: none),
 * or throws without writing.
 */
export async function writeAutoCompact($: EngineInterface, value: string | null): Promise<string | null> {
  const path = await settingsPath($)
  if (path === null) throw new Error('no settings folder')
  const text = (await $.fs.exists(path)) ? await $.fs.read(path) : '{}'
  const json = JSON.parse(text.trim().length > 0 ? text : '{}') as Record<string, unknown>
  if (typeof json !== 'object' || json === null || Array.isArray(json)) throw new Error('settings.json is not an object')
  const env = { ...((json.env as Record<string, string> | undefined) ?? {}) }
  const old = env.CLAUDE_CODE_AUTO_COMPACT_WINDOW ?? null
  if (value === null) delete env.CLAUDE_CODE_AUTO_COMPACT_WINDOW
  else env.CLAUDE_CODE_AUTO_COMPACT_WINDOW = value
  json.env = env
  await $.fs.write(path, `${JSON.stringify(json, null, 2)}\n`)
  // This session too, where the engine re-reads it.
  await $.env.set('CLAUDE_CODE_AUTO_COMPACT_WINDOW', value ?? undefined).catch(() => undefined)
  return old
}

// ---------- Do-it changes, with undo ----------

/** Runs a tip's one-click change; returns what Undo needs, as JSON. */
export async function doIt($: EngineInterface, tip: Tip): Promise<string> {
  if (tip.id === 'local:auto-compact') {
    const old = await writeAutoCompact($, String(tip.data?.tokens ?? ''))
    return JSON.stringify({ kind: 'auto-compact', old })
  }
  if (tip.id === 'local:claude-local-md') {
    const from = String(tip.data?.from ?? '')
    const to = String(tip.data?.to ?? '')
    if (await $.fs.exists(to)) throw new Error('already there')
    const text = await $.fs.read(from)
    await $.fs.write(to, text)
    return JSON.stringify({ kind: 'copy', to, text })
  }
  throw new Error(`no one-click change for ${tip.id}`)
}

export async function undoIt($: EngineInterface, undo: string) {
  const u = JSON.parse(undo) as { kind: string; old?: string | null; to?: string; text?: string }
  if (u.kind === 'auto-compact') await writeAutoCompact($, u.old ?? null)
  else if (u.kind === 'copy' && u.to !== undefined) {
    // Only the copy as written: never a file someone has edited since.
    const now = await $.fs.read(u.to).catch(() => null)
    if (now !== u.text) throw new Error('the copy has changed since; left as it is')
    const r = await $.process.run(['rm', '--', u.to])
    if (r.exitCode !== 0) throw new Error(r.stderr.slice(0, 120))
  }
}

// ---------- Fixes: an agent, a new session, or the prompt box ----------

export async function runAgent($: EngineInterface, tip: Tip): Promise<string | null> {
  const r = await $.agent.spawn({
    prompt: `${tip.prompt ?? tip.headline}\n\nWhen you finish, report in two or three sentences what you changed and where.`,
    description: tip.headline.slice(0, 60),
  })
  if ('deny' in r && r.deny !== undefined) {
    $.ui.toast(`Couldn't start the agent: ${String(r.deny).slice(0, 120)}`)
    return null
  }
  return 'agentId' in r ? (r.agentId ?? null) : null
}

/** Switches the chat to the agent, so the user can talk to it. */
export async function openAgent($: EngineInterface, agentId: string) {
  const r = await $.ui.view({ agentId })
  await $.store.set('agentView', { at: new Date(await $.clock.now()).toISOString(), agentId, result: r })
  if ('deny' in r && r.deny !== undefined) $.ui.toast(`Couldn't open the agent: ${String(r.deny).slice(0, 120)}`)
}

/** A new session can only be proposed by Claude: the request goes in the prompt box. */
export async function suggestSession($: EngineInterface, tip: Tip): Promise<boolean> {
  const text = `Suggest a separate new session for this, with a short brief, and don't start the work here:\n${tip.prompt ?? tip.headline}`
  const r = await $.prompt.fill({ text, mode: 'replace' })
  if (!r.isFilled) $.ui.toast("Couldn't fill the prompt box here.")
  return r.isFilled
}

/**
 * "Discuss in this session": everything the agent needs to talk it through,
 * and nothing changes yet.
 */
export async function discuss($: EngineInterface, tip: Tip): Promise<boolean> {
  const lines = [
    'Ottto found this in my Claude Code session. Don’t change anything yet: tell me what it means here and what you would do, then wait for me.',
    `Finding: ${tip.headline}`,
    `Kind: ${KIND[tip.kind].label}`,
    `Why: ${tip.why}`,
    ...(tip.paths.length > 0 ? [`Paths: ${tip.paths.join(', ')}`] : []),
    ...(tip.type === 'do' && tip.action !== undefined && tip.actionNote !== undefined
      ? [`Ottto's one-click change, "${tip.action}": ${tip.actionNote}`]
      : []),
    ...(tip.type === 'fix' && tip.prompt !== undefined ? [`Ottto's suggested fix: ${tip.prompt}`] : []),
    ...(tip.link !== undefined ? [`In Ottto: ${tip.link}`] : []),
  ]
  const r = await $.prompt.fill({ text: lines.join('\n'), mode: 'replace' })
  if (!r.isFilled) $.ui.toast("Couldn't fill the prompt box here.")
  return r.isFilled
}

export async function addToPrompt($: EngineInterface, tip: Tip): Promise<boolean> {
  const r = await $.prompt.fill({ text: tip.prompt ?? tip.headline, mode: 'replace' })
  if (!r.isFilled) $.ui.toast("Couldn't fill the prompt box here.")
  return r.isFilled
}

// ---------- Compact for me while I'm away (off by default) ----------

const AWAY_KEY = 'compactWhileAway'

export async function awayOn($: EngineInterface): Promise<boolean> {
  return ((await $.store.get(AWAY_KEY)) as boolean | undefined) ?? false
}

export async function setAway($: EngineInterface, on: boolean) {
  await $.store.set(AWAY_KEY, on)
}

/**
 * The rules: compact while the cache is still warm and the session is
 * big, so you come back to a small one.
 * - 1 hour cache, 55 min idle, at or over your limit;
 * - 30 min idle and over 400K.
 */
export const AWAY_RULES = [
  { id: 'warm-55', idleMs: 55 * 60_000, minTokens: (limit: number) => limit, needs1h: true },
  { id: 'big-30', idleMs: 30 * 60_000, minTokens: () => 400_000, needs1h: false },
] as const

export const awayRule = (idleMs: number, tokens: number, limit: number, ttl: '5m' | '1h' | null): string | null => {
  for (const r of AWAY_RULES) {
    if (r.needs1h && ttl !== '1h') continue
    if (r.needs1h && idleMs >= 60 * 60_000) continue // cold already: compacting then re-reads it all
    if (idleMs >= r.idleMs && tokens >= r.minTokens(limit)) return r.id
  }
  return null
}

export const AWAY_NOTE = 'Compacts after 55 min away if the session is past your limit (its cache lasts 1 hour), or after 30 min away if it is over 400K.'
