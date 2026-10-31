import { LETTERS, getLetter, type Example, type LetterEntry } from '../../content/letters'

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

const PRAISE_COUNT = 6

function introduce(letter: string, example: Example, entry: LetterEntry): string[] {
  return [
    'phrase.this_is_the',
    `letter.${letter}.name`,
    ...(entry.sound ? [`letter.${letter}.sound`] : []),
    'phrase.as_in',
    `word.${example.word}`,
  ]
}

/** Spoken after a correct key: praise, then "Das ist das Em. Mmm wie Maus." */
export function successSpeech(letter: string, example: Example, rng: () => number, entry: LetterEntry = getLetter(letter)): string[] {
  const n = Math.floor(rng() * PRAISE_COUNT) + 1
  return [`praise.${n}`, ...introduce(letter, example, entry)]
}

/** Level 1: any letter pressed is simply introduced, without praise. */
export function discoverSpeech(letter: string, example: Example, entry: LetterEntry = getLetter(letter)): string[] {
  return introduce(letter, example, entry)
}

/** Gentle hint after a wrong key: says what was pressed and where the target is. */
export function hintSpeech(target: string, pressed: string): string[] {
  return ['phrase.that_was', `letter.${pressed}.name`, 'phrase.find', `letter.${target}.name`, 'phrase.here_it_is']
}
