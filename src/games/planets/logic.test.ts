import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/random'
import { PLANETS, layoutRow, makeRound, askSpeech, hintSpeech, sizeRank, type Round } from './logic'
import { hasText } from '../shared/testKeys'

describe('planets', () => {
  it('lists eight planets from the sun outwards, with two facts each', () => {
    expect(PLANETS.map((p) => p.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(PLANETS.map((p) => p.id)).toEqual(['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'])
    for (const p of PLANETS) expect(p.facts).toHaveLength(2)
  })
  it('draws the size order right: Jupiter, Saturn, Uranus, Neptune, Earth, Venus, Mars, Mercury', () => {
    const bySize = [...PLANETS].sort((a, b) => b.size - a.size).map((p) => p.id)
    expect(bySize).toEqual(['jupiter', 'saturn', 'uranus', 'neptune', 'earth', 'venus', 'mars', 'mercury'])
    expect(new Set(PLANETS.map((p) => p.size)).size).toBe(8)
    expect(Math.min(...PLANETS.map((p) => p.size))).toBeGreaterThanOrEqual(64)
  })
  it('lays all eight planets next to the sun inside the stage without overlap', () => {
    const row = layoutRow(PLANETS.map((p) => p.id), 1, 330)
    for (const r of row) { expect(r.cx - r.w / 2).toBeGreaterThanOrEqual(330); expect(r.cx + r.w / 2).toBeLessThanOrEqual(1580) }
    for (let i = 1; i < row.length; i++) expect(row[i].cx - row[i].w / 2).toBeGreaterThan(row[i - 1].cx + row[i - 1].w / 2)
  })
  it('centres a short row', () => {
    const row = layoutRow(['mars', 'jupiter', 'venus'], 1.2)
    const mid = (row[0].cx - row[0].w / 2 + row[2].cx + row[2].w / 2) / 2
    expect(mid).toBeCloseTo(800, 0)
  })
  it('has texts for every planet', () => {
    for (const p of PLANETS) for (const k of [`planets.name.${p.id}`, `planets.find.${p.id}`, `planets.say.${p.id}`, `planets.fact.${p.id}.0`, `planets.fact.${p.id}.1`]) expect(hasText(k), k).toBe(true)
  })
})

function valid(r: Round) {
  switch (r.kind) {
    case 'find': expect(r.shown).toContain(r.target); expect([3, 8]).toContain(r.shown.length); expect(new Set(r.shown).size).toBe(r.shown.length); break
    case 'orbit': expect([4, 8]).toContain(r.ids.length); expect([...r.ids]).toEqual(PLANETS.slice(0, r.ids.length).map((p) => p.id)); expect(r.loose.slice().sort()).toEqual(r.ids.slice().sort()); break
    case 'size':
      expect(r.ids).toHaveLength(4)
      expect(new Set(r.ids).size).toBe(4)
      if (r.task !== 'order') { expect(r.answer).toBe(sizeRank(r.ids)[r.task === 'biggest' ? 3 : 0]) }
      else expect([...r.ids]).not.toEqual(sizeRank(r.ids))
      break
  }
}
describe('planet rounds', () => {
  it('levels 2..4, seeds 1..50, 10 rounds: valid, no repeat, texts exist', () => {
    for (let level = 2; level <= 4; level++) for (let seed = 1; seed <= 50; seed++) {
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
})
