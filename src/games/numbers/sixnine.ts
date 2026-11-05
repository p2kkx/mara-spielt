import { praiseKey } from '../shared/praise'

export type Digit = 6 | 9
export interface Card { id: number; digit: Digit; /** Tilt in degrees (level 3 only). */ rot: number }
export interface Round { want: Digit; cards: Card[] }

/** Levels of the 6-or-9 part (Zahlen levels 5 to 7). 1: one 6 and one 9. 2: six cards, find all of one kind. 3: like 2, on tilted balls. */
export const LEVELS = [{ cards: 2, tilt: 0 }, { cards: 6, tilt: 0 }, { cards: 6, tilt: 25 }]

const other = (d: Digit): Digit => (d === 6 ? 9 : 6)

/** The wanted digit alternates at random but never comes more than twice in a row; every round has at least one card of each kind. */
export function makeRound(level: number, rng: () => number, prev: Digit[] = []): Round {
  const spec = LEVELS[level - 1]
  let want: Digit = rng() < 0.5 ? 6 : 9
  if (prev.length >= 2 && prev.at(-1) === want && prev.at(-2) === want) want = other(want)
  const wanted = spec.cards === 2 ? 1 : 1 + Math.floor(rng() * (spec.cards - 2)) // 1 .. cards-2
  const digits: Digit[] = Array.from({ length: spec.cards }, (_, i) => (i < wanted ? want : other(want)))
  for (let i = digits.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[digits[i], digits[j]] = [digits[j], digits[i]]
  }
  const cards = digits.map((digit, id) => ({ id, digit, rot: spec.tilt ? Math.round((rng() * 2 - 1) * spec.tilt) : 0 }))
  return { want, cards }
}

export const askSpeech = (r: Round, level: number): string[] => [level === 1 ? `sixnine.ask.${r.want}` : `sixnine.all.${r.want}`]
/** "Das ist eine Sechs." and the rhyme that tells where the circle of the wanted digit is. */
export const hintSpeech = (tapped: Digit, want: Digit): string[] => [`sixnine.this.${tapped}`, `sixnine.rhyme.${want}`]
export const winSpeech = (rng: () => number): string[] => [praiseKey(rng)]
