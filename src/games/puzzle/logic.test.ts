import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/random'
import { BOARD, LEVELS, jigsawPath, tabMargin, snapDistance, snappable, hintFor, TRAY, classesFromSignatures, completionSpeech, isComplete, pieceSize, scatter, sliceSignature, slotFor, slotRect, snapsTo } from './logic'

describe('geometry', () => {
  it('has levels with 4, 6, 9, 12, 24, 48 and 96 pieces, then 24, 48 and 96 again in the hard mode, and a ghost image only on level 1', () => {
    expect(LEVELS.map((l) => l.cols * l.rows)).toEqual([4, 6, 9, 12, 24, 48, 96, 24, 48, 96])
    expect(LEVELS.map((l) => l.ghost)).toEqual([true, false, false, false, false, false, false, false, false, false])
    expect(LEVELS.map((l) => Boolean(l.hard))).toEqual([false, false, false, false, false, false, false, true, true, true])
  })

  it('every level has puzzle-piece shapes, in the middle of the board with tabs on all inner edges', () => {
    for (const [i, spec] of LEVELS.entries()) {
      const mid = Math.floor(spec.cols / 2) + Math.floor(spec.rows / 2) * spec.cols
      expect(jigsawPath(spec, mid, i + 1), `level ${i + 1}`).toContain('C')
    }
  })

  it('a tab always fits the notch of its neighbour exactly, and the tabs differ from edge to edge', () => {
    const spec = LEVELS[5]
    const m = tabMargin(spec)
    const { w, h } = pieceSize(spec)
    const pts = (path: string) => { const n = path.replace(/[A-Z]/g, ' ').trim().split(/\s+/).map(Number); return Array.from({ length: n.length / 2 }, (_, i) => [n[2 * i], n[2 * i + 1]]) }
    // piece 8 (column 2, row 1) and its right neighbour 9: the right side of 8 is the left side of 9, shifted by one piece width
    const a = pts(jigsawPath(spec, 8, 6)).map(([x, y]) => `${Math.round((x - m) * 10) / 10},${Math.round((y - m) * 10) / 10}`)
    const b = pts(jigsawPath(spec, 9, 6)).map(([x, y]) => `${Math.round((x - m + w) * 10) / 10},${Math.round((y - m) * 10) / 10}`)
    const shared = a.filter((p) => b.includes(p) && Number(p.split(',')[0]) === Math.round(w * 10) / 10)
    expect(shared.length).toBeGreaterThan(8) // the whole tab/notch curve, not just the corners
    // different inner edges get different tab depths
    const tops = new Set(Array.from({ length: spec.cols - 1 }, (_, c) => Math.max(...pts(jigsawPath(spec, c + spec.cols, 6)).map(([, y]) => Math.abs(y - m - h / 2)))))
    expect(tops.size).toBeGreaterThan(1)
  })

  it('jigsaw pieces stay inside their box and have flat outer edges', () => {
    const spec = LEVELS[4]
    const m = tabMargin(spec)
    const { w, h } = pieceSize(spec)
    const path = jigsawPath(spec, 0, 5)
    const nums = path.replace(/[A-Z]/g, ' ').trim().split(/\s+/).map(Number)
    for (let i = 0; i < nums.length; i += 2) {
      expect(nums[i]).toBeGreaterThanOrEqual(-0.01)
      expect(nums[i]).toBeLessThanOrEqual(w + 2 * m + 0.01)
      expect(nums[i + 1]).toBeLessThanOrEqual(h + 2 * m + 0.01)
      // the top-left piece has no tab upwards or to the left: nothing lies before the margin
      expect(nums[i]).toBeGreaterThanOrEqual(m - 0.01)
      expect(nums[i + 1]).toBeGreaterThanOrEqual(m - 0.01)
    }
  })

  it('jigsaw shapes are stable per level and not all alike', () => {
    const spec = LEVELS[5]
    const paths = Array.from({ length: spec.cols * spec.rows }, (_, i) => jigsawPath(spec, i, 6))
    expect(paths).toEqual(Array.from({ length: spec.cols * spec.rows }, (_, i) => jigsawPath(spec, i, 6)))
    expect(new Set(paths).size).toBeGreaterThan(8)
  })

  it('slots tile the board exactly, row by row', () => {
    for (const spec of LEVELS) {
      const n = spec.cols * spec.rows
      const { w, h } = pieceSize(spec)
      expect(w * spec.cols).toBeCloseTo(BOARD.w)
      expect(h * spec.rows).toBeCloseTo(BOARD.h)
      expect(slotRect(spec, 0)).toMatchObject({ x: BOARD.x, y: BOARD.y })
      const last = slotRect(spec, n - 1)
      expect(last.x + last.w).toBeCloseTo(BOARD.x + BOARD.w)
      expect(last.y + last.h).toBeCloseTo(BOARD.y + BOARD.h)
    }
  })
})

