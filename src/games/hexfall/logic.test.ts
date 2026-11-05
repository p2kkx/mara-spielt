import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/random'
import { hasText } from '../shared/testKeys'
import {
  COLS, LEVELS, ROWS, canPlace, clearCells, emptyField, fall, findMatches, lock, move, newPiece, resolve, rotate, settle, sinkAway, topReached,
  type Field, type Piece,
} from './logic'
import { HOW_SPEECH, ASK_SPEECH, SINK_SPEECH } from './speech'

const sorted = (cells: number[][]) => cells.map((c) => c.join(',')).sort()
/** A field from rows of characters, top row first: '.' empty, a digit a colour. */
function parse(rows: string[]): Field {
  const f = emptyField(rows[0].length, rows.length)
  rows.forEach((line, r) => [...line].forEach((ch, c) => { f[c][r] = ch === '.' ? null : Number(ch) }))
  return f
}

describe('lines of three', () => {
  it('finds a vertical line', () => {
    const f = parse(['...', '1..', '1..', '1..'])
    expect(sorted(findMatches(f))).toEqual(['0,1', '0,2', '0,3'])
  })
  it('finds a down-right diagonal (odd columns sit half a cell lower)', () => {
    // (0,1) -> (1,1) -> (2,2): even column steps to the same row, odd column one row down
    const f = parse(['....', '22..', '..2.', '....'])
    expect(sorted(findMatches(f))).toEqual(['0,1', '1,1', '2,2'])
  })
  it('finds an up-right diagonal', () => {
    // (0,2) -> (1,1) -> (2,1) -> (3,0)
    const f = parse(['...3', '.33.', '3...', '....'])
    expect(sorted(findMatches(f))).toEqual(['0,2', '1,1', '2,1', '3,0'])
  })
  it('ignores two in a line and a bent line', () => {
    expect(findMatches(parse(['....', '11..', '....', '1...']))).toEqual([])
    // (0,1),(1,1) go down-right, (2,1) would be up-right from (1,1): not one line
    expect(findMatches(parse(['....', '111.', '....', '....']))).toEqual([])
  })
  it('finds lines longer than three and crossing lines', () => {
    const f = parse(['1..', '1..', '1..', '1..'])
    expect(findMatches(f)).toHaveLength(4)
    const g = parse(['.0.', '00.', '.0.', '.0.'])
    // column 1 rows 0..3 vertical, plus (0,1) -> (1,1)? no: (0,1) dr is (1,1), then (2,2) empty: only 2
    expect(sorted(findMatches(g))).toEqual(['1,0', '1,1', '1,2', '1,3'])
  })
})

describe('clearing and chain reactions', () => {
  it('lets hexes above a cleared cell fall down', () => {
    const f = parse(['2..', '1..', '1..', '1..'])
    const g = clearCells(f, findMatches(f))
    expect(g[0]).toEqual([null, null, null, 2])
  })
  it('resolves a chain: after the first clear a second line forms', () => {
    // column 0: 2 on top of three 1s; columns 1 and 2 hold a 2 at the bottom-ish so that the falling 2 completes a diagonal
    //   after clearing the 1s, the 2 lands at (0,3); (0,3) dr -> (1,3) dr -> (2,4)
    const f = parse(['2..', '1..', '1..', '1..', '...'].map((s) => s))
    f[0][4] = 3
    f[1][3] = 2
    f[1][4] = 3
    f[2][4] = 2
    // after clearing the vertical 1s: column 0 = [., ., ., 2, 3]; then 2s at (0,3),(1,3),(2,4) form a down-right line
    const r = resolve(f)
    expect(r.chains).toBe(2)
    expect(r.cleared).toBe(6)
    expect(findMatches(r.field)).toEqual([])
  })
  it('settle leaves no gaps under a hex', () => {
    const f = parse(['1.', '..', '2.', '..'])
    expect(settle(f)[0]).toEqual([null, null, 1, 2])
  })
})

