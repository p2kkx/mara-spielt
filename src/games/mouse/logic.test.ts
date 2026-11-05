import { describe, expect, it } from 'vitest'
import { COUNT, FIELD, MIN_TRAVEL, TARGET_SIZE, TRACK_STEPS, applyWheel, buttonOf, placeTargets, wheelTarget } from './logic'
import { createRng } from '../../core/random'

describe('mouse game', () => {
  it('maps DOM buttons', () => {
    expect(buttonOf(0)).toBe('left')
    expect(buttonOf(2)).toBe('right')
    expect(buttonOf(1)).toBeNull()
  })
  it('places non-overlapping targets inside the field', () => {
    for (let seed = 1; seed < 30; seed++) {
      const ts = placeTargets('both', createRng(seed))
      expect(ts).toHaveLength(COUNT)
      for (const t of ts) {
        expect(t.x).toBeGreaterThanOrEqual(FIELD.x)
        expect(t.x + TARGET_SIZE).toBeLessThanOrEqual(FIELD.x + FIELD.w)
        expect(t.y + TARGET_SIZE).toBeLessThanOrEqual(FIELD.y + FIELD.h)
      }
      for (const a of ts) for (const b of ts) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(TARGET_SIZE)
    }
  })
  it('uses one button in single-button levels', () => {
    expect(placeTargets('right', createRng(1)).every((t) => t.button === 'right')).toBe(true)
    expect(placeTargets('left', createRng(1)).every((t) => t.button === 'left')).toBe(true)
  })
  it('moves the ball by wheel ticks and stays on the track', () => {
    expect(applyWheel({ pos: 2, acc: 0 }, 200)).toEqual({ pos: 3, acc: 0 })
    expect(applyWheel({ pos: 2, acc: 0 }, 100).pos).toBe(2) // one notch is not enough
    expect(applyWheel({ pos: 2, acc: 0 }, -200).pos).toBe(1)
    expect(applyWheel({ pos: 0, acc: 0 }, -500).pos).toBe(0)
    expect(applyWheel({ pos: TRACK_STEPS - 1, acc: 0 }, 500).pos).toBe(TRACK_STEPS - 1)
    expect(applyWheel({ pos: 1, acc: 0 }, 20).pos).toBe(1)
    expect(applyWheel({ pos: 1, acc: 170 }, 40).pos).toBe(2)
    expect(applyWheel({ pos: 1, acc: 0 }, 5, 1).pos).toBe(2)
  })
  it('picks a wheel target several notches away', () => {
    for (let p = 0; p < TRACK_STEPS; p++) expect(Math.abs(wheelTarget(p, () => 0.5) - p)).toBeGreaterThanOrEqual(MIN_TRAVEL)
  })
})
