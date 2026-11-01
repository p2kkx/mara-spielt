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

export function makeRound(level: number, rng: () => number, roundNo: number): Round {
  switch (level) {
    case 1: return { kind: 'tower', colors: shuffle([...COLOR_NAMES, 'red' as ColorName], rng).slice(0, 3 + Math.min(2, Math.floor(roundNo / 2))) }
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
