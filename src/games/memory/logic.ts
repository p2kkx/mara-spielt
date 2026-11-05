import { LETTERS, pickExample } from '../../content/letters'

/** picture: two equal pictures; letter: a letter and a picture starting with it; case: big and small letter (A and a). */
export type Mode = 'picture' | 'letter' | 'case'
export interface LevelSpec { cols: number; rows: number; mode: Mode }
export interface Card {
  id: number
  pairId: number
  kind: 'picture' | 'letter'
  image?: string
  letter?: string
  word: string
}
export interface GameState { deck: Card[]; up: number[]; matched: number[]; locked: boolean }
export type FlipResult = 'ignored' | 'first' | 'match' | 'mismatch'

/** 2×2, 2×3, 4×4 and 4×6 picture boards, a 4×3 letter-and-picture board, then a 4×3 big-and-small-letter board. */
export const LEVELS: LevelSpec[] = [
  { cols: 2, rows: 2, mode: 'picture' },
  { cols: 3, rows: 2, mode: 'picture' },
  { cols: 4, rows: 4, mode: 'picture' },
  { cols: 6, rows: 4, mode: 'picture' },
  { cols: 4, rows: 3, mode: 'letter' },
  { cols: 4, rows: 3, mode: 'case' },
]

function shuffle<T>(items: T[], rng: () => number): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Builds a shuffled deck for a 1-based level. Pairs use different letters and different pictures. */
export function buildDeck(level: number, rng: () => number): Card[] {
  const spec = LEVELS[level - 1]
  const pairs = (spec.cols * spec.rows) / 2
  const usedImages = new Set<string>()
  const chosen: { letter: string; word: string; image: string }[] = []
  for (const letter of shuffle([...LETTERS], rng)) {
    if (chosen.length === pairs) break
    const ex = pickExample(letter, rng)
    if (usedImages.has(ex.image)) continue
    usedImages.add(ex.image)
    chosen.push({ letter, word: ex.word, image: ex.image })
  }
  const cards: Omit<Card, 'id'>[] = chosen.flatMap((p, pairId) =>
    spec.mode === 'picture'
      ? [
          { pairId, kind: 'picture' as const, image: p.image, word: p.word },
          { pairId, kind: 'picture' as const, image: p.image, word: p.word },
        ]
      : spec.mode === 'case'
        ? [
            { pairId, kind: 'letter' as const, letter: p.letter, word: p.word },
            { pairId, kind: 'letter' as const, letter: p.letter.toLowerCase(), word: p.word },
          ]
        : [
            { pairId, kind: 'letter' as const, letter: p.letter, word: p.word },
            { pairId, kind: 'picture' as const, image: p.image, word: p.word },
          ],
  )
  return shuffle(cards, rng).map((c, id) => ({ ...c, id }))
}

export const newGame = (deck: Card[]): GameState => ({ deck, up: [], matched: [], locked: false })

export function flip(s: GameState, index: number): { state: GameState; result: FlipResult; pairId?: number } {
  const ignored = { state: s, result: 'ignored' as const }
  if (s.locked || index < 0 || index >= s.deck.length || s.up.includes(index) || s.matched.includes(index)) return ignored
  if (s.up.length === 0) return { state: { ...s, up: [index] }, result: 'first' }
  const first = s.up[0]
  if (s.deck[first].pairId === s.deck[index].pairId) {
    return {
      state: { ...s, up: [], matched: [...s.matched, first, index] },
      result: 'match',
      pairId: s.deck[index].pairId,
    }
  }
  return { state: { ...s, up: [first, index], locked: true }, result: 'mismatch' }
}

export const hideMismatch = (s: GameState): GameState => ({ ...s, up: [], locked: false })

export const isComplete = (s: GameState): boolean => s.matched.length === s.deck.length
