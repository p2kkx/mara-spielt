import { praiseKey } from '../shared/praise'
export type Side = 'left' | 'right'
/** `help`: the right side pulses. `keys`: the task asks for the arrow keys (clicking works too). */
export interface LevelSpec { help: boolean; keys: boolean }

/** 1: with a pulsing help. 2: no help. 3: the arrow keys. */
export const LEVELS: LevelSpec[] = [
  { help: true, keys: false },
  { help: false, keys: false },
  { help: false, keys: true },
]

/** Prompts in a round; a star is given at the end. */
export const ROUND = 5

/** A random side, never the same one three times in a row. */
export function nextSide(rng: () => number, history: Side[]): Side {
  const [a, b] = history.slice(-2)
  if (a !== undefined && a === b) return a === 'left' ? 'right' : 'left'
  return rng() < 0.5 ? 'left' : 'right'
}

export const askSpeech = (level: number, side: Side): string[] => [`leftright.${LEVELS[level - 1].keys ? 'key' : 'ask'}.${side}`]
export const hintSpeech = (side: Side): string[] => ['hint.not_quite', `leftright.hint.${side}`]
export const winSpeech = (rng: () => number): string[] => [praiseKey(rng)]
