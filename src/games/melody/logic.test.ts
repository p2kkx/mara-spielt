import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/random'
import { COLS, ROWS, GRID, TUNES, cellAt, countNotes, drawLine, emptyMelody, nextTune, shouldReward, signature, toggleNote, tuneGhost, hintSpeech, askSpeech, nextNoteCol } from './logic'
import { hasText } from '../shared/testKeys'

describe('melody grid', () => {
  it('is 16 steps by 8 rows inside the stage, below the top band', () => {
    expect(COLS).toBe(16)
    expect(ROWS).toBe(8)
    expect(GRID.y).toBeGreaterThanOrEqual(130)
    expect(GRID.x + GRID.w).toBeLessThanOrEqual(1600)
    expect(GRID.y + GRID.h).toBeLessThanOrEqual(850)
    expect(GRID.w / COLS).toBeGreaterThanOrEqual(64)
    expect(GRID.h / ROWS).toBeGreaterThanOrEqual(64)
  })
  it('finds the cell under a point; the top row is the highest note', () => {
    const w = GRID.w / COLS, h = GRID.h / ROWS
    expect(cellAt({ x: GRID.x + 1, y: GRID.y + 1 })).toEqual({ col: 0, row: 7 })
    expect(cellAt({ x: GRID.x + GRID.w - 1, y: GRID.y + GRID.h - 1 })).toEqual({ col: 15, row: 0 })
    expect(cellAt({ x: GRID.x + w * 3.5, y: GRID.y + h * 2.5 })).toEqual({ col: 3, row: 5 })
    expect(cellAt({ x: GRID.x - 5, y: GRID.y + 10 })).toBeNull()
  })
  it('allows one note per column, tapping again clears it', () => {
    let m = emptyMelody()
    m = toggleNote(m, 2, 4)
    m = toggleNote(m, 2, 5)
    expect(m[2]).toBe(5)
    m = toggleNote(m, 2, 5)
    expect(m[2]).toBeNull()
  })
  it('turns a dragged line into notes in every column between', () => {
    const m = drawLine(emptyMelody(), { col: 1, row: 0 }, { col: 5, row: 4 })
    expect(m.slice(1, 6)).toEqual([0, 1, 2, 3, 4])
    const back = drawLine(emptyMelody(), { col: 5, row: 4 }, { col: 1, row: 0 })
    expect(back.slice(1, 6)).toEqual([0, 1, 2, 3, 4])
  })
  it('counts notes and signs a melody', () => {
    const m = toggleNote(toggleNote(emptyMelody(), 0, 1), 3, 2)
    expect(countNotes(m)).toBe(2)
    expect(signature(m)).not.toBe(signature(emptyMelody()))
  })
})

describe('melody reward', () => {
  const m4 = [0, 1, 2, 3, ...Array(12).fill(null)]
  it('needs at least four notes, a new melody and a minute since the last star', () => {
    expect(shouldReward(m4, null, -Infinity, 1000, 60000)).toBe(true)
    expect(shouldReward(m4.slice(0, 3).concat(Array(13).fill(null)), null, -Infinity, 1e6, 60000)).toBe(false)
    expect(shouldReward(m4, signature(m4), -Infinity, 1e6, 60000)).toBe(false)
    expect(shouldReward(m4, 'other', 50000, 70000, 60000)).toBe(false)
    expect(shouldReward(m4, 'other', 50000, 110000, 60000)).toBe(true)
  })
})

describe('tunes', () => {
  it('fit into 16 steps with valid degrees', () => {
    expect(TUNES.length).toBeGreaterThanOrEqual(3)
    for (const t of TUNES) { expect(t.notes.length).toBeLessThanOrEqual(16); for (const n of t.notes) { expect(n).toBeGreaterThanOrEqual(0); expect(n).toBeLessThanOrEqual(7) } }
    expect(TUNES.find((t) => t.id === 'entchen')!.notes.slice(0, 6)).toEqual([0, 1, 2, 3, 4, 4])
  })
  it('shows a tune as ghost cells and never repeats the previous tune', () => {
    const t = TUNES[0]
    expect(tuneGhost(t).filter((n) => n !== null)).toHaveLength(t.notes.length)
    const rng = createRng(1)
    let prev = TUNES[0].id
    for (let i = 0; i < 20; i++) { const n = nextTune(rng, prev); expect(n.id).not.toBe(prev); prev = n.id }
  })
  it('has texts for asks and hints', () => {
    for (const k of [...askSpeech(1), ...askSpeech(2), ...askSpeech(3), ...hintSpeech(), ...TUNES.map((t) => `melody.tune.${t.id}`)]) expect(hasText(k), k).toBe(true)
  })
})

describe('nextNoteCol', () => {
  it('finds the next note to the right, skips empty columns and wraps around', () => {
    const m = emptyMelody()
    m[2] = 3
    m[5] = 1
    expect(nextNoteCol(m, -1)).toBe(2)
    expect(nextNoteCol(m, 2)).toBe(5)
    expect(nextNoteCol(m, 5)).toBe(2)
  })
  it('is null for an empty grid and finds a single note again', () => {
    expect(nextNoteCol(emptyMelody(), -1)).toBeNull()
    const m = emptyMelody()
    m[7] = 0
    expect(nextNoteCol(m, 7)).toBe(7)
  })
})
