/** Pairs with one odd card (the "Pechvogel"): draw from the other hand, pairs are laid down by themselves. */
export const PAIR_PICS = 5
export const ODD = 'pechvogel'
const PICS = ['1F34E', '1F436', '1F697', '1F338', '1F41F', '1F431', '1F353']
export const ODD_ICON = '1F426'

export interface PCard { pic: string }
export interface PairsState {
  child: PCard[]
  fox: PCard[]
  laid: { pic: string; by: 'child' | 'fox' }[]
  turn: 'child' | 'fox'
}

function shuffle<T>(xs: T[], rng: () => number): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

/** Lays down every pair in a hand; returns the rest and the pictures laid. */
function layPairs(hand: PCard[]): { rest: PCard[]; pairs: string[] } {
  const rest: PCard[] = []
  const pairs: string[] = []
  for (const c of hand) {
    const i = rest.findIndex((r) => r.pic === c.pic && c.pic !== ODD)
    if (i >= 0) { rest.splice(i, 1); pairs.push(c.pic) } else rest.push(c)
  }
  return { rest, pairs }
}

/** 5 pairs and the odd card, dealt alternately; pairs in the starting hands are laid down at once. */
export function deal(rng: () => number): { child: PCard[]; fox: PCard[] } {
  const pics = shuffle(PICS, rng).slice(0, PAIR_PICS)
  const deck = shuffle([ODD, ...pics, ...pics].map((pic) => ({ pic })), rng)
  return { child: deck.filter((_, i) => i % 2 === 0), fox: deck.filter((_, i) => i % 2 === 1) }
}

export function newPairs(rng: () => number): PairsState {
  // a deal that leaves a player without cards, or hardly anything to play, is dealt again
  let d: ReturnType<typeof deal>, c: ReturnType<typeof layPairs>, f: ReturnType<typeof layPairs>
  do { d = deal(rng); c = layPairs(d.child); f = layPairs(d.fox) } while (c.rest.length < 1 || f.rest.length < 1 || c.rest.length + f.rest.length < 4)
  return {
    child: shuffle(c.rest, rng),
    fox: shuffle(f.rest, rng),
    laid: [...c.pairs.map((pic) => ({ pic, by: 'child' as const })), ...f.pairs.map((pic) => ({ pic, by: 'fox' as const }))],
    turn: 'child',
  }
}

/** The player whose turn it is draws card `index` of the other hand. */
export function drawFrom(s: PairsState, index: number): { s: PairsState; matched: string | null; card: PCard } {
  const me = s.turn
  const other = me === 'child' ? 'fox' : 'child'
  const from = [...s[other]]
  const [card] = from.splice(index, 1)
  const mine = [...s[me]]
  const i = mine.findIndex((c) => c.pic === card.pic && card.pic !== ODD)
  let matched: string | null = null
  const laid = [...s.laid]
  if (i >= 0) { mine.splice(i, 1); matched = card.pic; laid.push({ pic: card.pic, by: me }) } else mine.push(card)
  return { s: { ...s, [me]: mine, [other]: from, laid, turn: other } as PairsState, matched, card }
}

/** The fox draws a random card (never looks at the pictures). */
export const foxPick = (s: PairsState, rng: () => number): number => Math.floor(rng() * s.child.length)

export const hasOdd = (hand: PCard[]): boolean => hand.some((c) => c.pic === ODD)
export const finished = (s: PairsState): boolean => s.laid.length === PAIR_PICS
