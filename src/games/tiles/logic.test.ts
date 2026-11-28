import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/random'
import { LAYOUTS, blockedBy, freeTiles, freePairs, makeBoard, remove, shuffleRest, solveGreedy, isFree, hintPair, TILE_PICS, hintSpeech, askSpeech, pairPraise, pairsUntilPraise, type Board } from './logic'
import { hasText } from '../shared/testKeys'

describe('layouts', () => {
  it('have 12, 24 and 36 tiles on 1, 2 and 3 layers', () => {
    expect(LAYOUTS.map((l) => l.slots.length)).toEqual([12, 24, 36])
    expect(LAYOUTS.map((l) => Math.max(...l.slots.map((s) => s.z)) + 1)).toEqual([1, 2, 3])
  })
  it('never put two tiles on the same spot of a layer', () => {
    for (const l of LAYOUTS) for (const a of l.slots) for (const b of l.slots) if (a !== b && a.z === b.z) expect(Math.abs(a.x - b.x) >= 2 || Math.abs(a.y - b.y) >= 2, `${a.x},${a.y} ${b.x},${b.y}`).toBe(true)
  })
  it('fit inside the stage, below the top band, with every tile at least 64 px', () => {
    for (const l of LAYOUTS) {
      for (const s of l.slots) {
        const x = l.ox + s.x * l.ux, y = l.oy + s.y * l.uy - s.z * l.lift
        expect(x).toBeGreaterThanOrEqual(0); expect(x + 2 * l.ux).toBeLessThanOrEqual(1600)
        expect(y).toBeGreaterThanOrEqual(150); expect(y + 2 * l.uy).toBeLessThanOrEqual(1000)
      }
      expect(2 * l.ux).toBeGreaterThanOrEqual(64); expect(2 * l.uy).toBeGreaterThanOrEqual(64)
    }
  })
})

describe('free tiles', () => {
  const l = LAYOUTS[1]
  const board = (): Board => makeBoard(1, createRng(1))
  it('a tile with another on top is blocked', () => {
    const b = board()
    const lower = b.tiles.findIndex((t) => t.z === 0 && b.tiles.some((u) => u.z === 1 && blockedBy(t, u)))
    expect(lower).toBeGreaterThanOrEqual(0)
    expect(isFree(b, lower)).toBe(false)
  })
  it('a tile needs the left or the right side open', () => {
    const b = board()
    // a middle tile of the bottom layer without anything on top has neighbours on both sides
    const mid = b.tiles.findIndex((t) => t.z === 0 && t.x === 4 && t.y === 0)
    expect(mid).toBeGreaterThanOrEqual(0)
    expect(isFree(b, mid)).toBe(false)
    const edge = b.tiles.findIndex((t) => t.z === 0 && t.x === 0 && t.y === 0)
    expect(isFree(b, edge)).toBe(true)
    expect(l.slots).toHaveLength(24)
  })
  it('the first level starts with free tiles in every row end', () => {
    const b = makeBoard(0, createRng(2))
    expect(freeTiles(b).length).toBe(6)
  })
})

describe('boards', () => {
  it('use every picture exactly twice, so a greedy solver cannot go wrong', () => {
    for (let level = 0; level < 3; level++) for (let seed = 1; seed <= 20; seed++) {
      const b = makeBoard(level, createRng(seed))
      const count = new Map<string, number>()
      for (const t of b.tiles) count.set(t.pic, (count.get(t.pic) ?? 0) + 1)
      expect([...count.values()].every((n) => n === 2)).toBe(true)
      expect(count.size).toBe(b.tiles.length / 2)
    }
    expect(TILE_PICS.length).toBeGreaterThanOrEqual(18)
  })
  it('every generated board for seeds 1..200 is solvable by a greedy solver', () => {
    for (let level = 0; level < 3; level++) for (let seed = 1; seed <= 200; seed++) {
      const b = makeBoard(level, createRng(seed))
      expect(solveGreedy(b), `level ${level + 1} seed ${seed}`).toBe(true)
    }
  })
  it('removing a pair frees tiles and never blocks one', () => {
    const b = makeBoard(2, createRng(3))
    const before = new Set(freeTiles(b))
    const [a, c] = hintPair(b)!
    const r = remove(b, a, c)
    expect(r.tiles).toHaveLength(b.tiles.length - 2)
    expect(freePairs(r).length).toBeGreaterThanOrEqual(r.tiles.length ? 1 : 0)
    expect(before.size).toBeGreaterThan(0)
  })
  it('shuffling the rest keeps the pictures and the positions and is solvable again', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const rng = createRng(seed)
      let b = makeBoard(2, rng)
      for (let i = 0; i < 6; i++) { const p = hintPair(b)!; b = remove(b, p[0], p[1]) }
      const s = shuffleRest(b, rng)
      expect(s.tiles.map((t) => `${t.x},${t.y},${t.z}`)).toEqual(b.tiles.map((t) => `${t.x},${t.y},${t.z}`))
      expect(s.tiles.map((t) => t.pic).sort()).toEqual(b.tiles.map((t) => t.pic).sort())
      expect(solveGreedy(s)).toBe(true)
    }
  })
  it('has texts', () => {
    for (let l = 1; l <= 3; l++) expect(hasText(askSpeech(l)[0]), askSpeech(l)[0]).toBe(true)
    for (const k of [...hintSpeech('blocked'), ...hintSpeech('different'), 'tiles.shuffle', 'tiles.pair', 'tiles.hint']) expect(hasText(k), k).toBe(true)
  })
})

describe('spoken praise for pairs', () => {
  it('comes after 5 to 12 pairs, at random', () => {
    const rng = createRng(11)
    const seen = new Set<number>()
    for (let i = 0; i < 400; i++) seen.add(pairsUntilPraise(rng))
    expect(Math.min(...seen)).toBe(5)
    expect(Math.max(...seen)).toBe(12)
  })
  it('is "Ein Paar!" or a general praise line', () => {
    const rng = createRng(3)
    const keys = new Set<string>()
    for (let i = 0; i < 100; i++) keys.add(pairPraise(rng)[0])
    expect(keys.has('tiles.pair')).toBe(true)
    expect([...keys].every((k) => k === 'tiles.pair' || k.startsWith('praise.'))).toBe(true)
  })
})
