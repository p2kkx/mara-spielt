import { beforeAll, describe, expect, it } from 'vitest'
import { loadLocale } from '../../core/i18n/i18n'
import { createRng } from '../../core/random'
import { LEVELS, buildDeck, flip, hideMismatch, isComplete, newGame, type Card } from './logic'

beforeAll(async () => { await loadLocale('de') })

describe('buildDeck', () => {
  it('has cols*rows cards for every level and every card appears in exactly one pair of two', () => {
    LEVELS.forEach((spec, i) => {
      const deck = buildDeck(i + 1, createRng(7))
      expect(deck).toHaveLength(spec.cols * spec.rows)
      const counts = new Map<number, number>()
      for (const c of deck) counts.set(c.pairId, (counts.get(c.pairId) ?? 0) + 1)
      expect([...counts.values()].every((n) => n === 2)).toBe(true)
      expect(deck.map((c) => c.id)).toEqual(deck.map((_, k) => k))
    })
  })

  it('picture levels never use the same picture for two different pairs', () => {
    for (const level of [1, 2, 3, 4]) {
      for (let seed = 1; seed <= 30; seed++) {
        const deck = buildDeck(level, createRng(seed))
        const imagePerPair = new Map<number, string>()
        for (const c of deck) imagePerPair.set(c.pairId, c.image!)
        expect(new Set(imagePerPair.values()).size).toBe(imagePerPair.size)
      }
    }
  })

  it('level 6 pairs a big and a small letter (A and a), with distinct letters', () => {
    const deck = buildDeck(6, createRng(4))
    expect(deck).toHaveLength(12)
    const letters: string[] = []
    for (let p = 0; p < 6; p++) {
      const cards = deck.filter((c) => c.pairId === p)
      expect(cards.map((c) => c.kind)).toEqual(['letter', 'letter'])
      const [a, b] = cards.map((c) => c.letter!).sort() // big letters sort before small ones
      expect(a).toBe(a.toUpperCase())
      expect(b).toBe(a.toLowerCase())
      letters.push(a.toUpperCase())
    }
    expect(new Set(letters).size).toBe(6)
  })
  it('letter level pairs one letter card with one picture card, with distinct letters', () => {
    const deck = buildDeck(5, createRng(3))
    const byPair = new Map<number, typeof deck>()
    for (const c of deck) byPair.set(c.pairId, [...(byPair.get(c.pairId) ?? []), c])
    const letters: string[] = []
    for (const [, cards] of byPair) {
      expect(cards.map((c) => c.kind).sort()).toEqual(['letter', 'picture'])
      letters.push(cards.find((c) => c.kind === 'letter')!.letter!)
    }
    expect(new Set(letters).size).toBe(letters.length)
  })

  it('never throws for any level and many seeds', () => {
    for (let level = 1; level <= LEVELS.length; level++)
      for (let seed = 1; seed <= 50; seed++) expect(() => buildDeck(level, createRng(seed))).not.toThrow()
  })
})

describe('flip rules', () => {
  let deck: Card[]
  beforeAll(() => { deck = buildDeck(1, createRng(1)) })
  const partner = (i: number) => deck.findIndex((c, k) => k !== i && c.pairId === deck[i].pairId)
  const stranger = (i: number) => deck.findIndex((c) => c.pairId !== deck[i].pairId)

  it('the first flip turns a card up', () => {
    const r = flip(newGame(deck), 0)
    expect(r.result).toBe('first')
    expect(r.state.up).toEqual([0])
  })

  it('flipping the same card twice is ignored', () => {
    const s = flip(newGame(deck), 0).state
    expect(flip(s, 0).result).toBe('ignored')
  })

  it('two matching cards match, stay matched and report the pair', () => {
    const s = flip(newGame(deck), 0).state
    const r = flip(s, partner(0))
    expect(r.result).toBe('match')
    expect(r.pairId).toBe(deck[0].pairId)
    expect(r.state.matched.sort()).toEqual([0, partner(0)].sort())
    expect(r.state.up).toEqual([])
  })

  it('a matched card cannot be flipped again', () => {
    let s = flip(newGame(deck), 0).state
    s = flip(s, partner(0)).state
    expect(flip(s, 0).result).toBe('ignored')
  })

  it('two different cards mismatch and lock the board; a third flip is ignored', () => {
    let s = flip(newGame(deck), 0).state
    const r = flip(s, stranger(0))
    expect(r.result).toBe('mismatch')
    expect(r.state.locked).toBe(true)
    const third = deck.findIndex((_, k) => !r.state.up.includes(k))
    expect(flip(r.state, third).result).toBe('ignored')
  })

  it('hideMismatch turns both cards back and unlocks', () => {
    const s = flip(flip(newGame(deck), 0).state, stranger(0)).state
    const h = hideMismatch(s)
    expect(h.up).toEqual([])
    expect(h.locked).toBe(false)
    expect(flip(h, 0).result).toBe('first')
  })

  it('ignores out-of-range indices', () => {
    expect(flip(newGame(deck), -1).result).toBe('ignored')
    expect(flip(newGame(deck), 99).result).toBe('ignored')
  })

  it('is complete only when every card is matched', () => {
    let s = newGame(deck)
    expect(isComplete(s)).toBe(false)
    for (let i = 0; i < deck.length; i++) {
      if (s.matched.includes(i)) continue
      s = flip(s, i).state
      s = flip(s, partner(i)).state
    }
    expect(isComplete(s)).toBe(true)
  })
})
