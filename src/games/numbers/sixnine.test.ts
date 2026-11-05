import { describe, expect, it } from 'vitest'
import texts from '../../locales/de/texts.json'
import { createRng } from '../../core/random'
import { LEVELS, askSpeech, hintSpeech, makeRound, type Digit } from './sixnine'

const hasText = (k: string) => Boolean((texts as Record<string, string>)[k])

describe('six or nine', () => {
  it('every round has the wanted digit and the other one, with the level card count', () => {
    for (const level of [1, 2, 3]) {
      const rng = createRng(level)
      for (let i = 0; i < 50; i++) {
        const r = makeRound(level, rng)
        expect(r.cards).toHaveLength(LEVELS[level - 1].cards)
        expect(r.cards.some((c) => c.digit === r.want)).toBe(true)
        expect(r.cards.some((c) => c.digit !== r.want)).toBe(true)
        for (const c of r.cards) expect(Math.abs(c.rot)).toBeLessThanOrEqual(LEVELS[level - 1].tilt)
      }
    }
  })
  it('never asks for the same digit three times in a row', () => {
    const rng = createRng(3)
    const prev: Digit[] = []
    for (let i = 0; i < 200; i++) {
      prev.push(makeRound(1, rng, prev).want)
      if (prev.length >= 3) expect(new Set(prev.slice(-3)).size).toBe(2)
    }
  })
  it('only level 3 tilts the cards', () => {
    expect(makeRound(2, createRng(1)).cards.every((c) => c.rot === 0)).toBe(true)
    expect(makeRound(3, createRng(1)).cards.some((c) => c.rot !== 0)).toBe(true)
  })
  it('all speech has a text', () => {
    for (const d of [6, 9] as Digit[]) {
      const r = { want: d, cards: [] }
      for (const k of [...askSpeech(r, 1), ...askSpeech(r, 2), ...hintSpeech(d, d === 6 ? 9 : 6)]) expect(hasText(k), k).toBe(true)
    }
  })
})
