import { describe, expect, it } from 'vitest'
import { LEVELS, angleFromPoint, askSpeech, digital, handAngles, dialHour, hintSpeech, matches, randomTime, snapHour, snapMinute, startTime, turn } from './logic'
import speech from '../../locales/de/speech.json'

describe('clock', () => {
  it('computes hand angles', () => {
    expect(handAngles({ h: 3, m: 0 })).toEqual({ hour: 90, minute: 0 })
    expect(handAngles({ h: 12, m: 30 })).toEqual({ hour: 15, minute: 180 })
  })
  it('reads angles from pointer positions', () => {
    expect(angleFromPoint(0, 0, 0, -10)).toBeCloseTo(0)
    expect(angleFromPoint(0, 0, 10, 0)).toBeCloseTo(90)
    expect(angleFromPoint(0, 0, 0, 10)).toBeCloseTo(180)
    expect(angleFromPoint(0, 0, -10, 0)).toBeCloseTo(270)
  })
  it('snaps the hour, also when the long hand is at half past', () => {
    expect(snapHour(0, 0)).toBe(12)
    expect(snapHour(92, 0)).toBe(3)
    expect(snapHour(105, 30)).toBe(3) // 3:30 → 105°
    expect(snapHour(359, 0)).toBe(12)
  })
  it('snaps the minute to the allowed positions', () => {
    expect(snapMinute(10, [0, 30])).toBe(0)
    expect(snapMinute(170, [0, 30])).toBe(30)
    expect(snapMinute(355, [0, 15, 30, 45])).toBe(0)
    expect(snapMinute(100, [0, 15, 30, 45])).toBe(15)
  })
  it('turns hands one step and wraps', () => {
    expect(turn({ h: 12, m: 0 }, 'hour', 1, [0])).toEqual({ h: 1, m: 0 })
    expect(turn({ h: 1, m: 0 }, 'hour', -1, [0])).toEqual({ h: 12, m: 0 })
    expect(turn({ h: 5, m: 45 }, 'minute', 1, [0, 15, 30, 45])).toEqual({ h: 5, m: 0 })
    expect(turn({ h: 5, m: 0 }, 'minute', -1, [0, 30])).toEqual({ h: 5, m: 30 })
  })
  it('picks targets of the level and never the previous one', () => {
    for (let i = 0; i < 50; i++) {
      const t = randomTime(1, Math.random, { h: 3, m: 0 })
      expect(t.m).toBe(0)
      expect(t.h).not.toBe(3)
      expect(LEVELS[2].minutes).toContain(randomTime(3, Math.random).m)
    }
  })
  it('starts at another time than the target', () => {
    for (let h = 1; h <= 12; h++) for (const r of [0, 0.5, 0.99]) expect(startTime({ h, m: 0 }, () => r).h).not.toBe(h)
  })
  it('has a spoken sentence for every time of every level', () => {
    const texts = speech as Record<string, string>
    for (let level = 1; level <= LEVELS.length; level++)
      for (let i = 0; i < 100; i++) for (const k of askSpeech(randomTime(level, Math.random))) expect(texts[k], k).toBeTruthy()
    expect(texts['clock.ask.3.30']).toBe('Stell die Uhr auf halb vier.')
    expect(texts['clock.ask.12.30']).toBe('Stell die Uhr auf halb eins.')
    expect(texts['clock.ask.3.45']).toBe('Stell die Uhr auf Viertel vor vier.')
    expect(texts['clock.ask.1.0']).toBe('Stell die Uhr auf ein Uhr.')
  })
  it('level 4 covers the whole day, but never 24:30', () => {
    const seen = new Set<number>()
    for (let i = 0; i < 400; i++) {
      const t = randomTime(4, Math.random)
      seen.add(t.h)
      expect(t.h).toBeGreaterThanOrEqual(1)
      expect(t.h).toBeLessThanOrEqual(24)
      expect(t.h === 24 && t.m !== 0).toBe(false)
    }
    expect([...seen].some((h) => h > 12)).toBe(true)
    expect([...seen].some((h) => h <= 12)).toBe(true)
  })
  it('shows a 24-hour target on the 12-hour dial', () => {
    expect(dialHour(19)).toBe(7)
    expect(dialHour(24)).toBe(12)
    expect(dialHour(12)).toBe(12)
    expect(dialHour(13)).toBe(1)
    expect(matches({ h: 7, m: 0 }, { h: 19, m: 0 })).toBe(true)
    expect(matches({ h: 12, m: 0 }, { h: 24, m: 0 })).toBe(true)
    expect(matches({ h: 7, m: 30 }, { h: 19, m: 0 })).toBe(false)
    for (let h = 1; h <= 12; h++) expect(startTime({ h: h + 12, m: 0 }, () => 0.3).h).not.toBe(h)
  })
  it('tells afternoon targets apart in the hint when the hour is wrong', () => {
    const texts = speech as Record<string, string>
    expect(hintSpeech({ h: 3, m: 0 }, { h: 19, m: 0 })[1]).toBe('clock.tip.19.0')
    expect(texts['clock.tip.19.0']).toBe('Das ist sieben Uhr abends.')
    expect(texts['clock.tip.15.30']).toBe('Das ist halb vier nachmittags.')
    expect(hintSpeech({ h: 7, m: 0 }, { h: 19, m: 30 })[1]).toBe('clock.hint.minute')
    for (let i = 0; i < 300; i++) {
      const t = randomTime(4, Math.random)
      for (const k of hintSpeech({ h: dialHour(t.h) % 12 + 1, m: 0 }, t)) expect(texts[k], k).toBeTruthy()
    }
  })
  it('formats digital time and picks the hint', () => {
    expect(digital({ h: 3, m: 5 })).toBe('3:05')
    expect(hintSpeech({ h: 2, m: 0 }, { h: 3, m: 0 })[1]).toBe('clock.hint.hour')
    expect(hintSpeech({ h: 3, m: 0 }, { h: 3, m: 30 })[1]).toBe('clock.hint.minute')
  })
})
