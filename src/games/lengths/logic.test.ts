import { describe, expect, it } from 'vitest'
import { COLS, blockAt, dragLen, maxLen, placeBlock, removeBlock, shouldReward, signature } from './logic'

describe('lengths logic', () => {
  it('limits a note to the end of the grid', () => {
    expect(maxLen(0)).toBe(COLS)
    expect(placeBlock([], { col: 14, row: 2, len: 9 })[0].len).toBe(2)
    expect(dragLen(3, 20)).toBe(COLS - 3)
  })
  it('a drag to the left or a tap is one step long, a drag to the right makes it longer', () => {
    expect(dragLen(5, 5)).toBe(1)
    expect(dragLen(5, 2)).toBe(1)
    expect(dragLen(5, 8)).toBe(4)
  })
  it('replaces overlapping notes of the same row only', () => {
    const a = placeBlock(placeBlock([], { col: 0, row: 3, len: 4 }), { col: 1, row: 4, len: 2 })
    const b = placeBlock(a, { col: 2, row: 3, len: 3 })
    expect(b.filter((x) => x.row === 3)).toEqual([{ col: 2, row: 3, len: 3 }])
    expect(b.filter((x) => x.row === 4)).toHaveLength(1)
  })
  it('keeps neighbours that merely touch', () => {
    const m = placeBlock(placeBlock([], { col: 0, row: 1, len: 2 }), { col: 2, row: 1, len: 2 })
    expect(m).toHaveLength(2)
  })
  it('finds and removes the note under a cell', () => {
    const m = placeBlock([], { col: 2, row: 5, len: 3 })
    expect(blockAt(m, 4, 5)).toBeDefined()
    expect(blockAt(m, 5, 5)).toBeUndefined()
    expect(blockAt(m, 3, 4)).toBeUndefined()
    expect(removeBlock(m, m[0])).toEqual([])
  })
  it('rewards a new melody with different lengths once', () => {
    const m = [{ col: 0, row: 1, len: 1 }, { col: 2, row: 2, len: 2 }, { col: 5, row: 3, len: 1 }]
    expect(shouldReward(m, null, -Infinity, 0, 0)).toBe(true)
    expect(shouldReward(m, signature(m), -Infinity, 0, 0)).toBe(false)
    expect(shouldReward(m.map((b) => ({ ...b, len: 1 })), null, -Infinity, 0, 0)).toBe(false)
    expect(shouldReward(m.slice(0, 2), null, -Infinity, 0, 0)).toBe(false)
    expect(shouldReward(m, null, 0, 1000, 60000)).toBe(false)
  })
})
