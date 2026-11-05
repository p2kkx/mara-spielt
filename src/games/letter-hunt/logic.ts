import { praiseKey } from '../shared/praise'
import { LETTERS, type Example } from '../../content/letters'

export type KeyResult = 'correct' | 'wrong' | 'ignored'
type KeyEventLike = { key: string; repeat: boolean }

/** Uppercase letter for A–Z/Ä/Ö/Ü, else null (auto-repeat, named keys like Shift, dead keys, digits, ß…). Ctrl/Alt+letter still counts as that letter. */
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
 * One pre-rendered clip per SENTENCE. A sentence is never split and fragments are never joined,
 * because stitched pieces sound choppy. Several sentences may be queued one after another.
 * Keys are produced by scripts/generate_speech.py.
 */


/** After a correct key: a separate praise clip, then the sentence clip "M wie Maus." */
export function successSpeech(example: Example, rng: () => number): string[] {
  return [praiseKey(rng), `intro.${example.word}`]
}

/** Level 1: any letter pressed is simply introduced, without praise. */
export function discoverSpeech(example: Example): string[] {
  return [`intro.${example.word}`]
}

/** Gentle hint after a wrong key: "Nicht ganz." + "Such das Em." + "Schau, es leuchtet!" (one clip per sentence). */
/** `glowing`: the target key glows (level 2 always, other levels from the third wrong key on). */
export function hintSpeech(target: string, glowing: boolean): string[] {
  return glowing ? ['hint.not_quite', `seek.${target}`, 'hint.glow'] : ['hint.not_quite', `seek.${target}`]
}

/** "Finde das Em." (or "Finde das kleine Em." for lowercase targets). */
export function askSpeech(target: string, small = false): string[] {
  return [`${small ? 'ask_small' : 'ask'}.${target}`]
}

/** The balloon floated away: "Huch, ..." + "Hier kommt ein neuer!" + "Finde das Em." (one clip per sentence). */
export function balloonSpeech(target: string): string[] {
  return ['balloon.gone', 'balloon.new', `ask.${target}`]
}
