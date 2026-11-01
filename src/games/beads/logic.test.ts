import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/random'
import { COLORS, LEVELS, TEMPLATES, beadCount, cellsToFill, emptyBoard, isComplete, nextTemplate, place, progress, startSpeech, winSpeech } from './logic'

describe('levels and templates', () => {
  it('boards grow from 8x8 to 20x20; levels 3 and 6 are free, the others use templates', () => {
    expect(LEVELS.map((l) => l.size)).toEqual([8, 12, 12, 16, 20, 20])
    expect(LEVELS.map((l) => l.template)).toEqual([true, true, false, true, true, false])
  })

  it('there are plenty of templates, and the big boards have many beads to place', () => {
    expect(TEMPLATES[1].length).toBeGreaterThanOrEqual(10)
    expect(TEMPLATES[2].length).toBeGreaterThanOrEqual(12)
    expect(TEMPLATES[4].length).toBeGreaterThanOrEqual(15)
    expect(TEMPLATES[5].length).toBeGreaterThanOrEqual(15)
    for (const t of TEMPLATES[5]) expect(cellsToFill(t).length, t.name).toBeGreaterThan(90)
    for (const t of TEMPLATES[4]) expect(cellsToFill(t).length, t.name).toBeGreaterThan(60)
  })

  it('every template fits its board, uses only known colour codes and has beads to place', () => {
    for (const [i, level] of LEVELS.entries()) {
      if (!level.template) continue
      const list = TEMPLATES[i + 1]
      expect(list.length).toBeGreaterThanOrEqual(2)
      for (const t of list) {
        expect(t.rows, t.name).toHaveLength(level.size)
        for (const row of t.rows) {
          expect(row).toHaveLength(level.size)
          for (const c of row) expect(c === '.' || c in COLORS, `${t.name}: ${c}`).toBe(true)
        }
        expect(cellsToFill(t).length, t.name).toBeGreaterThan(8)
      }
    }
  })

  it('has 12 bead colours including pink and the Elsa blue', () => {
    expect(Object.keys(COLORS)).toHaveLength(12)
    expect(Object.values(COLORS)).toContain('#ff5fa2')
    expect(Object.values(COLORS)).toContain('#5ec8f2')
  })
})

describe('placing beads', () => {
  it('places a bead on an empty peg', () => {
    const b = place(emptyBoard(4), 1, 2, 'P')
    expect(b[2][1]).toBe('P')
  })

  it('clicking a bead of the same colour takes it off again', () => {
    const b = place(place(emptyBoard(4), 1, 2, 'P'), 1, 2, 'P')
    expect(b[2][1]).toBeNull()
  })

  it('clicking a bead with another colour replaces it', () => {
    expect(place(place(emptyBoard(4), 0, 0, 'P'), 0, 0, 'B')[0][0]).toBe('B')
  })

  it('does not change the original board and ignores pegs outside the board', () => {
    const b = emptyBoard(3)
    place(b, 0, 0, 'P')
    expect(b[0][0]).toBeNull()
    expect(place(b, 5, 5, 'P')).toEqual(b)
  })

  it('counts the beads', () => {
    expect(beadCount(place(place(emptyBoard(4), 0, 0, 'P'), 1, 1, 'B'))).toBe(2)
  })
})

describe('copying a template', () => {
  const t = { name: 'x', rows: ['R.', '.B'] }

  it('lists the pegs to fill with their colour', () => {
    expect(cellsToFill(t)).toEqual([{ x: 0, y: 0, color: 'R' }, { x: 1, y: 1, color: 'B' }])
  })

  it('measures the progress by the right beads on the right pegs', () => {
    let b = emptyBoard(2)
    expect(progress(b, t)).toEqual({ right: 0, total: 2 })
    b = place(b, 0, 0, 'R')
    b = place(b, 1, 1, 'P') // wrong colour
    expect(progress(b, t)).toEqual({ right: 1, total: 2 })
    expect(isComplete(b, t)).toBe(false)
    b = place(b, 1, 1, 'B')
    expect(isComplete(b, t)).toBe(true)
  })

  it('extra beads elsewhere do not stop a finished copy', () => {
    let b = place(place(emptyBoard(2), 0, 0, 'R'), 1, 1, 'B')
    b = place(b, 1, 0, 'Y')
    expect(isComplete(b, t)).toBe(true)
  })
})

describe('next template and speech', () => {
  it('never repeats the previous template', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const first = nextTemplate(1, createRng(seed))
      expect(nextTemplate(1, createRng(seed + 90), first)).not.toBe(first)
    }
  })

  it('builds speech keys (texts only until the audio is approved)', () => {
    expect(startSpeech(1)).toEqual(['beads.start'])
    expect(startSpeech(3)).toEqual(['beads.free'])
    expect(winSpeech(() => 0)).toEqual(['praise.1'])
  })
})
