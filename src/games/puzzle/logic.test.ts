import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/random'
import { BOARD, LEVELS, jigsawPath, tabMargin, SNAP, TRAY, classesFromSignatures, completionSpeech, isComplete, pieceSize, scatter, sliceSignature, slotFor, slotRect, snapsTo } from './logic'

describe('geometry', () => {
  it('has levels with 4, 6, 9, 12, 24, 48 and 96 pieces and a ghost image only on level 1', () => {
    expect(LEVELS.map((l) => l.cols * l.rows)).toEqual([4, 6, 9, 12, 24, 48, 96])
    expect(LEVELS.map((l) => l.ghost)).toEqual([true, false, false, false, false, false, false])
  })

  it('only the levels from 24 pieces on have puzzle-piece shapes', () => {
    expect(LEVELS.map((l) => Boolean(l.jigsaw))).toEqual([false, false, false, false, true, true, true])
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
    expect(snapsTo(spec, 2, { x: slot.x + SNAP - 5, y: slot.y })).toBe(true)
    expect(snapsTo(spec, 2, { x: slot.x, y: slot.y })).toBe(true)
  })

  it('does not snap when too far away, or when dropped on another slot', () => {
    const slot = slotRect(spec, 2)
    expect(snapsTo(spec, 2, { x: slot.x + SNAP + 40, y: slot.y })).toBe(false)
    const other = slotRect(spec, 1)
    expect(snapsTo(spec, 2, { x: other.x, y: other.y })).toBe(false)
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
    expect(slotFor(spec, 0, { x: s3.x + SNAP + 50, y: s3.y }, classes, [])).toBeNull()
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
