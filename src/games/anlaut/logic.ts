import { praiseKey } from '../shared/praise'
import { LETTERS, getLetter, pickExample, type Example } from '../../content/letters'

export interface LevelSpec { options: number }
export interface Option extends Example { correct: boolean }
export interface Round { letter: string; options: Option[] }

/** Two, three, then four pictures to choose from. */
export const LEVELS: LevelSpec[] = [{ options: 2 }, { options: 3 }, { options: 4 }]

function shuffle<T>(items: T[], rng: () => number): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Only letters with several example words: C, Q, X, Y, the umlauts and I are too hard to hear as a first sound. */
const askable = (): string[] => LETTERS.filter((l) => getLetter(l).examples.length >= 3)

/**
 * "Was fängt mit M an?": one picture starts with the letter, the others start with other letters
 * (all different) and show different pictures, so exactly one answer is right.
 */
export function buildRound(level: number, rng: () => number, previousLetter?: string): Round {
  const count = LEVELS[level - 1].options
  const pool = askable()
  const letters = shuffle(pool.filter((l) => l !== previousLetter), rng)
  const letter = letters[0]
  const usedImages = new Set<string>()
  const options: Option[] = []
  const add = (l: string, correct: boolean) => {
    const ex = pickExample(l, rng)
    if (usedImages.has(ex.image)) return false
    usedImages.add(ex.image)
    options.push({ ...ex, correct })
    return true
  }
  add(letter, true)
  for (const other of letters.slice(1)) {
    if (options.length === count) break
    add(other, false)
  }
  return { letter, options: shuffle(options, rng) }
}

/* One clip per sentence. anlaut.* and say.* are texts only until the audio is approved. */
export const askSpeech = (letter: string): string[] => [`anlaut.${letter}`]
export const sayWord = (word: string): string[] => [`say.${word}`]
export const hintSpeech = (letter: string): string[] => ['hint.not_quite', `anlaut.${letter}`]
export const winSpeech = (word: string, rng: () => number): string[] => [praiseKey(rng), `intro.${word}`]
