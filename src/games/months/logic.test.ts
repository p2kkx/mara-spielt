import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/random'
import { MONTH_NAMES, seasonOf, makeRound, askSpeech, hintSpeech, wheelPos, type Round } from './logic'
import { hasText } from '../shared/testKeys'

describe('months', () => {
  it('uses meteorological seasons', () => {
    expect(['Dezember', 'Januar', 'Februar'].map((m) => seasonOf(MONTH_NAMES.indexOf(m)))).toEqual(['winter', 'winter', 'winter'])
    expect(seasonOf(2)).toBe('spring')
    expect(seasonOf(4)).toBe('spring')
    expect(seasonOf(5)).toBe('summer')
    expect(seasonOf(7)).toBe('summer')
    expect(seasonOf(8)).toBe('autumn')
    expect(seasonOf(10)).toBe('autumn')
  })
  it('puts January on top and goes clockwise, without overlapping segments', () => {
    const top = wheelPos(0)
    expect(top.x).toBeCloseTo(800)
    expect(top.y).toBeLessThan(wheelPos(6).y)
    expect(wheelPos(3).x).toBeGreaterThan(wheelPos(9).x)
    for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) {
      const p = wheelPos(a), q = wheelPos(b)
      expect(Math.abs(p.x - q.x) >= 136 || Math.abs(p.y - q.y) >= 100, `${a}/${b}`).toBe(true)
    }
  })
  it('has texts for every month', () => {
    for (let m = 0; m < 12; m++) for (const k of ['info', 'now', 'find', 'after', 'before', 'name']) expect(hasText(`months.${k}.${m}`), `${k}.${m}`).toBe(true)
  })
})

function valid(r: Round) {
  switch (r.kind) {
    case 'find': expect(r.target).toBeGreaterThanOrEqual(0); expect(r.target).toBeLessThan(12); break
    case 'near': expect(r.answer).toBe(r.dir === 'after' ? (r.month + 1) % 12 : (r.month + 11) % 12); break
    case 'order': expect([3, 6]).toContain(r.empty.length); expect(new Set(r.empty).size).toBe(r.empty.length); break
    case 'season': expect(r.months).toHaveLength(6); expect(new Set(r.months).size).toBe(6); expect(new Set(r.months.map(seasonOf)).size).toBeGreaterThanOrEqual(2); break
  }
}
describe('month rounds', () => {
  it('levels 2..5, seeds 1..50, 10 rounds: valid, no immediate repeat, all texts exist', () => {
    for (let level = 2; level <= 5; level++) for (let seed = 1; seed <= 50; seed++) {
      const rng = createRng(seed)
      let prev: string | undefined
      for (let i = 0; i < 10; i++) {
        const r = makeRound(level, rng, prev, i)
        valid(r)
        expect(r.id).not.toBe(prev)
        for (const k of [...askSpeech(r), ...hintSpeech(r)]) expect(hasText(k), k).toBe(true)
        prev = r.id
      }
    }
  })
  it('the wrap-around is explained: after December comes January', () => {
    expect(hintSpeech({ kind: 'near', id: 'x', dir: 'after', month: 11, answer: 0 })).toContain('months.wrap.after')
    expect(hintSpeech({ kind: 'near', id: 'x', dir: 'before', month: 0, answer: 11 })).toContain('months.wrap.before')
  })
  it('order rounds start with 3 empty segments and grow to 6', () => {
    expect((makeRound(4, createRng(1), undefined, 0) as { empty: number[] }).empty).toHaveLength(3)
    expect((makeRound(4, createRng(1), undefined, 5) as { empty: number[] }).empty).toHaveLength(6)
  })
})
