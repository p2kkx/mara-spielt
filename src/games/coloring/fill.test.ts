import { describe, expect, it } from 'vitest'
import { dilate, regionAt, regionWithGapClosing } from './fill'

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

describe('gap-closing fill', () => {
  const W = 60
  const H = 60
  /** A 30x30 box with 2-cell-thick walls and a gap of `gap` cells in the top wall. */
  function box(gap: number) {
    const b = new Uint8Array(W * H)
    for (let y = 15; y < 45; y++)
      for (let x = 15; x < 45; x++) {
        const wall = x < 17 || x >= 43 || y < 17 || y >= 43
        if (wall) b[y * W + x] = 1
      }
    for (let y = 15; y < 17; y++) for (let x = 28; x < 28 + gap; x++) b[y * W + x] = 0
    return b
  }
  const R = 4

  it('plain fill leaks through the gap, closing does not', () => {
    const b = box(4)
    expect(count(regionAt(b, W, H, 30, 30))).toBeGreaterThan(W * H - 30 * 30 - 100) // leaked outside
    const r = regionWithGapClosing(b, dilate(b, W, H, R), W, H, 30, 30, R)!
    expect(r[5 * W + 5]).toBe(0) // far outside stays untouched
    expect(r[30 * W + 30]).toBe(1)
  })

  it('the filled region reaches right up to the lines (no halo)', () => {
    const b = box(4)
    const r = regionWithGapClosing(b, dilate(b, W, H, R), W, H, 30, 30, R)!
    expect(r[30 * W + 17]).toBe(1) // cell next to the left wall
    expect(r[16 * W + 35]).toBe(0) // the wall itself is never filled
  })

  it('a click right next to a line still fills the region it is in', () => {
    const b = box(4)
    const r = regionWithGapClosing(b, dilate(b, W, H, R), W, H, 18, 30, R)!
    expect(r).not.toBeNull()
    expect(r[30 * W + 30]).toBe(1)
  })

  it('a click on a line fills nothing', () => {
    const b = box(4)
    expect(regionWithGapClosing(b, dilate(b, W, H, R), W, H, 16, 30, R)).toBeNull()
  })

  it('dilate grows a single cell into a square of 2r+1', () => {
    const m = new Uint8Array(11 * 11)
    m[5 * 11 + 5] = 1
    expect(count(dilate(m, 11, 11, 2))).toBe(25)
  })
})
