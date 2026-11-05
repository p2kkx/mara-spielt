import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/random'
import { LEVELS, SLOT_ROW, ITEM_ROW, askSpeech, buildRound, hitSlot, matchSpeech, rowRects, winSpeech } from './logic'

describe('levels and rounds', () => {
  it('has two, three and five pairs', () => {
    expect(LEVELS.map((l) => l.pairs)).toEqual([2, 3, 5])
  })

  it('every round has distinct pictures and a shadow for each of them', () => {
    for (let level = 1; level <= 3; level++)
      for (let seed = 1; seed <= 80; seed++) {
        const r = buildRound(level, createRng(seed))
        const n = LEVELS[level - 1].pairs
        expect(r.items).toHaveLength(n)
        expect(new Set(r.items.map((i) => i.image)).size).toBe(n)
        expect(r.slots).toHaveLength(n)
        expect([...r.slots].sort()).toEqual(r.items.map((i) => i.id).sort())
      }
  })

  it('mixes the shadows differently from the pictures at least sometimes', () => {
    let differs = 0
    for (let seed = 1; seed <= 40; seed++) {
      const r = buildRound(3, createRng(seed))
      if (r.slots.some((id, i) => id !== r.items[i].id)) differs++
    }
    expect(differs).toBeGreaterThan(30)
  })
})

describe('layout and hit test', () => {
  it('lays out rows of 2, 3 and 5 cells inside the stage, without overlap', () => {
    for (const n of [2, 3, 5]) {
      for (const row of [SLOT_ROW, ITEM_ROW]) {
        const rects = rowRects(n, row)
        expect(rects).toHaveLength(n)
        for (const r of rects) {
          expect(r.x).toBeGreaterThanOrEqual(0)
          expect(r.x + r.w).toBeLessThanOrEqual(1600)
          expect(r.y + r.h).toBeLessThanOrEqual(1000)
        }
        for (let i = 1; i < n; i++) expect(rects[i].x).toBeGreaterThanOrEqual(rects[i - 1].x + rects[i - 1].w)
      }
    }
  })

  it('hitSlot finds the nearest shadow when an item is dropped close to it, else null', () => {
    const slots = rowRects(3, SLOT_ROW)
    const c = (i: number) => ({ x: slots[i].x + slots[i].w / 2, y: slots[i].y + slots[i].h / 2 })
    expect(hitSlot(c(1), slots)).toBe(1)
    expect(hitSlot({ x: c(2).x - 30, y: c(2).y + 30 }, slots)).toBe(2)
    expect(hitSlot({ x: 5, y: 990 }, slots)).toBeNull()
  })
})

describe('speech keys (one clip per sentence)', () => {
  it('builds the keys the generator renders', () => {
    expect(askSpeech()).toEqual(['shadow.ask'])
    expect(matchSpeech('Maus')).toEqual(['say.Maus'])
    expect(winSpeech(() => 0)).toEqual(['praise.1'])
  })
})
