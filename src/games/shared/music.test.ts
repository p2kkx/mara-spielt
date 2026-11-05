import { describe, expect, it } from 'vitest'
import { NOTE_COLORS, NOTE_NAMES, degreeOfKey, midiFreq, noteName, scaleMidi } from './music'

describe('music helpers', () => {
  it('maps scale degrees to midi notes in C major', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map(scaleMidi)).toEqual([60, 62, 64, 65, 67, 69, 71, 72])
    expect(scaleMidi(11)).toBe(79) // G5
  })
  it('uses German note names with H', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map(noteName)).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'H', 'C'])
  })
  it('has one colour per pitch class', () => {
    expect(Object.keys(NOTE_COLORS).sort()).toEqual([...NOTE_NAMES].sort())
    expect(new Set(Object.values(NOTE_COLORS)).size).toBe(7)
  })
  it('converts midi to frequency', () => {
    expect(midiFreq(69)).toBeCloseTo(440)
    expect(midiFreq(60)).toBeCloseTo(261.63, 1)
  })
  it('reads the keys C D E F G A H in any case, nothing else', () => {
    expect(degreeOfKey('c')).toBe(0)
    expect(degreeOfKey('H')).toBe(6)
    expect(degreeOfKey('B')).toBeNull()
    expect(degreeOfKey('Enter')).toBeNull()
  })
})
