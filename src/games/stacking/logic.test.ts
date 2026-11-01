import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/random'
import { makeRound, askKey, hintSpeech, patternAt, nextRing, type Round } from './logic'
import { hasText } from '../shared/testKeys'

function valid(r: Round) {
  switch (r.kind) {
    case 'tower': expect(r.colors.length).toBeGreaterThanOrEqual(3); expect(r.colors.length).toBeLessThanOrEqual(5); break
    case 'rings':
      expect([3, 5]).toContain(r.sizes.length)
      expect(new Set(r.sizes).size).toBe(r.sizes.length)
      expect([...r.sizes]).not.toEqual([...r.sizes].sort((a, b) => b - a)) // not already in the right order
      break
    case 'line':
      expect(r.sizes.length).toBeGreaterThanOrEqual(3); expect(r.sizes.length).toBeLessThanOrEqual(5)
      expect(new Set(r.sizes).size).toBe(r.sizes.length)
      expect([...r.sizes]).not.toEqual([...r.sizes].sort((a, b) => a - b))
      break
    case 'pattern': {
      expect(r.shown.length + r.next.length).toBeLessThanOrEqual(9)
      expect(r.next).toHaveLength(2)
      expect(r.choices).toHaveLength(4)
      // the continuation really continues the pattern
      const whole = [...r.shown, ...r.next]
      whole.forEach((c, i) => expect(c).toBe(patternAt(r.pattern, r.colors, i)))
      for (const c of r.next) expect(r.choices).toContain(c)
      // a pattern repeats at least once
      expect(r.shown.length).toBeGreaterThanOrEqual(r.pattern.length * 2)
      break
    }
  }
}

describe('stacking rounds', () => {
  it('every level, seeds 1..50, 10 rounds: valid and spoken', () => {
    for (let level = 1; level <= 4; level++) {
      for (let seed = 1; seed <= 50; seed++) {
        const rng = createRng(seed)
        for (let i = 0; i < 10; i++) {
          const r = makeRound(level, rng, i)
          valid(r)
          expect(hasText(askKey(level)), askKey(level)).toBe(true)
          for (const k of hintSpeech(level)) expect(hasText(k), k).toBe(true)
        }
      }
    }
  })
  it('rings: only the largest remaining ring is accepted, so a round can always be finished', () => {
    const sizes = [140, 320, 200, 260, 110]
    expect(nextRing(sizes, [])).toBe(320)
    expect(nextRing(sizes, [320, 260])).toBe(200)
    expect(nextRing(sizes, sizes)).toBeNull()
  })
  it('level 4 starts with AB patterns and moves on to AAB and ABC', () => {
    expect((makeRound(4, createRng(1), 0) as { pattern: string }).pattern).toBe('AB')
    const later = new Set<string>()
    for (let s = 1; s <= 40; s++) later.add((makeRound(4, createRng(s), 8) as { pattern: string }).pattern)
    expect([...later].sort()).toEqual(['AAB', 'ABC'])
  })
})
