import { LETTERS, type Example } from '../../content/letters'

export type KeyResult = 'correct' | 'wrong' | 'ignored'
type KeyEventLike = { key: string; repeat: boolean }

/** Uppercase letter for A–Z/Ä/Ö/Ü, else null (auto-repeat, modifiers, dead keys, digits, ß…). */
export function normalizeKey(e: KeyEventLike): string | null {
  if (e.repeat || e.key.length !== 1) return null
  const up = e.key.toUpperCase()
  return LETTERS.includes(up) ? up : null
}

export function evaluateKey(target: string, e: KeyEventLike): KeyResult {
  const pressed = normalizeKey(e)
  if (pressed === null) return 'ignored'
  return pressed === target ? 'correct' : 'wrong'
}

/** Random letter from the pool, never the same as `previous`. */
export function nextTarget(rng: () => number, previous?: string, pool: readonly string[] = LETTERS): string {
  const choices = pool.filter((l) => l !== previous)
  return choices[Math.floor(rng() * choices.length)]
}

/*
 * Every spoken output is ONE pre-rendered whole-sentence clip. Fragments are never joined at
 * runtime, because stitched clips sound choppy. Keys are produced by scripts/generate_speech.py.
 */

const PRAISE_COUNT = 6

/** After a correct key: a separate praise clip, then the sentence clip "M wie Maus." */
export function successSpeech(example: Example, rng: () => number): string[] {
  return [`praise.${Math.floor(rng() * PRAISE_COUNT) + 1}`, `intro.${example.word}`]
}

/** Level 1: any letter pressed is simply introduced, without praise. */
export function discoverSpeech(example: Example): string[] {
  return [`intro.${example.word}`]
}

/** Gentle hint after a wrong key: tells which letter to look for. */
export function hintSpeech(target: string): string[] {
  return [`hint.${target}`]
}

/** "Finde das Em." (or "Finde das kleine Em." for lowercase targets). */
export function askSpeech(target: string, small = false): string[] {
  return [`${small ? 'ask_small' : 'ask'}.${target}`]
}

/** The balloon floated away, a new one comes, and the new target is announced. */
export function balloonSpeech(target: string): string[] {
  return [`balloon.${target}`]
}
