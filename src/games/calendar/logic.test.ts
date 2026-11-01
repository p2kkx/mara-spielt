import { describe, expect, it } from 'vitest'
import { askSpeech, columnOf, daysInColumn, daysInMonth, monthGrid, parseToday, pickDay } from './logic'
import speech from '../../locales/de/speech.json'
import sentences from '../../locales/de/sentences.json'

describe('calendar', () => {
  it('knows the weekday of a day (Monday = 0)', () => {
    expect(columnOf(2026, 10, 1)).toBe(6) // 1 Nov 2026 is a Sunday
    expect(columnOf(2026, 9, 31)).toBe(5) // 31 Oct 2026 is a Saturday
  })
  it('counts days, also in February of a leap year', () => {
    expect(daysInMonth(2026, 10)).toBe(30)
    expect(daysInMonth(2024, 1)).toBe(29)
    expect(daysInMonth(2026, 1)).toBe(28)
  })
  it('builds a Monday-first grid with empty cells around the month', () => {
    const g = monthGrid(2026, 10)
    expect(g.every((r) => r.length === 7)).toBe(true)
    expect(g[0]).toEqual([null, null, null, null, null, null, 1])
    expect(g.flat().filter((d) => d !== null)).toHaveLength(30)
  })
  it('lists the days of a weekday column', () => {
    expect(daysInColumn(2026, 10, 6)).toEqual([1, 8, 15, 22, 29])
  })
  it('parses the date parameter and falls back to the device date', () => {
    expect(parseToday('2026-11-01')).toEqual({ year: 2026, month: 10, day: 1 })
    expect(parseToday(null, new Date(2025, 2, 9))).toEqual({ year: 2025, month: 2, day: 9 })
    expect(parseToday('nonsense', new Date(2025, 2, 9)).month).toBe(2)
  })
  it('picks another day than the previous', () => {
    for (let i = 0; i < 40; i++) expect(pickDay(2026, 10, Math.random, 7)).not.toBe(7)
  })
  it('has texts for all spoken sentences', () => {
    const t = speech as Record<string, string>
    for (let c = 0; c < 7; c++) expect(t[askSpeech('weekday', c)[0]]).toBeTruthy()
    expect(Object.keys(sentences.calnumbers)).toHaveLength(31)
    expect(t[askSpeech('today', 0)[0]]).toBeTruthy()
  })
})
