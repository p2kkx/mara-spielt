import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/random'
import { makeTask, askSpeech, hintSpeech, caption, type Task } from './logic'
import { hasText } from '../shared/testKeys'

function valid(t: Task, level: number) {
  expect(t.answer).toBeGreaterThanOrEqual(0)
  expect(t.answer).toBeLessThanOrEqual(10)
  expect(t.a).toBeGreaterThanOrEqual(0)
  expect(t.a).toBeLessThanOrEqual(10)
  expect(t.b).toBeLessThanOrEqual(10)
  switch (t.kind) {
    case 'add': expect(t.a + t.b).toBe(t.answer); expect(t.a).toBeGreaterThan(0); expect(t.b).toBeGreaterThan(0); if (level === 1) expect(t.answer).toBeLessThanOrEqual(5); break
    case 'sub': expect(t.a - t.b).toBe(t.answer); expect(t.b).toBeGreaterThan(0); expect(t.b).toBeLessThanOrEqual(t.a); if (level === 2) expect(t.a).toBeLessThanOrEqual(5); break
    case 'bond': expect(t.a + t.answer).toBe(10); expect(t.a).toBeGreaterThanOrEqual(1); expect(t.a).toBeLessThanOrEqual(9); break
    case 'groups': expect(t.a * t.b).toBe(t.answer); expect(t.a).toBeGreaterThanOrEqual(2); expect(t.a).toBeLessThanOrEqual(3); expect(t.b).toBeGreaterThanOrEqual(2); expect(t.b).toBeLessThanOrEqual(3); expect(t.answer).toBeLessThanOrEqual(9); break
  }
}

describe('maths tasks', () => {
  it('every level, seeds 1..50: valid answers 0..10, spoken, no immediate repeat', () => {
    for (let level = 1; level <= 5; level++) {
      for (let seed = 1; seed <= 50; seed++) {
        const rng = createRng(seed)
        let prev: string | undefined
        for (let i = 0; i < 12; i++) {
          const t = makeTask(level, rng, prev)
          valid(t, level)
          expect(t.id).not.toBe(prev)
          for (const k of [...askSpeech(t), ...hintSpeech(t, 1), ...hintSpeech(t, 3)]) expect(hasText(k), k).toBe(true)
          prev = t.id
        }
      }
    }
  })
  it('level 3 mixes plus and minus', () => {
    const rng = createRng(3)
    const ops = new Set<string>()
    let prev: string | undefined
    for (let i = 0; i < 40; i++) { const t = makeTask(3, rng, prev); ops.add(t.op); prev = t.id }
    expect([...ops].sort()).toEqual(['+', '-'])
  })
  it('writes the sum as digits', () => {
    expect(caption({ kind: 'add', id: 'x', a: 2, b: 1, op: '+', answer: 3, picture: '1F34E' })).toBe('2 + 1 = ?')
    expect(caption({ kind: 'sub', id: 'x', a: 4, b: 1, op: '-', answer: 3, picture: '1F426' })).toBe('4 − 1 = ?')
    expect(caption({ kind: 'groups', id: 'x', a: 3, b: 2, op: '×', answer: 6, picture: '1F36A' })).toBe('3 × 2 = ?')
    expect(caption({ kind: 'bond', id: 'x', a: 7, b: 10, op: '+', answer: 3, picture: '' })).toBe('7 + ? = 10')
  })
})
