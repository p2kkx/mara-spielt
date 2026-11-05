import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/random'
import { makeRound, askKey, hintSpeech, boxSpeech, type Round } from './logic'
import { hasText } from '../shared/testKeys'

function valid(r: Round, level: number) {
  expect(r.things.length).toBeGreaterThanOrEqual(6)
  expect(r.things.length).toBeLessThanOrEqual(9)
  expect(new Set(r.things.map((t) => t.id)).size).toBe(r.things.length)
  expect(r.boxes.length).toBeGreaterThanOrEqual(2)
  expect(r.boxes.length).toBeLessThanOrEqual(3)
  const ids = r.boxes.map((b) => b.id)
  for (const t of r.things) expect(ids).toContain(t.box)
  for (const b of r.boxes) expect(r.things.some((t) => t.box === b.id), `box ${b.id} is never used`).toBe(true)
  if (level === 5) {
    expect(ids).toHaveLength(2)
    const rule = r.boxes[0]
    for (const t of r.things) {
      const l = t.look as { type: 'shape'; shape: string; color: string }
      expect(t.box === rule.id).toBe(`${l.color}.${l.shape}` === rule.id.replace('rule.', ''))
    }
    expect(r.things.filter((t) => t.box === rule.id).length).toBeGreaterThanOrEqual(2)
  }
  if (level === 3) for (const t of r.things) expect(t.look.type).toBe('pic')
  if (level === 2) for (const id of ['big', 'small']) expect(r.things.some((t) => t.box === id)).toBe(true)
}

describe('sorting rounds', () => {
  it('every level, seeds 1..50, 10 rounds: 6..9 things, no empty box, all texts exist', () => {
    for (let level = 1; level <= 5; level++) {
      for (let seed = 1; seed <= 50; seed++) {
        const rng = createRng(seed)
        for (let i = 0; i < 10; i++) {
          const r = makeRound(level, rng, i)
          valid(r, level)
          expect(hasText(askKey(level, r)), askKey(level, r)).toBe(true)
          for (const b of r.boxes) expect(hasText(boxSpeech(b)), boxSpeech(b)).toBe(true)
          for (const t of r.things) for (const k of hintSpeech(r, t)) expect(hasText(k), k).toBe(true)
        }
      }
    }
  })
  it('level 1 starts with two boxes, then three', () => {
    expect(makeRound(1, createRng(1), 0).boxes).toHaveLength(2)
    expect(makeRound(1, createRng(1), 5).boxes).toHaveLength(3)
  })
  it('level 3 only uses things of unambiguous kind', () => {
    for (let seed = 1; seed <= 30; seed++) for (const t of makeRound(3, createRng(seed), 6).things) expect(['animal', 'food', 'vehicle']).toContain(t.kind)
  })
})
