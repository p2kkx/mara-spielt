import { describe, expect, it } from 'vitest'
import { paletteFor } from './palette'

describe('palettes', () => {
  it('has 12 colours in the easy and medium levels and many more in the two hard ones', () => {
    expect([1, 2, 3, 4].map((l) => paletteFor(l).length)).toEqual([12, 12, 36, 48])
    expect(paletteFor(1)).toEqual(paletteFor(2))
  })
  it('keeps the medium palette as the first colours of the harder ones, without duplicates', () => {
    for (const l of [3, 4]) {
      expect(paletteFor(l).slice(0, 12)).toEqual(paletteFor(2))
      expect(new Set(paletteFor(l)).size).toBe(paletteFor(l).length)
    }
  })
  it('keeps some loud colours in the bigger palettes', () => {
    const loud = (c: string) => { const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return Math.max(...v) - Math.min(...v) > 200 }
    for (const l of [3, 4]) expect(paletteFor(l).filter(loud).length).toBeGreaterThanOrEqual(12)
  })
  it('only has valid hex colours', () => {
    for (const l of [1, 2, 3, 4]) for (const c of paletteFor(l)) expect(c).toMatch(/^#[0-9a-f]{6}$/)
  })
})
