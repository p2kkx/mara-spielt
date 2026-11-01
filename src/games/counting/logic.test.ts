import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/random'
import { LEVELS, THINGS, makeRound, scatter, tenFrame, hintSpeech, askSpeech, type Round } from './logic'
import { hasText } from '../shared/testKeys'

const overlap = (ps: { x: number; y: number }[], size: number) => ps.some((p, i) => ps.some((q, j) => i < j && Math.hypot(p.x - q.x, p.y - q.y) < size))

describe('counting layouts', () => {
  it('scatters 1..10 objects without overlap, inside the box', () => {
    const box = { x: 200, y: 170, w: 1200, h: 600 }
    for (let seed = 1; seed <= 50; seed++) {
      for (let n = 1; n <= 10; n++) {
        const ps = scatter(n, createRng(seed), box, 130)
        expect(ps).toHaveLength(n)
        expect(overlap(ps, 130), `n=${n} seed=${seed}`).toBe(false)
        for (const p of ps) { expect(p.x - 65).toBeGreaterThanOrEqual(box.x); expect(p.x + 65).toBeLessThanOrEqual(box.x + box.w); expect(p.y - 65).toBeGreaterThanOrEqual(box.y); expect(p.y + 65).toBeLessThanOrEqual(box.y + box.h) }
      }
    }
  })
  it('lays out a loose ten-frame in two rows of five', () => {
    const ps = tenFrame(7, createRng(1), { x: 200, y: 170, w: 1200, h: 600 }, 130)
    expect(ps).toHaveLength(7)
    expect(overlap(ps, 130)).toBe(false)
  })
})

function check(r: Round, level: number) {
  switch (r.kind) {
    case 'count':
      expect(r.n).toBeGreaterThanOrEqual(1)
      expect(r.n).toBeLessThanOrEqual(LEVELS[level - 1].max!)
      expect(r.positions).toHaveLength(r.n)
      break
    case 'compare':
      expect(r.a).not.toBe(r.b)
      expect(r.answer).toBe(r.ask === 'more' ? (r.a > r.b ? 0 : 1) : (r.a < r.b ? 0 : 1))
      break
    case 'gap':
      expect(r.gaps.length).toBeGreaterThanOrEqual(1)
      expect(new Set(r.gaps).size).toBe(r.gaps.length)
      expect(r.choices.length).toBe(r.gaps.length + 3)
      expect(new Set(r.choices.map((c) => c.n)).size).toBe(r.choices.length)
      for (const g of r.gaps) expect(r.choices.map((c) => c.n)).toContain(g)
      for (const c of r.choices) {
        expect(c.x - 60).toBeGreaterThanOrEqual(0); expect(c.x + 60).toBeLessThanOrEqual(1600)
        expect(c.y - 60).toBeGreaterThanOrEqual(520); expect(c.y + 60).toBeLessThanOrEqual(1000)
      }
      expect(overlap(r.choices, 120), 'answer tiles overlap').toBe(false)
      for (const g of r.gaps) { expect(g).toBeGreaterThanOrEqual(0); expect(g).toBeLessThanOrEqual(10) }
      break
    case 'order':
      expect(new Set(r.cards).size).toBe(r.cards.length)
      expect([...r.cards]).not.toEqual([...r.cards].sort((a, b) => a - b))
      break
  }
}

describe('counting rounds', () => {
  it('every level, seeds 1..50, 12 rounds each: valid, spoken, never the same round twice in a row', () => {
    for (let level = 1; level <= 5; level++) {
      for (let seed = 1; seed <= 50; seed++) {
        const rng = createRng(seed)
        let prev: string | undefined
        for (let i = 0; i < 12; i++) {
          const r = makeRound(level, rng, prev, i)
          check(r, level)
          expect(r.id).not.toBe(prev)
          for (const k of [...askSpeech(r), ...hintSpeech(r, 0)]) expect(hasText(k), k).toBe(true)
          prev = r.id
        }
      }
    }
  })
  it('scatters the answer tiles: not a row, not in the number order', () => {
    let sortedRows = 0
    for (let seed = 1; seed <= 50; seed++) {
      const r = makeRound(4, createRng(seed), undefined, 0)
      if (r.kind !== 'gap') throw new Error('gap round expected')
      const ys = new Set(r.choices.map((c) => Math.round(c.y / 20)))
      expect(ys.size).toBeGreaterThan(1)
      const byX = [...r.choices].sort((a, b) => a.x - b.x).map((c) => c.n)
      if (byX.every((n, i) => i === 0 || n > byX[i - 1])) sortedRows++
    }
    expect(sortedRows).toBeLessThan(10) // ascending left to right only by chance (4 tiles: 1 in 24)
  })
  it('has a plural name for every thing', () => { for (const t of THINGS) expect(hasText(`countask.${t.code}`)).toBe(true) })
})
