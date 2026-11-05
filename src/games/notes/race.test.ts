import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/random'
import { formatTime, isRecords, nextRaceTune, recordRun } from './race'

describe('note race', () => {
  it('never plays the same tune twice in a row', () => {
    const rng = createRng(1)
    let prev: string | undefined
    for (let i = 0; i < 30; i++) {
      const t = nextRaceTune(rng, prev)
      expect(t.id).not.toBe(prev)
      expect(t.notes.every((n) => n >= 0 && n <= 7)).toBe(true) // all on the eight piano keys
      prev = t.id
    }
  })
  it('shows the time in seconds with one decimal', () => {
    expect(formatTime(12345)).toBe('12,3 s')
    expect(formatTime(900)).toBe('0,9 s')
  })
  it('keeps the best time per tune', () => {
    let r = recordRun({}, 'jakob', 20000)
    expect(r.isRecord).toBe(true)
    r = recordRun(r.records, 'jakob', 25000)
    expect(r).toEqual({ records: { jakob: 20000 }, isRecord: false })
    r = recordRun(r.records, 'jakob', 15000)
    expect(r.records.jakob).toBe(15000)
    expect(r.isRecord).toBe(true)
  })
  it('only trusts saved records that are numbers', () => {
    expect(isRecords({ jakob: 1200 })).toBe(true)
    expect(isRecords({ jakob: 'x' })).toBe(false)
    expect(isRecords(null)).toBe(false)
  })
})
