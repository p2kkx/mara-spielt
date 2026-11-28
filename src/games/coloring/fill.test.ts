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

describe('fillRegion (buffer-reusing fill)', () => {
  it('gives the same pixels as regionWithGapClosing, all inside its box, for random pictures', async () => {
    const { fillRegion } = await import('./fill')
    const { createRng } = await import('../../core/random')
    const rng = createRng(3)
    const w = 60, h = 45, r = 2
    for (let t = 0; t < 40; t++) {
      const barrier = new Uint8Array(w * h)
      for (let k = 0; k < 6; k++) {
        // random lines with small gaps
        const vertical = rng() < 0.5
        const at = Math.floor(rng() * (vertical ? w : h))
        for (let s = 0; s < (vertical ? h : w); s++) if (rng() > 0.05) barrier[vertical ? s * w + at : at * w + s] = 1
      }
      const closed = dilate(barrier, w, h, r)
      for (let q = 0; q < 5; q++) {
        const x = Math.floor(rng() * w), y = Math.floor(rng() * h)
        const want = regionWithGapClosing(barrier, closed, w, h, x, y, r)
        const got = fillRegion(barrier, closed, w, h, x, y, r)
        if (!want) { expect(got).toBeNull(); continue }
        expect(got).not.toBeNull()
        const { mask, box } = got!
        const wrong: number[] = []
        for (let i = 0; i < w * h; i++) {
          const px = i % w, py = Math.floor(i / w)
          if (mask[i] !== want[i] || (mask[i] && !(px >= box.x0 && px <= box.x1 && py >= box.y0 && py <= box.y1))) wrong.push(i)
        }
        expect(wrong).toEqual([]) // one check per fill: half a million single expects were too slow
      }
    }
  })
})

