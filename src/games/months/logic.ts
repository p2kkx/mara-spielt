import { praiseKey } from '../shared/praise'
import { MONTHS as MONTH_NAMES } from '../calendar/logic'

export { MONTH_NAMES }
export type Season = 'winter' | 'spring' | 'summer' | 'autumn'
export const SEASONS: Season[] = ['winter', 'spring', 'summer', 'autumn']
export const SEASON_ICON: Record<Season, string> = { winter: '2744', spring: '1F338', summer: '2600', autumn: '1F342' }
export const SEASON_COLOR: Record<Season, string> = { winter: '#cfe8ff', spring: '#ffd9ec', summer: '#fff2a8', autumn: '#ffd7a8' }

/** Meteorological seasons: December to February is winter, and so on. */
export const seasonOf = (m: number): Season => SEASONS[Math.floor(((m + 1) % 12) / 3)]

export const WHEEL = { cx: 800, cy: 570, r: 320, w: 136, h: 100 }
/** Centre of month `m` on the year wheel: January on top, clockwise. */
export function wheelPos(m: number): { x: number; y: number } {
  const a = (-90 + m * 30) * (Math.PI / 180)
  return { x: WHEEL.cx + WHEEL.r * Math.cos(a), y: WHEEL.cy + WHEEL.r * Math.sin(a) }
}

export type Round =
  | { kind: 'find'; id: string; target: number }
  | { kind: 'near'; id: string; dir: 'after' | 'before'; month: number; answer: number }
  | { kind: 'order'; id: string; empty: number[] }
  | { kind: 'season'; id: string; months: number[] }

function shuffle<T>(xs: T[], rng: () => number): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
const all = Array.from({ length: 12 }, (_, i) => i)

/** Levels 2 to 5 have rounds (level 1 is free play). Never equal to `previous`. */
export function makeRound(level: number, rng: () => number, previous: string | undefined, roundNo: number): Round {
  for (let tries = 0; ; tries++) {
    const r = build(level, rng, roundNo)
    if (r.id !== previous || tries > 100) return r
  }
}
function build(level: number, rng: () => number, roundNo: number): Round {
  const m = Math.floor(rng() * 12)
  switch (level) {
    case 2: return { kind: 'find', id: `find.${m}`, target: m }
    case 3: {
      const dir = rng() < 0.5 ? 'after' : 'before'
      return { kind: 'near', id: `near.${dir}.${m}`, dir, month: m, answer: dir === 'after' ? (m + 1) % 12 : (m + 11) % 12 }
    }
    case 4: {
      const empty = shuffle(all, rng).slice(0, roundNo < 3 ? 3 : 6).sort((a, b) => a - b)
      return { kind: 'order', id: `order.${empty.join('.')}`, empty }
    }
    default: {
      let months: number[]
      do months = shuffle(all, rng).slice(0, 6)
      while (new Set(months.map(seasonOf)).size < 2)
      return { kind: 'season', id: `season.${months.join('.')}`, months }
    }
  }
}

export function askSpeech(r: Round): string[] {
  switch (r.kind) {
    case 'find': return [`months.find.${r.target}`]
    case 'near': return [`months.${r.dir}.${r.month}`]
    case 'order': return ['months.ask.4']
    case 'season': return ['months.ask.5']
  }
}
export function hintSpeech(r: Round, month?: number): string[] {
  switch (r.kind) {
    case 'find': return ['hint.not_quite', `months.find.${r.target}`, 'hint.glow']
    case 'near': {
      const wraps = r.dir === 'after' ? r.month === 11 : r.month === 0
      return ['hint.not_quite', wraps ? `months.wrap.${r.dir}` : `months.${r.dir}.${r.month}`, 'hint.glow']
    }
    case 'order': return ['hint.not_quite', 'months.hint.order', 'hint.glow']
    case 'season': return ['hint.not_quite', `months.info.${month ?? r.months[0]}`, 'hint.glow']
  }
}
export const winSpeech = (rng: () => number): string[] => [praiseKey(rng)]