describe('snapping', () => {
  const spec = LEVELS[0]

  it('snaps when the piece is dropped close to its own slot', () => {
    const slot = slotRect(spec, 2)
    expect(snapsTo(spec, 2, { x: slot.x + snapDistance(spec) - 5, y: slot.y })).toBe(true)
    expect(snapsTo(spec, 2, { x: slot.x, y: slot.y })).toBe(true)
  })

  it('does not snap when too far away, or when dropped on another slot', () => {
    const slot = slotRect(spec, 2)
    expect(snapsTo(spec, 2, { x: slot.x + snapDistance(spec) + 40, y: slot.y })).toBe(false)
    const other = slotRect(spec, 1)
    expect(snapsTo(spec, 2, { x: other.x, y: other.y })).toBe(false)
  })
})

describe('snap distance', () => {
  it('depends on the piece size: small pieces need a closer drop, never below 14 px or above 80 px', () => {
    const d = LEVELS.map((l) => snapDistance(l))
    expect(d[0]).toBe(80) // 300 px pieces
    expect(d[6]).toBeLessThan(25) // 96 pieces
    expect(Math.min(...d)).toBeGreaterThanOrEqual(14)
    for (let i = 1; i < 7; i++) expect(d[i]).toBeLessThanOrEqual(d[i - 1])
  })
})

describe('hard mode', () => {
  const hard = LEVELS[7] // 4 columns x 6 rows
  const none = Array.from({ length: 24 }, () => false)

  it('snaps only at the border and the corners while nothing is placed', () => {
    expect(snappable(hard, 0, none)).toBe(true) // corner
    expect(snappable(hard, 2, none)).toBe(true) // top border
    expect(snappable(hard, 4, none)).toBe(true) // left border
    expect(snappable(hard, 5, none)).toBe(false) // inside
    expect(snappable(hard, 10, none)).toBe(false) // inside
  })

  it('an inside slot opens up next to a placed piece, not diagonally', () => {
    const placed = none.map((_, i) => i === 4)
    expect(snappable(hard, 5, placed)).toBe(true) // right of 4
    expect(snappable(hard, 9, none.map((_, i) => i === 4))).toBe(false) // only below 5 / diagonal to 4
    expect(snappable(hard, 6, placed)).toBe(false)
  })

  it('the normal levels snap everywhere', () => {
    expect(snappable(LEVELS[4], 9, Array.from({ length: 24 }, () => false))).toBe(true)
  })

  it('a dropped piece does not snap into a blocked inside slot even when it is exactly there', () => {
    const classes = Array.from({ length: 24 }, (_, i) => i)
    const r = slotRect(hard, 5)
    expect(slotFor(hard, 5, { x: r.x, y: r.y }, classes, none)).toBeNull()
    expect(slotFor(hard, 5, { x: r.x, y: r.y }, classes, none.map((_, i) => i === 4))).toBe(5)
  })
})

describe('tips', () => {
  const classes = Array.from({ length: 12 }, (_, i) => i)
  const spec = LEVELS[3]
  const free = Array.from({ length: 12 }, () => null as number | null)

  it('are random, not always the first free slot, and the piece fits the slot', () => {
    const slots = new Set<number>()
    for (let seed = 1; seed <= 40; seed++) {
      const h = hintFor(spec, classes, free, createRng(seed))!
      expect(classes[h.piece]).toBe(classes[h.slot])
      slots.add(h.slot)
    }
    expect(slots.size).toBeGreaterThan(4)
  })

  it('never point at a slot that is already taken, and are null when done', () => {
    const slots = free.map((_, i) => (i < 11 ? i : null))
    for (let seed = 1; seed <= 10; seed++) expect(hintFor(spec, classes, slots, createRng(seed))!.slot).toBe(11)
    expect(hintFor(spec, classes, free.map((_, i) => i), createRng(1))).toBeNull()
  })

  it('in the hard mode only point at slots that can be snapped into', () => {
    const hard = LEVELS[7]
    const c = Array.from({ length: 24 }, (_, i) => i)
    const empty = Array.from({ length: 24 }, () => null as number | null)
    for (let seed = 1; seed <= 40; seed++) {
      const h = hintFor(hard, c, empty, createRng(seed))!
      expect(snappable(hard, h.slot, c.map(() => false))).toBe(true)
    }
  })
})

