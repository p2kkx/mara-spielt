import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/random'
import { beforeAll } from 'vitest'
import { loadLocale } from '../../core/i18n/i18n'
import { clockStrokes } from './glyphs'
import { ALL_MOTIFS, LEVELS, MOTIFS, SCALE, emojiOf, levelDots, motifKind, nextMotif, pictureMotifs, polygonLength, sampleDots, sampleOpen, startSpeech, strokesOf, winSpeech } from './logic'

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
  it('level 1 has 10 large dots, level 2 has 12 smaller ones, levels 3 to 5 fit many dots with ever smaller dots, none under 40 px wide', () => {
    expect(LEVELS.map((l) => l.dots)).toEqual([10, 12, undefined, undefined, undefined])
    expect(LEVELS[1].radius).toBeLessThan(LEVELS[0].radius)
    LEVELS.forEach((l, i) => { if (i) expect(l.radius).toBeLessThanOrEqual(LEVELS[i - 1].radius) }) // the harder, the smaller
    for (const l of LEVELS) expect(l.radius * 2).toBeGreaterThanOrEqual(40) // click targets are at least 40 px (owner's wish: small dots on hard levels)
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

describe('letters, digits and clocks', () => {
  beforeAll(async () => { await loadLocale('de') })

  it('has 29 letters (with Ä, Ö, Ü), 10 digits and 24 clock times next to the shapes', () => {
    const names = Object.keys(ALL_MOTIFS)
    expect(names.filter((n) => n.startsWith('letter-'))).toHaveLength(29)
    expect(names.filter((n) => n.startsWith('digit-'))).toHaveLength(10)
    expect(names.filter((n) => n.startsWith('clock-'))).toHaveLength(24)
    expect(motifKind('clock-3-30')).toBe('clock')
    expect(motifKind('star')).toBe('shape')
  })

  it('keeps every stroke inside the drawing space and gives every motif a picture', () => {
    for (const [name, m] of Object.entries(ALL_MOTIFS)) {
      for (const s of strokesOf(m)) for (const q of s.pts) {
        expect(q.x, name).toBeGreaterThanOrEqual(0); expect(q.x, name).toBeLessThanOrEqual(100)
        expect(q.y, name).toBeGreaterThanOrEqual(0); expect(q.y, name).toBeLessThanOrEqual(100)
      }
      if (!name.startsWith('pic-')) expect(emojiOf(m), name).toMatch(/^[0-9A-F-]+$/) // outline pictures fill themselves in instead
    }
  })

  it('every motif has enough dots on every level and the dots never touch', () => {
    for (const [name, m] of Object.entries(ALL_MOTIFS)) {
      for (const [i, level] of LEVELS.entries()) {
        const dots = levelDots(m, level)
        expect(dots.length, `${name} level ${i + 1}`).toBeGreaterThanOrEqual(5)
        for (let a = 0; a < dots.length; a++) for (let b = a + 1; b < dots.length; b++)
          expect(Math.hypot(dots[a].x - dots[b].x, dots[a].y - dots[b].y), `${name} level ${i + 1} dots ${a},${b}`).toBeGreaterThanOrEqual(level.radius * 2)
      }
    }
  })

  it('samples open lines including both ends', () => {
    const d = sampleOpen([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }], 5)
    expect(d[0]).toEqual({ x: 0, y: 0 })
    expect(d[4]).toEqual({ x: 10, y: 10 })
    expect(d[2]).toEqual({ x: 10, y: 0 })
  })

  it('the clock hands show the time', () => {
    const [, minute, hour] = clockStrokes(3, 0)
    expect(hour.pts[1].x).toBeGreaterThan(60) // 3 o'clock: the short hand points right
    expect(Math.abs(minute.pts[1].x - 50)).toBeLessThan(0.001) // the long hand points up
  })
})

describe('outline pictures', () => {
  // a small made-up picture in the format of src/content/pricking-pictures.json: a truck body with one window
  const data = {
    'pic-vehicle-01-truck': {
      strokes: [
        { closed: true, pts: [[8, 70], [8, 40], [60, 40], [60, 20], [92, 45], [92, 70], [75, 70], [70, 80], [58, 80], [53, 70], [30, 70], [25, 80], [13, 80], [8, 70]] },
        { closed: true, pts: [[66, 34], [80, 46], [66, 46]] },
      ],
    },
  }
  const motifs = pictureMotifs(data)

  it('become motifs with strokes and no emoji, and count as their own kind', () => {
    const m = motifs['pic-vehicle-01-truck']
    expect(strokesOf(m)).toHaveLength(2)
    expect(emojiOf(m)).toBe('')
    expect(motifKind('pic-vehicle-01-truck')).toBe('picture')
    expect(motifKind('star')).toBe('shape')
  })

  it('get dots on every stroke in all four levels, never touching', () => {
    for (const spec of LEVELS) {
      const dots = levelDots(motifs['pic-vehicle-01-truck'], spec)
      expect(dots.length).toBeGreaterThanOrEqual(6) // at least three per closed stroke
      for (let i = 0; i < dots.length; i++) for (let j = i + 1; j < dots.length; j++) {
        expect(Math.hypot(dots[i].x - dots[j].x, dots[i].y - dots[j].y)).toBeGreaterThanOrEqual(spec.radius * 2 + 6 - 0.001)
      }
    }
  })

  it('are named by praise only: there is no clip for their name', () => {
    const keys = winSpeech(createRng(1), 'pic-vehicle-01-truck')
    expect(keys).toHaveLength(1)
    expect(keys[0]).toMatch(/^praise\./)
  })

  it('whatever pictures are installed, each has a closed outline inside the drawing space', () => {
    for (const [name, m] of Object.entries(ALL_MOTIFS).filter(([n]) => n.startsWith('pic-'))) {
      expect(strokesOf(m)[0].pts.length, name).toBeGreaterThanOrEqual(8)
      for (const st of strokesOf(m)) for (const p of st.pts) {
        expect(p.x, name).toBeGreaterThanOrEqual(0); expect(p.x, name).toBeLessThanOrEqual(100)
        expect(p.y, name).toBeGreaterThanOrEqual(0); expect(p.y, name).toBeLessThanOrEqual(100)
      }
    }
  })
})
