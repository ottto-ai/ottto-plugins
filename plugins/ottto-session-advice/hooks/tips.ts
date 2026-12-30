// What the panel lists under "This session" and "Across your sessions": each a
// small version of an Optimize card (kind, headline, why, path, action).
import type { EngineInterface } from 'claude-code'

import type { FeedItem } from '../types'
import { k } from './advice'
import type { IconName } from './look'

export type Kind = 'loss' | 'money' | 'know'

export const KIND: Record<Kind, { label: string; icon: IconName }> = {
  loss: { label: 'Agent misses this', icon: 'loss' },
  money: { label: 'Costs money', icon: 'money' },
  know: { label: 'Worth knowing', icon: 'info' },
}

export type Tip = {
  id: string
  kind: Kind
  /** One line, the row at rest. */
  headline: string
  /** The widget's topic and 2 to 4 words: "Memory", "125% of what loads". */
  topic: string
  short: string
  /** Plain words, two sentences at most; hover only. */
  why: string
  /** Real paths, first on hover. */
  paths: string[]
  /**
   * do: one known change the panel makes and can undo, on the button.
   * fix: needs judgement or edits files; the button opens Run agent / New session.
   * none: nothing to press (Ottto's tips from other sessions).
   */
  type: 'do' | 'fix' | 'none'
  /** The button's label: "Set to 300K", "Copy here", "Fix". */
  action?: string
  /** What the do-it button changes, on hover after the label. */
  actionNote?: string
  /** The quiet line once done. */
  done?: string
  /** The request a fix hands to an agent, a new session or the prompt box. */
  prompt?: string
  /** For a do-it: what it changes, as data the action reads. */
  data?: Record<string, string | number>
  /** Hidden in Ottto too when dismissed. */
  inOttto: boolean
  link?: string
}

const tilde = (path: string, home: string | undefined): string =>
  home !== undefined && path.startsWith(`${home}/`) ? `~${path.slice(home.length)}` : path

const MEMORY_LINES = 200

/** MEMORY.md over the part Claude Code loads (its first 200 lines). */
async function memoryTip($: EngineInterface, home: string | undefined): Promise<Tip | null> {
  const u = await $.session.usage({ breakdown: 'summary' })
  const file = u.context.breakdown?.memoryFiles.find(f => /\/memory\/MEMORY\.md$/.test(f.path))
  if (file === undefined) return null
  const text = await $.fs.read(file.path).catch(() => null)
  if (text === null) return null
  const lines = text.replace(/\n$/, '').split('\n').length
  if (lines <= MEMORY_LINES) return null
  const pct = Math.round((lines / MEMORY_LINES) * 100)
  const shown = tilde(file.path, home)
  return {
    id: 'local:memory',
    kind: 'loss',
    headline: `MEMORY.md is ${pct}% of what loads`,
    topic: 'Memory',
    short: `${pct}% of what loads`,
    why: `Claude Code loads only its first ${MEMORY_LINES} lines; ${lines - MEMORY_LINES} more are never read.`,
    paths: [shown],
    type: 'fix',
    action: 'Fix',
    prompt: `My auto-memory index ${shown} has ${lines} lines, but Claude Code loads only the first ${MEMORY_LINES}. Trim it under ${MEMORY_LINES} lines: keep one short line per memory, move detail into the linked memory files, merge duplicates. Show me the diff before saving.`,
    inOttto: false,
  }
}