describe('scatter', () => {
  it('puts every piece fully inside the tray, one position per piece', () => {
    for (const spec of LEVELS) {
      const { w, h } = pieceSize(spec)
      const spots = scatter(spec, createRng(5))
      expect(spots).toHaveLength(spec.cols * spec.rows)
      for (const p of spots) {
        expect(p.x).toBeGreaterThanOrEqual(TRAY.x)
        expect(p.y).toBeGreaterThanOrEqual(TRAY.y)
        expect(p.x + w).toBeLessThanOrEqual(TRAY.x + TRAY.w + 0.01)
        expect(p.y + h).toBeLessThanOrEqual(TRAY.y + TRAY.h + 0.01)
      }
    }
  })

  it('is repeatable for a seed and differs between seeds', () => {
    const a = scatter(LEVELS[3], createRng(1))
    expect(scatter(LEVELS[3], createRng(1))).toEqual(a)
    expect(scatter(LEVELS[3], createRng(2))).not.toEqual(a)
  })

  it('never lets two loose pieces overlap at the start, for any level and seed', () => {
    for (const spec of LEVELS) {
      const { w, h } = pieceSize(spec)
      for (let seed = 1; seed <= 25; seed++) {
        const spots = scatter(spec, createRng(seed))
        for (let a = 0; a < spots.length; a++)
          for (let b = a + 1; b < spots.length; b++) {
            const apart = Math.abs(spots[a].x - spots[b].x) >= w - 0.01 || Math.abs(spots[a].y - spots[b].y) >= h - 0.01
            expect(apart, `level ${spec.cols}x${spec.rows} seed ${seed} pieces ${a},${b}`).toBe(true)
          }
      }
    }
  })

  it('never starts a piece on the board', () => {
    for (const spec of LEVELS)
      for (const p of scatter(spec, createRng(9))) expect(p.x).toBeGreaterThanOrEqual(BOARD.x + BOARD.w)
  })
})

describe('completion', () => {
  it('is complete only when every piece is placed', () => {
    expect(isComplete([true, true, false])).toBe(false)
    expect(isComplete([true, true, true])).toBe(true)
    expect(isComplete([])).toBe(false)
  })

  it('completion speech is a praise clip then the "M wie Maus" sentence', () => {
    expect(completionSpeech('Maus', () => 0)).toEqual(['praise.1', 'intro.Maus'])
    expect(completionSpeech(undefined, () => 0)).toEqual(['praise.1'])
  })
})

describe('identical pieces fit everywhere an identical piece belongs', () => {
  const spec = LEVELS[0] // 2x2, slots 0..3

  it('groups slices with the same signature into one class', () => {
    expect(classesFromSignatures(['a', 'b', 'a', 'c', 'a'])).toEqual([0, 1, 0, 2, 0])
  })

  it('with all pieces different, a piece only fits its own slot', () => {
    const classes = [0, 1, 2, 3]
    const own = slotRect(spec, 2)
    const other = slotRect(spec, 1)
    expect(slotFor(spec, 2, { x: own.x, y: own.y }, classes, [])).toBe(2)
    expect(slotFor(spec, 2, { x: other.x, y: other.y }, classes, [])).toBeNull()
  })

  it('identical pieces fit each other\'s slots', () => {
    const classes = [0, 1, 2, 0] // pieces 0 and 3 look the same
    const s3 = slotRect(spec, 3)
    const s0 = slotRect(spec, 0)
    expect(slotFor(spec, 0, { x: s3.x, y: s3.y }, classes, [])).toBe(3)
    expect(slotFor(spec, 0, { x: s0.x, y: s0.y }, classes, [])).toBe(0)
    expect(slotFor(spec, 3, { x: s0.x, y: s0.y }, classes, [])).toBe(0)
  })

  it('does not snap into a slot that is already taken, and not when far away', () => {
    const classes = [0, 1, 2, 0]
    const s3 = slotRect(spec, 3)
    expect(slotFor(spec, 0, { x: s3.x, y: s3.y }, classes, [false, false, false, true])).toBeNull()
    expect(slotFor(spec, 0, { x: s3.x + snapDistance(spec) + 50, y: s3.y }, classes, [])).toBeNull()
  })
})

describe('sliceSignature', () => {
  const W = 12
  const blank = () => new Uint8ClampedArray(W * W * 4)
  const dot = (data: Uint8ClampedArray, x: number, y: number) => {
    const i = (y * W + x) * 4
    data[i] = 0; data[i + 1] = 0; data[i + 2] = 0; data[i + 3] = 255
  }
  const A = { x: 0, y: 0, w: 6, h: 6 }
  const B = { x: 6, y: 6, w: 6, h: 6 }

  it('two empty slices have the same signature', () => {
    const d = blank()
    expect(sliceSignature(d, W, W, A)).toBe(sliceSignature(d, W, W, B))
  })

  it('a slice with content differs from an empty one', () => {
    const d = blank()
    dot(d, 1, 1)
    expect(sliceSignature(d, W, W, A)).not.toBe(sliceSignature(d, W, W, B))
  })

  it('the same content at the same place inside two slices gives the same signature', () => {
    const d = blank()
    dot(d, 1, 1)
    dot(d, 7, 7)
    expect(sliceSignature(d, W, W, A)).toBe(sliceSignature(d, W, W, B))
  })
})
