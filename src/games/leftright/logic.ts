import { praiseKey } from '../shared/praise'
export type Side = 'left' | 'right'
/** The one level: no help, and the tasks alternate between "click" and "press the arrow key" (clicking works for both). */
export const LEVELS = [{ id: 1 }]

/** Every second prompt asks for the arrow key; the first of a round asks for a click. */
export const viaKeys = (promptNo: number): boolean => promptNo % 2 === 1

/** Prompts in a round; a star is given at the end. */
export const ROUND = 5

/** A random side, never the same one three times in a row. */
export function nextSide(rng: () => number, history: Side[]): Side {
  const [a, b] = history.slice(-2)
  if (a !== undefined && a === b) return a === 'left' ? 'right' : 'left'
  return rng() < 0.5 ? 'left' : 'right'
}

export const askSpeech = (keys: boolean, side: Side): string[] => [`leftright.${keys ? 'key' : 'ask'}.${side}`]
export const hintSpeech = (side: Side): string[] => ['hint.not_quite', `leftright.hint.${side}`]
export const winSpeech = (rng: () => number): string[] => [praiseKey(rng)]
