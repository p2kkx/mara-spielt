import { describe, expect, it } from 'vitest'
import { LEVELS, columnOf, daysInColumn, daysInMonth, makeQuestion, monthGrid, parseToday } from './logic'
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
  it('asks every question of every level with a text, a valid answer and no immediate repeat', () => {
    const t = { ...(speech as Record<string, string>) }
    for (const today of [{ year: 2026, month: 10, day: 1 }, { year: 2026, month: 10, day: 30 }, { year: 2024, month: 1, day: 15 }]) {
      const dim = daysInMonth(today.year, today.month)
      for (let level = 1; level <= LEVELS.length; level++) {
        let prev: string | undefined
        for (let i = 0; i < 150; i++) {
          const q = makeQuestion(level, today, Math.random, prev)
          expect(q.id).not.toBe(prev)
          prev = q.id
          expect(q.wanted.length).toBeGreaterThan(0)
          if (q.header) expect(q.wanted[0]).toBeGreaterThanOrEqual(0)
          else for (const d of q.wanted) { expect(d).toBeGreaterThanOrEqual(1); expect(d).toBeLessThanOrEqual(dim) }
          for (const k of q.ask) expect(t[k] ?? (sentenceText(k)), k).toBeTruthy()
        }
      }
    }
  })
  it('never asks for yesterday on the 1st or tomorrow on the last day', () => {
    for (let i = 0; i < 200; i++) {
      expect(makeQuestion(2, { year: 2026, month: 10, day: 1 }, Math.random).kind).not.toBe('yesterday')
      expect(makeQuestion(2, { year: 2026, month: 10, day: 30 }, Math.random).kind).not.toBe('tomorrow')
    }
  })
  it('has sentence templates and ordinals for the day questions', () => {
    expect(Object.keys(sentences.calnumbers)).toHaveLength(31)
    for (const f of ['calask', 'calafter', 'calbefore', 'calwd', 'calweek', 'calweekbefore', 'calbetween', 'calrange']) expect(sentences.templates[f as 'calask'], f).toContain('{name}')
    expect(sentences.calnumbers['10' as '1']).toBe('zehnten')
  })
  it('has many kinds of questions per level', () => {
    expect(LEVELS[0].kinds.length).toBeGreaterThanOrEqual(6)
    expect(LEVELS[1].kinds.length).toBeGreaterThanOrEqual(14)
    expect(LEVELS[2].kinds.length).toBeGreaterThanOrEqual(14)
    const seen = new Set<string>()
    for (let i = 0; i < 2000; i++) seen.add(makeQuestion(2, { year: 2026, month: 10, day: 15 }, Math.random).kind)
    expect(seen.size).toBeGreaterThanOrEqual(14)
  })
  it('a range, a weekend and a week row ask for several days', () => {
    const today = { year: 2026, month: 10, day: 15 }
    const wanted = (kind: string) => { for (let i = 0; i < 3000; i++) { const q = makeQuestion(i % 2 ? 2 : 3, today, Math.random); if (q.kind === kind) return q.wanted } return [] }
    expect(wanted('range')).toHaveLength(3)
    expect(wanted('weekend')).toEqual([1, 7, 8, 14, 15, 21, 22, 28, 29])
    expect(wanted('row').length).toBeGreaterThan(0)
  })
  it('the 2nd Tuesday of November 2026 is the 10th', () => {
    expect(daysInColumn(2026, 10, 1)[1]).toBe(10)
  })
})

/** Day-number sentences come from the templates, not from speech.json. */
function sentenceText(key: string): string | undefined {
  const m = key.match(/^(calask|calafter|calbefore|calwd|calweek|calweekbefore|calbetween|calrange)\.(\d+)$/)
  if (!m) return undefined
  const day = Number(m[2])
  const names = sentences.calnumbers as Record<string, string>
  return sentences.templates[m[1] as 'calask'].replace('{name}', names[day]).replace('{name2}', names[day + 2] ?? '')
}
