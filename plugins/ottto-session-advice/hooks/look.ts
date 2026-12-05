// Ottto's tokens and icons for Claude Code's elements. A mod cannot tell the
// desktop's light mode from its dark one, so text and borders use Claude Code's
// own theme keys and only accents are hex: mid tones that read on both.

export const HEX = {
  primary: '#ec7a1f', // between primary light #ee6f00 and dark #eb883b
  good: '#2f9e70', // ottto-good, light #1f8a5b / dark #4ec196
  warn: '#c98a2a', // ottto-warn
  danger: '#d0573a', // ottto-danger
  info: '#8d8275', // muted-foreground
  money: '#d3825b', // coral-deep, between light #a8552e and dark #ffb088
  meterMid: '#fab36d', // the subscription bars' 50 to 79%
  track: 'rgba(141,130,117,0.22)',
} as const

/** Meter fill: the subscription limit bars' rule, red at or past the limit. */
export const meterColor = (value: number, max: number): string => {
  const pct = (value / max) * 100
  if (pct >= 100) return HEX.danger
  if (pct >= 80) return HEX.primary
  if (pct >= 50) return HEX.meterMid
  return HEX.good
}

/** Lucide paths, as the Optimize cards draw them. */
const PATHS = {
  good: 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0 M9 12l2 2 4-4',
  warn: 'M21.73 18l-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3 M12 9v4 M12 17h.01',
  info: 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0 M12 16v-4 M12 8h.01',
  busy: 'M21 12a9 9 0 1 1-6.219-8.56',
  loss: 'M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49 M14.084 14.158a3 3 0 0 1-4.242-4.242 M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143 M2 2l20 20',
  money: 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0 M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8 M12 18V6',
  check: 'M20 6L9 17l-5-5',
  x: 'M18 6L6 18 M6 6l12 12',
} as const

export type IconName = keyof typeof PATHS

export const ICON_COLOR: Record<IconName, string> = {
  good: HEX.good,
  warn: HEX.warn,
  info: HEX.info,
  busy: HEX.info,
  loss: HEX.danger,
  money: HEX.money,
  check: HEX.good,
  x: HEX.info,
}

/** The terminal's stand-in for each icon, with a theme key. */
export const GLYPH: Record<IconName, { text: string; color: string }> = {
  good: { text: '✓', color: 'success' },
  warn: { text: '!', color: 'warning' },
  info: { text: 'i', color: 'suggestion' },
  busy: { text: '…', color: 'subtle' },
  loss: { text: '×', color: 'error' },
  money: { text: '$', color: 'warning' },
  check: { text: '✓', color: 'success' },
  x: { text: '×', color: 'subtle' },
}

// Motion: the product's tokens (140/220/340 ms, one ease-out), and nothing
// under the system's reduce-motion setting.
const EASE = 'cubic-bezier(0.22,1,0.36,1)'
const STILL = '@media (prefers-reduced-motion: reduce){*{animation:none!important}}'

/** A 14 px stroke icon; "busy" spins. */
export const iconSvg = (name: IconName, color = ICON_COLOR[name]): string => {
  const spin =
    name === 'busy'
      ? `<style>@keyframes s{to{transform:rotate(360deg)}}path{transform-origin:12px 12px;animation:s 0.9s linear infinite}${STILL}</style>`
      : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${spin}<path d="${PATHS[name]}"/></svg>`
}

/**
 * The context meter: track plus fill, rounded. `from` (0..1) is where the fill
 * starts its 220 ms grow; equal to the value, it is drawn still.
 */
export const meterSvg = (value: number, max: number, from: number | null): string => {
  const to = Math.max(0, Math.min(1, value / max))
  const w = Math.max(to * 100, to > 0 ? 1.5 : 0)
  const grow =
    from !== null && Math.abs(from - to) > 0.001
      ? `<style>@keyframes g{from{transform:scaleX(${(from / Math.max(to, 0.001)).toFixed(3)})}to{transform:scaleX(1)}}.f{transform-origin:0 0;animation:g 220ms ${EASE} both}${STILL}</style>`
      : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="6" viewBox="0 0 100 6" preserveAspectRatio="none">${grow}<rect width="100" height="6" rx="3" fill="${HEX.track}"/><rect class="f" width="${w.toFixed(2)}" height="6" rx="3" fill="${meterColor(value, max)}"/></svg>`
}

/** Hairlines: solid between rows, dashed above an opened row's lines. */
export const hairlineSvg = (dashed: boolean): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="1" viewBox="0 0 100 1" preserveAspectRatio="none"><line x1="0" y1="0.5" x2="100" y2="0.5" stroke="${HEX.track}" stroke-width="1" vector-effect="non-scaling-stroke"${dashed ? ' stroke-dasharray="3 3"' : ''}/></svg>`

/** A 2 px line that drains over `leftMs` as the cache runs out. */
export const drainSvg = (leftMs: number, totalMs: number): string => {
  const start = Math.max(0, Math.min(1, leftMs / totalMs))
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="2" viewBox="0 0 100 2" preserveAspectRatio="none"><style>@keyframes d{from{transform:scaleX(1)}to{transform:scaleX(0)}}.d{transform-origin:0 0;animation:d ${Math.max(1, Math.round(leftMs / 1000))}s linear both}${STILL}</style><rect class="d" width="${(start * 100).toFixed(2)}" height="2" rx="1" fill="${HEX.warn}"/></svg>`
}

/** Token mix bar: input, cache read, cache write, output. */
export const MIX_COLORS = ['#5b8def', '#2f9e70', '#c98a2a', '#ec7a1f'] as const

export const mixSvg = (parts: readonly number[]): string => {
  const sum = parts.reduce((a, b) => a + b, 0)
  if (sum <= 0) return ''
  let x = 0
  const rects = parts
    .map((p, i) => {
      const w = (p / sum) * 100
      const r = `<rect x="${x.toFixed(2)}" width="${w.toFixed(2)}" height="6" fill="${MIX_COLORS[i]}"/>`
      x += w
      return r
    })
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="6" viewBox="0 0 100 6" preserveAspectRatio="none"><clipPath id="c"><rect width="100" height="6" rx="3"/></clipPath><g clip-path="url(#c)">${rects}</g></svg>`
}
