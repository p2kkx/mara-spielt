import { praiseKey } from '../shared/praise'

export const COLOR_NAMES = ['red', 'blue', 'yellow', 'green'] as const
export type ColorName = (typeof COLOR_NAMES)[number]
/** Pictures that look clear at several sizes. */
export const LINE_PICS = ['1F418', '1F34E', '1F697', '1F431', '1F3E0', '1F333']

export type Round =
  | { kind: 'tower'; colors: ColorName[] }
  | { kind: 'rings'; sizes: number[] }
  | { kind: 'line'; pic: string; sizes: number[] }
  | { kind: 'pattern'; pattern: string; colors: Record<string, ColorName>; shown: ColorName[]; next: ColorName[]; choices: ColorName[] }

const pick = <T>(xs: T[], rng: () => number): T => xs[Math.floor(rng() * xs.length)]
function shuffle<T>(xs: T[], rng: () => number): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
/** Shuffles until the order differs from `sorted` (when there is more than one element). */
function scramble(xs: number[], sorted: number[], rng: () => number): number[] {
  let a = shuffle(xs, rng)
  for (let i = 0; i < 20 && a.every((v, k) => v === sorted[k]); i++) a = shuffle(xs, rng)
  if (a.every((v, k) => v === sorted[k])) a = [...a].reverse()
  return a
}

const RING_SIZES: Record<number, number[]> = { 3: [140, 200, 260], 5: [110, 160, 210, 260, 310] }
const LINE_SIZES: Record<number, number[]> = { 3: [90, 140, 200], 4: [80, 120, 160, 200], 5: [80, 115, 150, 175, 200] }

/** Blocks per tower: 5 at first, one more every second round, at most 8. */
export const TOWER_MIN = 5
export const TOWER_MAX = 8
/** Random colours, never the same colour twice in a row. */
function towerColors(n: number, rng: () => number): ColorName[] {
  const out: ColorName[] = []
  while (out.length < n) {
    const choices = COLOR_NAMES.filter((c) => c !== out.at(-1))
    out.push(choices[Math.floor(rng() * choices.length)])
  }
  return out
}

/**
 * Where a tower of equal blocks (centres `xs`, bottom first, width `w`) tips over: the index of the
 * lowest block whose load (the shared centre of mass of all blocks above it) lies beyond its edges,
 * or -1 when even the base cannot carry the whole tower. null = the tower stands.
 * Also says to which side it falls.
 */
export function topple(xs: number[], w: number, base: { x0: number; x1: number }): { at: number; side: -1 | 1 } | null {
  for (let k = -1; k < xs.length - 1; k++) {
    const above = xs.slice(k + 1)
    const com = above.reduce((a, b) => a + b, 0) / above.length
    const lo = k < 0 ? base.x0 : xs[k] - w / 2
    const hi = k < 0 ? base.x1 : xs[k] + w / 2
    if (com < lo) return { at: k, side: -1 }
    if (com > hi) return { at: k, side: 1 }
  }
  return null
}

export function makeRound(level: number, rng: () => number, roundNo: number): Round {
  switch (level) {
    case 1: return { kind: 'tower', colors: towerColors(TOWER_MIN + Math.min(TOWER_MAX - TOWER_MIN, Math.floor(roundNo / 2)), rng) }
    case 2: {
      const n = roundNo < 3 ? 3 : 5
      const desc = [...RING_SIZES[n]].reverse()
      return { kind: 'rings', sizes: scramble(RING_SIZES[n], desc, rng) }
    }
    case 3: {
      const n = roundNo < 2 ? 3 : roundNo < 5 ? 4 : 5
      return { kind: 'line', pic: pick(LINE_PICS, rng), sizes: scramble(LINE_SIZES[n], LINE_SIZES[n], rng) }
    }
    default: {
      const pattern = roundNo < 3 ? 'AB' : pick(['AAB', 'ABC'], rng)
      const letters = [...new Set(pattern)]
      const picked = shuffle([...COLOR_NAMES], rng)
      const colors: Record<string, ColorName> = Object.fromEntries(letters.map((l, i) => [l, picked[i]]))
      const shownLen = pattern === 'AB' ? 6 : 7
      const shown = Array.from({ length: shownLen }, (_, i) => patternAt(pattern, colors, i))
      const next = [shownLen, shownLen + 1].map((i) => patternAt(pattern, colors, i))
      return { kind: 'pattern', pattern, colors, shown, next, choices: shuffle([...COLOR_NAMES], rng) }
    }
  }
}

export const patternAt = (pattern: string, colors: Record<string, ColorName>, i: number): ColorName => colors[pattern[i % pattern.length]]

/** The ring that must go next: the largest one not yet on the peg (null when all are stacked). */
export function nextRing(sizes: number[], stacked: number[]): number | null {
  const rest = sizes.filter((s) => !stacked.includes(s))
  return rest.length ? Math.max(...rest) : null
}

export const askKey = (level: number): string => `stacking.ask.${level}`
/** After a mistake: a one-sentence hint, then "Schau, es leuchtet!". The tower level has no mistakes. */
export const hintSpeech = (level: number): string[] => ['hint.not_quite', level === 2 ? 'stacking.hint.ring' : level === 3 ? 'stacking.hint.line' : 'stacking.hint.pattern', 'hint.glow']
export const winSpeech = (rng: () => number): string[] => [praiseKey(rng)]
