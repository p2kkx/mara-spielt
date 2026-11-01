import { describe, expect, it } from 'vitest'
import { PAGE, REGION, pageCount, pageOf, tileLayout } from './layout'

describe('tileLayout', () => {
  it('keeps the big tiles for a few games', () => {
    expect(tileLayout(1).size).toBe(REGION.max)
    expect(tileLayout(3).size).toBe(REGION.max)
  })

  it('fits every number of games from 1 to 24 inside the region', () => {
    for (let n = 1; n <= 24; n++) {
      const { cols, size } = tileLayout(n)
      const rows = Math.ceil(n / cols)
      expect(cols * size + (cols - 1) * REGION.gap, `width for ${n}`).toBeLessThanOrEqual(REGION.w)
      expect(rows * size + (rows - 1) * REGION.gap, `height for ${n}`).toBeLessThanOrEqual(REGION.h)
      expect(size).toBeLessThanOrEqual(REGION.max)
    }
  })

  it('stays comfortably large (at least 180 px, well above the 64 px click target) up to twelve games', () => {
    for (let n = 1; n <= 12; n++) expect(tileLayout(n).size).toBeGreaterThanOrEqual(180)
  })

  it('shrinks smoothly: more games never give bigger tiles', () => {
    for (let n = 2; n <= 24; n++) expect(tileLayout(n).size).toBeLessThanOrEqual(tileLayout(n - 1).size)
  })

  it('shows at most 5 x 3 tiles per page and counts the pages', () => {
    expect(pageCount(1)).toBe(1)
    expect(pageCount(15)).toBe(1)
    expect(pageCount(16)).toBe(2)
    const items = Array.from({ length: 16 }, (_, i) => i)
    expect(pageOf(items, 0)).toHaveLength(15)
    expect(pageOf(items, 1)).toEqual([15])
    expect(tileLayout(PAGE.size).cols).toBeLessThanOrEqual(PAGE.cols)
  })
})