describe('fillSmart (exact fill, gap closing only against leaks)', () => {
  const W = 110, H = 90, R = 6, O = 20 // O: margin around the boxes, so the outside has room of its own
  /** Two boxes side by side: a wide one and a narrow strip (6 cells wide, narrower than 2R). */
  function picture(gapInWide = 0) {
    const b = new Uint8Array(W * H)
    const rect = (x0: number, y0: number, x1: number, y1: number) => {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x === x0 || x === x1 || y === y0 || y === y1) b[y * W + x] = 1
    }
    rect(O + 5, O + 5, O + 45, O + 50) // wide box
    rect(O + 45, O + 5, O + 52, O + 50) // narrow strip, 6 cells wide inside
    for (let x = O + 20; x < O + 20 + gapInWide; x++) b[(O + 5) * W + x] = 0 // gap in the top wall of the wide box
    return b
  }
  /** Coordinates relative to the boxes (the margin O is added). */
  const run = async (b: Uint8Array, x: number, y: number) => {
    const { fillSmart } = await import('./fill')
    return fillSmart(b, dilate(b, W, H, 1), dilate(b, W, H, R), W, H, x + O, y + O, R)
  }
  const at = (res: { mask: Uint8Array }, x: number, y: number) => res.mask[(y + O) * W + x + O]

  it('fills a narrow strip exactly, instead of jumping to the neighbouring area', async () => {
    const res = (await run(picture(), 48, 30))!
    expect(at(res, 48, 30)).toBe(1)
    expect(at(res, 46, 10)).toBe(1) // the strip's corner
    expect(at(res, 30, 30)).toBe(0) // the wide box stays untouched
  })

  it('fills right into the corners of a closed area (no square leftovers)', async () => {
    const res = (await run(picture(), 25, 30))!
    for (const [x, y] of [[6, 6], [44, 6], [6, 49], [44, 49]]) expect(at(res, x, y), `${x},${y}`).toBe(1)
  })

  it('still does not leak through a small gap in the outline', async () => {
    const res = (await run(picture(4), 25, 30))!
    expect(at(res, 25, 30)).toBe(1)
    expect(at(res, 25, -10)).toBe(0) // outside, above the gap, stays untouched
  })

  it('a click on a line fills nothing', async () => {
    expect(await run(picture(), 5, 30)).toBeNull()
  })

  it('thin tips (narrower than 3 cells, like the points of fir branches) are filled to the end', async () => {
    const b = picture()
    // a tip, 2 cells wide and 8 long, out of the wide box's left wall
    for (let x = -8; x <= 5; x++) { b[(21 + O) * W + x + O] = 1; b[(24 + O) * W + x + O] = 1 }
    b[(22 + O) * W + O - 8] = 1; b[(23 + O) * W + O - 8] = 1
    for (const y of [22, 23]) b[(y + O) * W + O + 5] = 0
    const res = (await run(b, 25, 30))!
    for (let x = -7; x <= 4; x++) expect(at(res, x, 22), `tip at ${x}`).toBe(1)
  })

  it('a long thin channel that ends in a dead end (the gap between a leaf and a vine) is filled to its end', async () => {
    // a room with a channel 3 cells wide and 90 long leaving its left wall; only the channel's middle row stays open when the lines grow
    const CW = 220, CH = 70
    const b = new Uint8Array(CW * CH)
    const line = (x0: number, y0: number, x1: number, y1: number) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) b[y * CW + x] = 1 }
    line(120, 10, 210, 10); line(120, 50, 210, 50); line(210, 10, 210, 50); line(120, 10, 120, 29); line(120, 33, 120, 50) // the room, open to the channel at rows 30 to 32
    line(20, 29, 120, 29); line(20, 33, 120, 33); line(20, 29, 20, 33) // the channel
    const { fillSmart } = await import('./fill')
    const res = fillSmart(b, dilate(b, CW, CH, 1), dilate(b, CW, CH, 4), CW, CH, 160, 30, 4)!
    for (let x = 22; x < 120; x++) expect(res.mask[31 * CW + x], `channel at ${x}`).toBe(1)
  })

  it('a small pocket behind a gap of 2 cells (too narrow for the exact fill) is filled with the area it opens into, a big one is not', async () => {
    const CW = 160, CH = 80
    const b = new Uint8Array(CW * CH)
    const line = (x0: number, y0: number, x1: number, y1: number) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) b[y * CW + x] = 1 }
    line(10, 10, 100, 10); line(10, 70, 100, 70); line(10, 10, 10, 70); line(100, 10, 100, 70) // the room
    // a small pocket (10 x 10) in the right wall behind a 2 cell gap, and a big one below it (30 x 30) behind a 2 cell gap
    line(100, 20, 120, 20); line(100, 32, 120, 32); line(120, 20, 120, 32); line(100, 20, 100, 24); line(100, 27, 100, 32)
    for (let y = 25; y <= 26; y++) b[y * CW + 100] = 0
    line(100, 40, 140, 40); line(100, 70, 140, 70); line(140, 40, 140, 70); line(100, 40, 100, 52); line(100, 55, 100, 70)
    for (let y = 53; y <= 54; y++) b[y * CW + 100] = 0
    const { fillSmart } = await import('./fill')
    const res = fillSmart(b, dilate(b, CW, CH, 1), dilate(b, CW, CH, 4), CW, CH, 50, 40, 4)!
    expect(res.mask[26 * CW + 112], 'small pocket').toBe(1)
    expect(res.mask[56 * CW + 125], 'big pocket').toBe(0)
  })

  it('without gap closing (closed = tight), parts joined by narrow passages are one area (like the meadow between grass blades)', async () => {
    const b = picture()
    // a row of short posts across the wide box (like grass blades), 6 cells apart: narrower than 2R, but many of them
    for (let x = 8; x <= 42; x += 7) for (let y = 26; y <= 30; y++) b[(y + O) * W + x + O] = 1
    for (let x = 8; x <= 42; x += 7) for (let y = 26; y <= 30; y++) b[(y + O) * W + x + 1 + O] = 1
    const { fillSmart } = await import('./fill')
    const tight = dilate(b, W, H, 1)
    const res = fillSmart(b, tight, tight, W, H, 25 + O, 12 + O, R)!
    expect(at(res, 25, 45)).toBe(1) // below the posts: the same area
  })

  it('an area with a gap AND a narrow arm: the arm is filled, the outside is not (like the hills below the castle)', async () => {
    const b = picture(4)
    // a narrow arm (4 cells wide, closed at its end) leading out of the wide box to the left
    for (let x = O; x <= O + 5; x++) { b[(O + 20) * W + x] = 1; b[(O + 25) * W + x] = 1 }
    for (let y = O + 21; y <= O + 24; y++) { b[y * W + O + 5] = 0; b[y * W + O] = 1 }
    const res = (await run(b, 25, 30))!
    expect(at(res, 2, 22)).toBe(1) // inside the arm
    expect(at(res, 30, -10)).toBe(0) // outside, behind the gap
    expect(at(res, 25, 30)).toBe(1)
  })

  /** A small chamber (14 cells inside) in the outside area, reached only through a 4 cell wide neck: like the space between two arms of a snowflake. */
  function withPocket() {
    const b = picture()
    for (let y = O + 35; y <= O + 52; y++) for (let x = O + 56; x <= O + 73; x++) if (x === O + 56 || x === O + 73 || y === O + 35 || y === O + 52) b[y * W + x] = 1
    for (const x of [62, 63, 64, 65]) b[(O + 35) * W + O + x] = 0
    return b
  }

  it('a small pocket behind a narrow neck is filled together with the area it hangs on', async () => {
    const res = (await run(withPocket(), -10, -10))!
    expect(at(res, -10, -10)).toBe(1)
    expect(at(res, 64, 44)).toBe(1) // inside the pocket
  })

  it('a click inside such a pocket fills the pocket, not the outside', async () => {
    const res = (await run(withPocket(), 64, 44))!
    expect(at(res, 64, 44)).toBe(1)
    expect(at(res, -10, -10)).toBe(0)
  })
})
