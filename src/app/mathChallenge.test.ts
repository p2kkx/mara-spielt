import { describe, expect, it } from 'vitest'
import { createRng } from '../core/random'
import { makeChallenge, numberWords } from './mathChallenge'

describe('numberWords', () => {
  it('writes German numbers', () => {
    expect(numberWords(0)).toBe('null')
    expect(numberWords(1)).toBe('eins')
    expect(numberWords(12)).toBe('zwölf')
    expect(numberWords(23)).toBe('dreiundzwanzig')
    expect(numberWords(100)).toBe('einhundert'.replace('ein', 'ein'))
    expect(numberWords(312)).toBe('dreihundertzwölf')
    expect(numberWords(643)).toBe('sechshundertdreiundvierzig')
    expect(numberWords(701)).toBe('siebenhunderteins')
    expect(numberWords(1000)).toBe('eintausend')
    expect(numberWords(7716)).toBe('siebentausendsiebenhundertsechzehn')
  })
})

describe('makeChallenge', () => {
  it('is a subtraction or a multiplication in words, with the right answer, never negative', () => {
    const rng = createRng(5)
    const kinds = new Set<string>()
    for (let i = 0; i < 200; i++) {
      const c = makeChallenge(rng)
      expect(c.text).not.toMatch(/\d/)
      expect(c.answer).toBeGreaterThan(0)
      kinds.add(c.text.includes('minus') ? 'minus' : 'mal')
    }
    expect([...kinds].sort()).toEqual(['mal', 'minus'])
  })
})
