import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/random'
import { LEVELS, MOTIFS, SCALE, levelDots, nextMotif, polygonLength, sampleDots, startSpeech, winSpeech } from './logic'

describe('motifs', () => {
  it('all have a closed outline with enough corners, inside the 0 to 100 drawing space', () => {
    expect(Object.keys(MOTIFS).length).toBeGreaterThanOrEqual(6)
    for (const [name, m] of Object.entries(MOTIFS)) {
      expect(m.outline.length, name).toBeGreaterThanOrEqual(8)
      for (const p of m.outline) {
        expect(p.x).toBeGreaterThanOrEqual(0)
        expect(p.x).toBeLessThanOrEqual(100)
        expect(p.y).toBeGreaterThanOrEqual(0)
        expect(p.y).toBeLessThanOrEqual(100)
      }
      expect(m.emoji).toMatch(/^[0-9A-F]+$/)
    }
  })
})

describe('sampleDots', () => {
  const square = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }]

  it('returns n dots, the first on the first corner', () => {
    const d = sampleDots(square, 8)
    expect(d).toHaveLength(8)
    expect(d[0]).toEqual({ x: 0, y: 0 })
  })

  it('spaces the dots evenly along the outline', () => {
    const d = sampleDots(square, 8) // perimeter 400, so a dot every 50
    expect(d[1]).toEqual({ x: 50, y: 0 })
    expect(d[2]).toEqual({ x: 100, y: 0 })
    expect(d[3].x).toBeCloseTo(100)
    expect(d[3].y).toBeCloseTo(50)
  })

  it('the outline length is the closed perimeter', () => {
    expect(polygonLength(square)).toBe(400)
  })
})

describe('levels and dots on the board', () => {
  it('level 1 has 10 large dots, level 2 has 12 smaller ones, levels 3 and 4 fit many dots; all at least 64 px wide', () => {
    expect(LEVELS.map((l) => l.dots)).toEqual([10, 12, undefined, undefined])
    expect(LEVELS[1].radius).toBeLessThan(LEVELS[0].radius)
    for (const l of LEVELS) expect(l.radius * 2).toBeGreaterThanOrEqual(64) // click targets are at least 64 px
  })

  it('dots of every motif and level stay inside the board and never touch each other', () => {
    for (const [name, m] of Object.entries(MOTIFS)) {
      LEVELS.forEach((level, li) => {
        const dots = levelDots(m, level)
        if (level.dots !== undefined) expect(dots).toHaveLength(level.dots)
        for (const d of dots) {
          expect(d.x - level.radius).toBeGreaterThanOrEqual(0)
          expect(d.x + level.radius).toBeLessThanOrEqual(1600)
          expect(d.y - level.radius).toBeGreaterThanOrEqual(130) // below the caption band
          expect(d.y + level.radius).toBeLessThanOrEqual(1000)
        }
        for (let a = 0; a < dots.length; a++)
          for (let b = a + 1; b < dots.length; b++)
            expect(Math.hypot(dots[a].x - dots[b].x, dots[a].y - dots[b].y), `${name} level ${li + 1} dots ${a},${b}`).toBeGreaterThanOrEqual(level.radius * 2 + 4)
      })
    }
    expect(SCALE).toBeGreaterThan(0)
  })
})

describe('levels with many dots', () => {
  it('level 3 has at least 12 dots and level 4 at least 16 on every motif, level 4 never fewer than level 3', () => {
    for (const [name, m] of Object.entries(MOTIFS)) {
      const a = levelDots(m, LEVELS[2]).length
      const b = levelDots(m, LEVELS[3]).length
      expect(a, `${name} level 3`).toBeGreaterThanOrEqual(12)
      expect(b, `${name} level 4`).toBeGreaterThanOrEqual(16)
      expect(b, name).toBeGreaterThanOrEqual(a)
    }
  })
  it('there are at least 12 motifs', () => expect(Object.keys(MOTIFS).length).toBeGreaterThanOrEqual(12))
})

describe('next motif and speech', () => {
  it('never repeats the previous motif', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const first = nextMotif(createRng(seed))
      expect(nextMotif(createRng(seed + 70), first)).not.toBe(first)
    }
  })

  it('builds speech keys (texts only until the audio is approved)', () => {
    expect(startSpeech()).toEqual(['pricking.start'])
    expect(winSpeech(() => 0)).toEqual(['praise.1'])
  })
})
