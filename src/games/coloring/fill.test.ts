import { describe, expect, it } from 'vitest'
import { regionAt } from './fill'

/** '#' = line (barrier), '.' = open. Returns barrier bytes plus width/height. */
function grid(rows: string[]) {
  const h = rows.length
  const w = rows[0].length
  const barrier = new Uint8Array(w * h)
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') barrier[y * w + x] = 1 }))
  return { barrier, w, h }
}
const count = (region: Uint8Array | null) => (region ? region.reduce((n, v) => n + v, 0) : -1)

describe('regionAt', () => {
  it('fills only the enclosed area, not the outside', () => {
    const { barrier, w, h } = grid([
      '.......',
      '.#####.',
      '.#...#.',
      '.#...#.',
      '.#####.',
      '.......',
    ])
    expect(count(regionAt(barrier, w, h, 3, 2))).toBe(6)
    // outside: 42 cells - 14 line cells - 6 inside cells
    expect(count(regionAt(barrier, w, h, 0, 0))).toBe(22)
  })

  it('returns null when the click lands on a line or outside the picture', () => {
    const { barrier, w, h } = grid(['..#..', '..#..'])
    expect(regionAt(barrier, w, h, 2, 0)).toBeNull()
    expect(regionAt(barrier, w, h, -1, 0)).toBeNull()
    expect(regionAt(barrier, w, h, 0, 9)).toBeNull()
  })

  it('fills the whole picture when there are no lines', () => {
    const { barrier, w, h } = grid(['....', '....', '....'])
    expect(count(regionAt(barrier, w, h, 1, 1))).toBe(12)
  })

  it('does not leak through a diagonal line', () => {
    const { barrier, w, h } = grid([
      '#....',
      '.#...',
      '..#..',
      '...#.',
      '....#',
    ])
    const lower = regionAt(barrier, w, h, 0, 4)!
    expect(lower[0 * w + 4]).toBe(0) // top-right cell is on the other side of the diagonal
    expect(count(lower)).toBe(10)
  })

  it('marks exactly the connected cells', () => {
    const { barrier, w, h } = grid(['..#..', '..#..'])
    const left = regionAt(barrier, w, h, 0, 0)!
    expect([...left]).toEqual([1, 1, 0, 0, 0, 1, 1, 0, 0, 0])
  })

  it('is fast on a large empty picture', () => {
    const w = 1000
    const h = 1000
    const t = performance.now()
    const r = regionAt(new Uint8Array(w * h), w, h, 500, 500)
    expect(count(r)).toBe(w * h)
    expect(performance.now() - t).toBeLessThan(1500)
  })
})
