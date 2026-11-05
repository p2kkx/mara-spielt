import { wordsData } from '../core/i18n/i18n'

export const LETTERS: readonly string[] = [
  ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  'Ä',
  'Ö',
  'Ü',
]

export type Example = { word: string; image: string }
/** `name` is what the voice is given (spoken letter name, possibly respelled); on screen the letter itself is shown. */
export type LetterEntry = { name: string; sound: string | null; examples: Example[] }

export function getLetter(letter: string): LetterEntry {
  const entry = (wordsData() as Record<string, LetterEntry>)[letter]
  if (!entry) throw new Error(`No content for letter ${letter}`)
  return entry
}

/** Random example for a letter; avoids `avoid` when there is more than one example. */
export function pickExample(letter: string, rng: () => number, avoid?: string): Example {
  const all = getLetter(letter).examples
  const pool = all.length > 1 ? all.filter((e) => e.word !== avoid) : all
  return pool[Math.floor(rng() * pool.length)]
}

/** The example (word + image) for an OpenMoji code, if any letter uses it. Used by tests via `?picture=`. */
export function findExampleByImage(image: string): Example | undefined {
  for (const letter of LETTERS) {
    const hit = getLetter(letter).examples.find((e) => e.image === image)
    if (hit) return hit
  }
  return undefined
}