/** A worktree without the CLAUDE.local.md its main checkout has. */
async function localMdTip($: EngineInterface, home: string | undefined): Promise<Tip | null> {
  const root = await $.session.root()
  const r = await $.process.run(['git', '-C', root, 'rev-parse', '--path-format=absolute', '--git-common-dir', '--show-toplevel'])
  if (r.exitCode !== 0) return null
  const [common, top] = r.stdout.trim().split('\n')
  if (common === undefined || top === undefined || !common.endsWith('/.git')) return null
  const main = common.slice(0, -'/.git'.length)
  if (main === top) return null // the main checkout itself
  const from = `${main}/CLAUDE.local.md`
  const to = `${top}/CLAUDE.local.md`
  if (!(await $.fs.exists(from)) || (await $.fs.exists(to))) return null
  return {
    id: 'local:claude-local-md',
    kind: 'loss',
    headline: 'No CLAUDE.local.md here',
    topic: 'Worktree',
    short: 'No CLAUDE.local.md',
    why: 'The main checkout has one, so this session runs without your local notes. Git does not copy it into worktrees.',
    paths: [tilde(from, home)],
    type: 'do',
    action: 'Copy here',
    actionNote: 'copies that file into this worktree. Undo deletes the copy.',
    done: 'CLAUDE.local.md copied here. It loads in your next session.',
    data: { from, to },
    inOttto: false,
  }
}

/** Auto-compact later than the threshold that suits this user. */
export const autoCompactTip = (autoAt: number | null, threshold: number, fromOttto: boolean): Tip | null => {
  if (autoAt === null || autoAt < threshold * 1.2) return null
  return {
    id: 'local:auto-compact',
    kind: 'money',
    // Short enough to sit beside "Set to 300K" in a narrow pane.
    headline: `Auto-compact waits until ${k(autoAt)}`,
    topic: 'Auto-compact',
    short: `${k(autoAt)}, ${k(threshold)} fits you`,
    why: fromOttto
      ? `${k(threshold)} comes from your own sessions in Ottto. This session waits until ${k(autoAt)} before it compacts by itself.`
      : `This session waits until ${k(autoAt)} before it compacts by itself. ${k(threshold)} is the general threshold for your plan.`,
    paths: [],
    type: 'do',
    action: `Set to ${k(threshold)}`,
    actionNote: `sets the auto-compact limit to ${k(threshold)} in your Claude Code settings (was ${k(autoAt)}). Undo puts ${k(autoAt)} back.`,
    done: `Auto-compact limit set to ${k(threshold)}.`,
    data: { tokens: threshold },
    inOttto: false,
  }
}

/** The local checks: only what is true for this session on this Mac. */
export async function localTips($: EngineInterface): Promise<Tip[]> {
  const home = await $.env.get('HOME')
  const out: Tip[] = []
  const memory = await memoryTip($, home).catch(() => null)
  if (memory !== null) out.push(memory)
  const localMd = await localMdTip($, home).catch(() => null)
  if (localMd !== null) out.push(localMd)
  return out
}

const TOPIC: Record<string, string> = {
  tool_output: 'Tool output',
  files_reread: 'File re-reads',
  heavy_session: 'Heavy sessions',
  mcp_footprint: 'MCP context',
  cache_expiry: 'Prompt cache',
  model_switch: 'Model choice',
  fast_mode: 'Fast mode',
  helper_agents: 'Agents',
  unused_skills: 'Skills',
  instructions_size: 'Instructions',
  instructions_unloaded: 'Instructions',
  memory_size: 'Memory',
}

const LOSS_KINDS = new Set(['instructions_unloaded', 'memory_size', 'instructions_size'])
const KNOW_KINDS = new Set(['heavy_session', 'helper_agents'])

/** One of Ottto's open tips from your other sessions. */
export const feedTip = (f: FeedItem): Tip => ({
  id: `ottto:${f.id}`,
  kind: LOSS_KINDS.has(f.kind) ? 'loss' : KNOW_KINDS.has(f.kind) ? 'know' : 'money',
  headline: f.title,
  topic: TOPIC[f.kind] ?? 'Tip',
  short: f.title,
  why: f.hover.length > 0 ? f.hover : 'Seen in your sessions, not only this one.',
  paths: [],
  // The card's own prompt: Run agent, New session and Discuss all use it.
  ...(f.prompt.length > 0 ? { type: 'fix' as const, prompt: f.prompt } : { type: 'none' as const }),
  inOttto: true,
  ...(f.link.length > 0 ? { link: f.link } : {}),
})
