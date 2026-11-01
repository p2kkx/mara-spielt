import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/random'
import { SNAP_CARDS, claim, countMatches, finished as snapDone, flip, makeSnapDeck, newSnap } from './snap'
import { ODD, PAIR_PICS, deal, drawFrom, finished as pairsDone, foxPick, hasOdd, newPairs } from './pairs'
import { DECK, canPlay, drawOne, fullDeck, newColors, play, foxMove, TURN_LIMIT } from './colors'
import { hasText } from '../shared/testKeys'
import { askSpeech } from './speech'

describe('snap', () => {
  it('has a deck of 20 cards with some, but not too many, equal neighbours', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const d = makeSnapDeck(createRng(seed))
      expect(d).toHaveLength(SNAP_CARDS)
      expect(countMatches(d)).toBeGreaterThanOrEqual(3)
      expect(countMatches(d)).toBeLessThanOrEqual(8)
      for (let i = 2; i < d.length; i++) expect(d[i] === d[i - 1] && d[i] === d[i - 2]).toBe(false) // never three in a row
    }
  })
  it('lays cards on alternating piles; equal tops open a match that is claimed once', () => {
    let s = newSnap(['a', 'b', 'b', 'c'])
    s = flip(s)!; expect(s.open).toBe(false)
    s = flip(s)!; expect(s.open).toBe(false)
    s = flip(s)!; expect(s.open).toBe(true)
    expect(s.tops).toEqual(['b', 'b'])
    const won = claim(s, 'child')
    expect(won.s.child).toBe(1)
    expect(won.ok).toBe(true)
    const again = claim(won.s, 'fox')
    expect(again.ok).toBe(false)
    expect(again.s.fox).toBe(0)
  })
  it('a tap without a pair changes nothing (no penalty)', () => {
    const s = flip(newSnap(['a', 'b', 'c']))!
    const r = claim(s, 'child')
    expect(r.ok).toBe(false)
    expect(r.s.child).toBe(0)
  })
  it('a full game always ends after the last card, whoever claims', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const rng = createRng(seed)
      let s = newSnap(makeSnapDeck(rng))
      let guard = 0
      while (!snapDone(s) && guard++ < 100) {
        const next = flip(s)
        if (!next) break
        s = next
        if (s.open) s = claim(s, rng() < 0.5 ? 'child' : 'fox').s
      }
      expect(snapDone(s)).toBe(true)
      expect(s.child + s.fox).toBe(countMatches(s.deck))
    }
  })
})

describe('pairs (Pechvogel)', () => {
  it('deals 11 cards: five pairs and one odd card, no pair left in a hand', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const s = newPairs(createRng(seed))
      const all = [...s.child, ...s.fox, ...s.laid.flatMap((l) => [l.pic, l.pic].map((pic) => ({ pic })))]
      expect(all.length).toBe(PAIR_PICS * 2 + 1)
      expect(all.filter((c) => c.pic === ODD)).toHaveLength(1)
      for (const hand of [s.child, s.fox]) {
        const pics = hand.map((c) => c.pic)
        expect(new Set(pics).size).toBe(pics.length)
      }
    }
    expect(deal).toBeTypeOf('function')
  })
  it('a simulated game always ends with all pairs laid and the odd card in one hand', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const rng = createRng(seed)
      let s = newPairs(rng)
      let turns = 0
      while (!pairsDone(s) && turns++ < 200) {
        const from = s.turn === 'child' ? s.fox : s.child
        expect(from.length).toBeGreaterThan(0)
        const idx = s.turn === 'child' ? Math.floor(rng() * from.length) : foxPick(s, rng)
        expect(idx).toBeGreaterThanOrEqual(0)
        expect(idx).toBeLessThan(from.length)
        s = drawFrom(s, idx).s
      }
      expect(pairsDone(s)).toBe(true)
      expect(s.laid).toHaveLength(PAIR_PICS)
      expect(s.child.length + s.fox.length).toBe(1)
      expect(hasOdd(s.child) || hasOdd(s.fox)).toBe(true)
    }
  })
  it('drawing a card that matches lays a pair, otherwise the hand just grows; the turn passes', () => {
    const s = { child: [{ pic: 'x' }, { pic: 'y' }], fox: [{ pic: 'x' }, { pic: ODD }], laid: [], turn: 'child' as const }
    const r = drawFrom(s, 0)
    expect(r.matched).toBe('x')
    expect(r.s.laid).toEqual([{ pic: 'x', by: 'child' }])
    expect(r.s.child).toEqual([{ pic: 'y' }])
    expect(r.s.turn).toBe('fox')
  })
})

describe('colour and number cards', () => {
  it('has 20 distinct cards: 4 colours times 1..5', () => {
    const d = fullDeck()
    expect(d).toHaveLength(DECK)
    expect(new Set(d.map((c) => `${c.color}.${c.n}`)).size).toBe(20)
  })
  it('a card is playable on the same colour or the same number only', () => {
    expect(canPlay({ color: 1, n: 3 }, { color: 1, n: 5 })).toBe(true)
    expect(canPlay({ color: 2, n: 3 }, { color: 1, n: 3 })).toBe(true)
    expect(canPlay({ color: 2, n: 4 }, { color: 1, n: 3 })).toBe(false)
  })
  it('every simulated game ends, the fox only makes legal moves, and the card count stays 20', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const rng = createRng(seed)
      let s = newColors(rng)
      let turns = 0
      while (!s.winner && turns++ < TURN_LIMIT + 5) {
        const total = s.child.length + s.fox.length + s.draw.length + s.pile.length
        expect(total).toBe(DECK)
        const top = s.pile.at(-1)!
        if (s.turn === 'fox') {
          const m = foxMove(s, rng)
          if (m.kind === 'play') expect(canPlay(s.fox[m.index], top)).toBe(true)
          else expect(s.fox.some((c) => canPlay(c, top))).toBe(false)
          s = m.kind === 'play' ? play(s, m.index) : drawOne(s, rng)
        } else {
          const idx = s.child.findIndex((c) => canPlay(c, top))
          s = idx >= 0 ? play(s, idx) : drawOne(s, rng)
        }
      }
      expect(s.winner).toBeTruthy()
    }
  })
  it('the draw pile is refilled from the discard pile when it runs out', () => {
    const rng = createRng(5)
    let s = newColors(rng)
    s = { ...s, draw: [], pile: [{ color: 0, n: 1 }, { color: 1, n: 2 }, { color: 2, n: 3 }] }
    const r = drawOne(s, rng)
    expect(r.child.length + r.fox.length).toBe(s.child.length + s.fox.length + 1)
    expect(r.pile).toHaveLength(1)
  })
})

describe('card game speech', () => {
  it('has texts for the asks of all three games', () => {
    for (let l = 1; l <= 3; l++) for (const k of askSpeech(l)) expect(hasText(k), k).toBe(true)
    for (const k of ['cards.yourturn', 'cards.foxturn', 'cards.pair', 'cards.snap.child', 'cards.snap.fox', 'cards.nopair', 'cards.hint.play', 'cards.draw', 'cards.fox.win', 'cards.child.win', 'cards.pechvogel.child', 'cards.pechvogel.fox', 'cards.bell']) expect(hasText(k), k).toBe(true)
  })
})
