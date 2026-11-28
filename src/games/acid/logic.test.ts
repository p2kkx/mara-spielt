import { describe, expect, it } from 'vitest'
import { BEATS, BPM, DEFAULT_KNOBS, STEPS, bpmFor, countNotes, cutoffHz, decaySec, emptyPattern, envModHz, hits, noteAt, placeNote, removeNote, resonanceQ, shouldReward, signature, stepSeconds } from './logic'

describe('acid logic', () => {
  it('maps every knob monotonically over its range', () => {
    for (const f of [cutoffHz, envModHz, resonanceQ, decaySec]) {
      expect(f(0)).toBeLessThan(f(0.5))
      expect(f(0.5)).toBeLessThan(f(1))
    }
    expect(cutoffHz(0)).toBeCloseTo(90)
    expect(cutoffHz(1)).toBeCloseTo(2400)
  })
  it('the speed buttons set the tempo, the beat shares the clock', () => {
    expect(bpmFor(1)).toBe(BPM.normal)
    expect(bpmFor(1.7)).toBe(BPM.slow)
    expect(bpmFor(0.6)).toBe(BPM.fast)
    expect(stepSeconds(120)).toBeCloseTo(0.125)
    expect(stepSeconds(BPM.slow)).toBeGreaterThan(stepSeconds(BPM.fast))
  })
  it('every beat has 16 steps per drum and at least a kick or a hat', () => {
    expect(BEATS.length).toBeGreaterThanOrEqual(3)
    for (const b of BEATS) {
      for (const p of Object.values(b.pattern)) expect(p === '' || p.length === STEPS, b.id).toBe(true)
      expect(b.pattern.kick.includes('x') || b.pattern.hat.includes('x'), b.id).toBe(true)
    }
    expect(hits(BEATS[0], 'kick', 0)).toBe(true)
    expect(hits(BEATS[0], 'kick', 1)).toBe(false)
  })
  it('places notes of any length; a note is cut short by a new one and replaces those it covers', () => {
    let p = placeNote(emptyPattern(), 2, 3, 4)
    expect(p[2]).toMatchObject({ row: 3, len: 4 })
    p = placeNote(p, 4, 5, 1) // starts inside the first note: that one is cut to 2 steps
    expect(p[2].len).toBe(2)
    expect(p[4]).toMatchObject({ row: 5, len: 1 })
    p = placeNote(p, 1, 2, 5) // covers columns 1 to 5: replaces the notes starting at 2 and 4
    expect(p.filter((s) => s.row !== null)).toHaveLength(1)
    expect(p[1]).toMatchObject({ row: 2, len: 5 })
    expect(placeNote(emptyPattern(), 14, 1, 9)[14].len).toBe(2)
  })
  it('finds the note under a cell and removes it as a whole', () => {
    const p = placeNote(emptyPattern(), 3, 4, 3)
    expect(noteAt(p, 5, 4)).toBe(3)
    expect(noteAt(p, 6, 4)).toBeNull()
    expect(noteAt(p, 4, 3)).toBeNull()
    expect(removeNote(p, 3).every((s) => s.row === null)).toBe(true)
  })
  it('rewards a new pattern with four notes once', () => {
    let p = emptyPattern()
    for (const c of [0, 2, 4, 6]) p = placeNote(p, c, 1)
    const sig = signature(p, DEFAULT_KNOBS, 'saw')
    expect(countNotes(p)).toBe(4)
    expect(shouldReward(p, null, sig, -Infinity, 0, 0)).toBe(true)
    expect(shouldReward(p, sig, sig, -Infinity, 0, 0)).toBe(false)
    expect(shouldReward(removeNote(p, 6), null, sig, -Infinity, 0, 0)).toBe(false)
    expect(signature(p, DEFAULT_KNOBS, 'square')).not.toBe(sig)
  })
})
