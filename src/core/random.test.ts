import { describe, expect, it } from 'vitest'
import { createRng, pick, shuffle } from './random'

describe('createRng', () => {
  it('gives the same first 3 values for the same seed', () => {
    const a = createRng(42)
    const b = createRng(42)
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
  })

  it('gives different sequences for different seeds', () => {
    expect(createRng(1)()).not.toBe(createRng(2)())
  })

  it('returns values in [0,1)', () => {
    const r = createRng(7)
    for (let i = 0; i < 1000; i++) {
      const v = r()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })
})

describe('shuffle and pick', () => {
  it('shuffle returns another order of the same items and leaves the input alone', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8]
    const out = shuffle(input, createRng(3))
    expect(input).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect([...out].sort((a, b) => a - b)).toEqual(input)
    expect(out).not.toEqual(input)
  })
  it('the same seed gives the same order, another seed another one', () => {
    const items = Array.from({ length: 12 }, (_, i) => i)
    expect(shuffle(items, createRng(5))).toEqual(shuffle(items, createRng(5)))
    expect(shuffle(items, createRng(5))).not.toEqual(shuffle(items, createRng(6)))
  })
  it('pick takes an item of the list, and every item can come up', () => {
    const rng = createRng(1)
    const seen = new Set(Array.from({ length: 200 }, () => pick(['a', 'b', 'c'], rng)))
    expect([...seen].sort()).toEqual(['a', 'b', 'c'])
  })
})
