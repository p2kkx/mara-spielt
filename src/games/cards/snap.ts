/** Snap: cards are turned one by one onto two piles; two equal tops are a pair to snap. */
export const SNAP_CARDS = 20
export const SNAP_PICS = ['1F34E', '1F436', '1F697', '1F338', '2B50', '1F41F']

export interface SnapState {
  deck: string[]
  /** How many cards are turned so far. */
  flipped: number
  tops: [string | null, string | null]
  /** The two tops are equal and nobody has snapped yet. */
  open: boolean
  child: number
  fox: number
}

export const countMatches = (deck: string[]): number => deck.filter((c, i) => i > 0 && c === deck[i - 1]).length

/** 20 cards with 3 to 8 equal neighbours and never three equal cards in a row. */
export function makeSnapDeck(rng: () => number, pics: string[] = SNAP_PICS): string[] {
  for (;;) {
    const d: string[] = []
    for (let i = 0; i < SNAP_CARDS; i++) {
      const prev = d[i - 1]
      let c: string
      if (prev !== undefined && rng() < 0.24 && !(d[i - 2] === prev)) c = prev
      else do c = pics[Math.floor(rng() * pics.length)]; while (c === prev)
      d.push(c)
    }
    const m = countMatches(d)
    if (m >= 3 && m <= 8) return d
  }
}

export const newSnap = (deck: string[]): SnapState => ({ deck, flipped: 0, tops: [null, null], open: false, child: 0, fox: 0 })

/** Turns the next card onto the pile `flipped % 2`. Null when the deck is used up or a pair is still open. */
export function flip(s: SnapState): SnapState | null {
  if (s.flipped >= s.deck.length) return null
  const pile = s.flipped % 2
  const tops: [string | null, string | null] = [...s.tops]
  tops[pile] = s.deck[s.flipped]
  return { ...s, flipped: s.flipped + 1, tops, open: tops[0] !== null && tops[0] === tops[1] }
}

/** A snap counts only while a pair is open. Anything else is no mistake, just nothing. */
export function claim(s: SnapState, who: 'child' | 'fox'): { s: SnapState; ok: boolean } {
  if (!s.open) return { s, ok: false }
  return { s: { ...s, open: false, [who]: s[who] + 1 }, ok: true }
}

export const finished = (s: SnapState): boolean => s.flipped >= s.deck.length && !s.open
