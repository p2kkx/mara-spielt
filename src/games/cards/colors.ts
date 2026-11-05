/** Colour and number cards (Mau-Mau light): play the same colour or the same number, else draw. No special cards. */
export interface CCard { color: number; n: number }
export const COLORS = 4
export const DECK = 20
export const HAND = 5
/** After this many turns the player with fewer cards wins, so a game can never run on forever. */
export const TURN_LIMIT = 150

export interface ColorsState {
  child: CCard[]
  fox: CCard[]
  draw: CCard[]
  /** Discard pile, the last card is the top. */
  pile: CCard[]
  turn: 'child' | 'fox'
  winner: 'child' | 'fox' | null
  turns: number
}

export function fullDeck(): CCard[] {
  return Array.from({ length: DECK }, (_, i) => ({ color: Math.floor(i / 5), n: (i % 5) + 1 }))
}
function shuffle<T>(xs: T[], rng: () => number): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

export function newColors(rng: () => number): ColorsState {
  const d = shuffle(fullDeck(), rng)
  return { child: d.slice(0, HAND), fox: d.slice(HAND, 2 * HAND), pile: [d[2 * HAND]], draw: d.slice(2 * HAND + 1), turn: 'child', winner: null, turns: 0 }
}

export const canPlay = (c: CCard, top: CCard): boolean => c.color === top.color || c.n === top.n

function settle(s: ColorsState): ColorsState {
  const t = s.turns
  if (s.child.length === 0) return { ...s, winner: 'child' }
  if (s.fox.length === 0) return { ...s, winner: 'fox' }
  if (t >= TURN_LIMIT) return { ...s, winner: s.child.length <= s.fox.length ? 'child' : 'fox' }
  return s
}

/** The player to move plays card `index` of their hand (it must be playable). */
export function play(s: ColorsState, index: number): ColorsState {
  const me = s.turn
  const hand = [...s[me]]
  const [card] = hand.splice(index, 1)
  return settle({ ...s, [me]: hand, pile: [...s.pile, card], turn: me === 'child' ? 'fox' : 'child', turns: s.turns + 1 } as ColorsState)
}

/** The player to move draws one card (the discard pile below the top is shuffled back when the stock is empty); the turn passes. */
export function drawOne(s: ColorsState, rng: () => number): ColorsState {
  const me = s.turn
  let draw = [...s.draw]
  let pile = [...s.pile]
  if (draw.length === 0 && pile.length > 1) {
    const top = pile.pop()!
    draw = shuffle(pile, rng)
    pile = [top]
  }
  const hand = [...s[me]]
  const card = draw.shift()
  if (card) hand.push(card)
  return settle({ ...s, [me]: hand, draw, pile, turn: me === 'child' ? 'fox' : 'child', turns: s.turns + 1 } as ColorsState)
}

export type FoxMove = { kind: 'play'; index: number } | { kind: 'draw' }
/** The fox plays a random playable card, or draws. Never an illegal move. */
export function foxMove(s: ColorsState, rng: () => number): FoxMove {
  const top = s.pile.at(-1)!
  const ok = s.fox.map((c, i) => (canPlay(c, top) ? i : -1)).filter((i) => i >= 0)
  return ok.length ? { kind: 'play', index: ok[Math.floor(rng() * ok.length)] } : { kind: 'draw' }
}

export const playableIndexes = (hand: CCard[], top: CCard): number[] => hand.map((c, i) => (canPlay(c, top) ? i : -1)).filter((i) => i >= 0)