describe('pieces', () => {
  const rng = createRng(1)
  it('start over the middle column with only the bottom hex visible', () => {
    const p = newPiece(3, rng)
    expect(p.c).toBe(Math.floor(COLS / 2))
    expect(p.r).toBe(-2)
  })
  it('are never three equal colours', () => {
    const r = createRng(7)
    for (let i = 0; i < 500; i++) {
      const p = newPiece(3, r)
      expect(new Set(p.colors).size).toBeGreaterThan(1)
    }
  })
  it('move left and right but not through walls or hexes', () => {
    const f = emptyField()
    const p: Piece = { c: 0, r: 2, colors: [0, 1, 2] }
    expect(move(f, p, -1)).toBe(p)
    expect(move(f, p, 1).c).toBe(1)
    f[1][4] = 0
    expect(move(f, p, 1)).toBe(p)
  })
  it('rotate the colours downwards', () => {
    expect(rotate({ c: 0, r: 0, colors: [0, 1, 2] }).colors).toEqual([2, 0, 1])
  })
  it('fall until they land, then lock into the field', () => {
    const f = emptyField()
    let p: Piece | null = { c: 2, r: -2, colors: [0, 1, 2] }
    let last = p
    let steps = 0
    while (p) { last = p; p = fall(f, p); steps++ }
    expect(last.r).toBe(ROWS - 3)
    expect(steps).toBe(ROWS - 3 + 2 + 1)
    const { field, overflow } = lock(f, last)
    expect(overflow).toBe(false)
    expect(field[2].slice(-3)).toEqual([0, 1, 2])
  })
  it('report an overflow when they lock above the top', () => {
    const f = emptyField()
    for (let r = 0; r < ROWS; r++) f[3][r] = r % 2
    const p: Piece = { c: 3, r: -3, colors: [0, 1, 2] }
    expect(canPlace(f, 3, -2)).toBe(false)
    expect(lock(f, p).overflow).toBe(true)
  })
})

describe('no game over', () => {
  it('sinking away clears the lower half and leaves the top row free', () => {
    const f = emptyField()
    for (let r = 0; r < ROWS; r++) f[0][r] = r % 3
    expect(topReached(f)).toBe(true)
    const g = sinkAway(f)
    expect(topReached(g)).toBe(false)
    expect(g[0].filter((x) => x !== null)).toHaveLength(ROWS / 2)
    expect(canPlace(g, Math.floor(COLS / 2), -2)).toBe(true)
  })
  for (const [i, L] of LEVELS.entries()) {
    it(`level ${i + 1}: random play for seeds 1..50 never throws and never gets stuck`, () => {
      for (let seed = 1; seed <= 50; seed++) {
        const rng = createRng(seed)
        let f = emptyField()
        let cleared = 0
        for (let n = 0; n < 60; n++) {
          let p: Piece | null = newPiece(L.colors, rng)
          expect(canPlace(f, p.c, p.r)).toBe(true)
          let last = p
          for (let k = 0; p && k < 40; k++) {
            last = p
            const roll = rng()
            if (roll < 0.2) p = move(f, p, -1)
            else if (roll < 0.4) p = move(f, p, 1)
            else if (roll < 0.5) p = rotate(p)
            p = fall(f, p)
          }
          const locked = lock(f, p ?? last)
          const res = resolve(locked.field)
          f = res.field
          cleared += res.cleared
          if (locked.overflow || topReached(f)) f = sinkAway(f)
          expect(topReached(f)).toBe(false)
        }
        expect(cleared).toBeGreaterThanOrEqual(0)
      }
    })
  }
  it('levels get faster and more colourful', () => {
    expect(LEVELS.map((l) => l.colors)).toEqual([3, 4, 5])
    for (let i = 1; i < LEVELS.length; i++) expect(LEVELS[i].fallMs).toBeLessThan(LEVELS[i - 1].fallMs)
  })
})

describe('speech', () => {
  it('has a text for every line', () => {
    for (const k of [...ASK_SPEECH, ...HOW_SPEECH, ...SINK_SPEECH, 'game.hexfall.title', 'level.hexfall.1', 'level.hexfall.2', 'level.hexfall.3', 'hexfall.left', 'hexfall.right', 'hexfall.turn', 'hexfall.down']) expect(hasText(k), k).toBe(true)
  })
})
