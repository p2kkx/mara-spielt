import { SHOW_ANSWER_AFTER } from '../shared/hints'
import { praiseKey } from '../shared/praise'
export type KeyResult = 'correct' | 'wrong' | 'ignored'
type KeyEventLike = { key: string; repeat: boolean }

export const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']

/** The digit for a 0–9 key (also from the number pad), else null (auto-repeat, modifiers, letters ...). */
export function normalizeDigit(e: KeyEventLike): string | null {
  return !e.repeat && DIGITS.includes(e.key) ? e.key : null
}

export function evaluateDigit(target: string, e: KeyEventLike): KeyResult {
  const d = normalizeDigit(e)
  return d === null ? 'ignored' : d === target ? 'correct' : 'wrong'
}

/** Level 2 finds any digit, level 3 counts to five, level 4 counts to nine (and zero). */
export function poolFor(level: number): string[] {
  return level === 3 ? ['1', '2', '3', '4', '5'] : DIGITS
}

export function nextNumber(rng: () => number, previous: string | undefined, pool: string[]): string {
  const choices = pool.filter((n) => n !== previous)
  return choices[Math.floor(rng() * choices.length)]
}

/** Things to count: OpenMoji codes. */
export const COUNTABLES = ['1F34E', '2B50', '26BD', '1F41F', '1F33B', '1F353', '1F431', '1F436']

export function pickCountable(rng: () => number, previous?: string): string {
  const choices = COUNTABLES.filter((c) => c !== previous)
  return choices[Math.floor(rng() * choices.length)]
}

/** Rows and columns for `n` objects: up to 3 in one row, then two rows, 9 as a 3x3 square. */
export function gridFor(n: number): { cols: number; rows: number } {
  const cols = n <= 3 ? Math.max(1, n) : n === 9 ? 3 : Math.ceil(n / 2)
  return { cols, rows: Math.ceil(n / cols) || 1 }
}

/* One clip per sentence, keys rendered by scripts/generate_speech.py (texts only until the audio is approved). */
export const introSpeech = (d: string): string[] => [`numintro.${d}`]
export const askSpeech = (d: string): string[] => [`numask.${d}`]
export const countSpeech = (): string[] => ['count.ask']
/** `misses`: wrong keys for this number so far, this one included. The key glows only from the third on. */
export const hintSpeech = (d: string, misses: number): string[] =>
  misses < SHOW_ANSWER_AFTER ? ['hint.not_quite', `numseek.${d}`] : ['hint.not_quite', `numseek.${d}`, 'hint.glow']
export const winSpeech = (d: string, rng: () => number): string[] => [praiseKey(rng), `numwin.${d}`]
