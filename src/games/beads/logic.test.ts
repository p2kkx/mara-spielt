import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/random'
import { clockTemplate, glyphTemplate } from './glyphs'
import { COLORS, LEVELS, TEMPLATES, beadCount, isValidBoard, cellsToFill, emptyBoard, isComplete, findMistake, nextTemplate, templateByName, place, progress, startSpeech, winSpeech } from './logic'

describe('levels and templates', () => {
  it('boards grow from 8x8 to 20x20; levels 3 and 6 are free, the others use templates', () => {
    expect(LEVELS.map((l) => l.size)).toEqual([8, 12, 12, 16, 20, 20])
    expect(LEVELS.map((l) => l.template)).toEqual([true, true, false, true, true, false])
  })

  it('there are plenty of templates, and the big boards have many beads to place', () => {
    expect(TEMPLATES[1].length).toBeGreaterThanOrEqual(10)
    expect(TEMPLATES[2].length).toBeGreaterThanOrEqual(12)
    expect(TEMPLATES[4].length).toBeGreaterThanOrEqual(15)
    expect(TEMPLATES[5].length).toBeGreaterThanOrEqual(15)
    for (const t of TEMPLATES[5].filter((t) => !t.kind)) expect(cellsToFill(t).length, t.name).toBeGreaterThan(90)
    for (const t of TEMPLATES[4].filter((t) => !t.kind)) expect(cellsToFill(t).length, t.name).toBeGreaterThan(60)
  })

  it('every template fits its board, uses only known colour codes and has beads to place', () => {
    for (const [i, level] of LEVELS.entries()) {
      if (!level.template) continue
      const list = TEMPLATES[i + 1]
      expect(list.length).toBeGreaterThanOrEqual(2)
      for (const t of list.filter((t) => t.kind !== 'imported')) { // imported patterns: own sizes and colours, tested below
        expect(t.rows, t.name).toHaveLength(level.size)
        for (const row of t.rows) {
          expect(row).toHaveLength(level.size)
          for (const c of row) expect(c === '.' || c in COLORS, `${t.name}: ${c}`).toBe(true)
        }
        expect(cellsToFill(t).length, t.name).toBeGreaterThan(8)
      }
    }
  })

  it('has 24 bead colours including pink and the Elsa blue', () => {
    expect(Object.keys(COLORS)).toHaveLength(24)
    expect(Object.values(COLORS)).toContain('#ff5fa2')
    expect(Object.values(COLORS)).toContain('#5ec8f2')
  })
})

describe('placing beads', () => {
  it('places a bead on an empty peg', () => {
    const b = place(emptyBoard(4), 1, 2, 'P')
    expect(b[2][1]).toBe('P')
  })

  it('clicking a bead of the same colour takes it off again', () => {
    const b = place(place(emptyBoard(4), 1, 2, 'P'), 1, 2, 'P')
    expect(b[2][1]).toBeNull()
  })

  it('clicking a bead with another colour replaces it', () => {
    expect(place(place(emptyBoard(4), 0, 0, 'P'), 0, 0, 'B')[0][0]).toBe('B')
  })

  it('does not change the original board and ignores pegs outside the board', () => {
    const b = emptyBoard(3)
    place(b, 0, 0, 'P')
    expect(b[0][0]).toBeNull()
    expect(place(b, 5, 5, 'P')).toEqual(b)
  })

  it('counts the beads', () => {
    expect(beadCount(place(place(emptyBoard(4), 0, 0, 'P'), 1, 1, 'B'))).toBe(2)
  })
})

describe('copying a template', () => {
  const t = { name: 'x', rows: ['R.', '.B'] }

  it('lists the pegs to fill with their colour', () => {
    expect(cellsToFill(t)).toEqual([{ x: 0, y: 0, color: 'R' }, { x: 1, y: 1, color: 'B' }])
  })

  it('measures the progress by the right beads on the right pegs', () => {
    let b = emptyBoard(2)
    expect(progress(b, t)).toEqual({ right: 0, total: 2 })
    b = place(b, 0, 0, 'R')
    b = place(b, 1, 1, 'P') // wrong colour
    expect(progress(b, t)).toEqual({ right: 1, total: 2 })
    expect(isComplete(b, t)).toBe(false)
    b = place(b, 1, 1, 'B')
    expect(isComplete(b, t)).toBe(true)
  })

  it('a bead where the template has none stops a finished copy', () => {
    let b = place(place(emptyBoard(2), 0, 0, 'R'), 1, 1, 'B')
    b = place(b, 1, 0, 'Y')
    expect(isComplete(b, t)).toBe(false)
    b = place(b, 1, 0, 'Y') // the same colour again takes it off
    expect(isComplete(b, t)).toBe(true)
  })

  it('the help finds a wrong colour first, then a bead in the wrong place, then a missing bead', () => {
    let b = emptyBoard(2)
    expect(findMistake(b, t)).toEqual({ x: 0, y: 0, kind: 'missing' })
    b = place(b, 1, 0, 'Y')
    expect(findMistake(b, t)).toEqual({ x: 1, y: 0, kind: 'place' })
    b = place(b, 1, 1, 'P')
    expect(findMistake(b, t)).toEqual({ x: 1, y: 1, kind: 'color' })
    b = place(place(place(emptyBoard(2), 0, 0, 'R'), 1, 1, 'B'), 0, 0, 'R')
    b = place(b, 0, 0, 'R')
    expect(findMistake(b, t)).toBeNull()
  })
})

describe('opening a template by name', () => {
  it('a template is found by its name, an unknown or missing name picks nothing', () => {
    expect(templateByName(1, TEMPLATES[1][3].name)).toBe(3)
    expect(templateByName(1, null)).toBeNull()
    expect(templateByName(1, 'no such picture')).toBeNull()
  })
  it('the imported pink face is among the big templates', () => {
    expect(TEMPLATES[5].some((t) => t.name === 'pink face' && t.kind === 'imported')).toBe(true)
  })
})

describe('next template and speech', () => {
  it('never repeats the previous template', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const first = nextTemplate(1, createRng(seed))
      expect(nextTemplate(1, createRng(seed + 90), first)).not.toBe(first)
    }
  })

  it('builds speech keys (texts only until the audio is approved)', () => {
    expect(startSpeech(1)).toEqual(['beads.start'])
    expect(startSpeech(3)).toEqual(['beads.free'])
    expect(winSpeech(() => 0)).toEqual(['praise.1'])
  })
})

describe('letters, digits and times as templates', () => {
  it('every board with templates offers letters, digits and (from level 2) clocks', () => {
    for (const level of [1, 2, 4, 5]) {
      const names = TEMPLATES[level].map((t) => t.name)
      for (const ch of 'AJSZ0589') expect(names).toContain(`glyph-${ch}`)
    }
    for (const level of [2, 4, 5]) expect(TEMPLATES[level].some((t) => t.kind === 'time')).toBe(true)
    expect(TEMPLATES[5].some((t) => t.name === 'digital-3:00')).toBe(true)
    expect(TEMPLATES[1].some((t) => t.kind === 'time')).toBe(false)
  })
  it('draws every glyph recognisably: the same glyph has the same shape at every scale', () => {
    const a8 = glyphTemplate('T', 8).rows.join('\n')
    expect(a8).toContain('TTTTT'.replace(/T/g, glyphTemplate('T', 8).rows[0].replace(/\./g, '')[0]))
    expect(glyphTemplate('I', 20).rows.filter((r) => /[^.]/.test(r))).toHaveLength(14) // 7 rows scaled by 2
    expect(glyphTemplate('I', 8).rows.filter((r) => /[^.]/.test(r))).toHaveLength(7)
  })
  it('clock hands point the right way', () => {
    const rows = clockTemplate(16, 3, 0).rows
    const mid = rows[8] // the hour hand points right at 3:00
    expect(mid.slice(9, 12)).toMatch(/R/)
    expect(rows[3].includes('V')).toBe(true) // the minute hand points up
  })
  it('picks a kind first so that pictures are not drowned by glyphs', () => {
    const kinds = new Set<string>()
    for (let seed = 1; seed < 80; seed++) kinds.add(TEMPLATES[2][nextTemplate(2, createRng(seed))].kind ?? 'picture')
    expect(kinds).toEqual(new Set(['picture', 'glyph', 'time', 'imported']))
  })
})

describe('saved boards', () => {
  it('are only accepted with the right shape and known colours', () => {
    const ok = place(emptyBoard(8), 1, 2, Object.keys(COLORS)[0])
    expect(isValidBoard(ok, 8)).toBe(true)
    expect(isValidBoard(emptyBoard(8), 10)).toBe(false)
    expect(isValidBoard([...ok.slice(0, 7), ok[7].slice(0, 5)], 8)).toBe(false) // a short row
    expect(isValidBoard(ok.map((r, y) => (y === 0 ? r.map(() => 'nope') : r)), 8)).toBe(false)
    expect(isValidBoard(null, 8)).toBe(false)
    expect(isValidBoard('x', 8)).toBe(false)
  })
})

describe('imported .irb patterns', async () => {
  const { IMPORTED, PALETTE_SIZE, boardSize, fitRows, paletteFor } = await import('./logic')
  it('loads every file from src/content/beads into the big template levels', () => {
    expect(IMPORTED.length).toBeGreaterThanOrEqual(4)
    for (const t of IMPORTED) {
      expect(TEMPLATES[2]).toContain(t)
      expect(TEMPLATES[5]).toContain(t)
      expect(TEMPLATES[4]).not.toContain(t)
    }
  })
  it('the board grows to the pattern, and the pattern sits in its middle', () => {
    const t = IMPORTED.find((x) => x.rows.length === 26 && x.rows[0].length === 17)!
    expect(boardSize(5, t)).toBe(26)
    expect(boardSize(5, null)).toBe(20)
    const rows = fitRows(t.rows, 26)
    expect(rows).toHaveLength(26)
    expect(rows.every((r) => r.length === 26)).toBe(true)
    expect(rows[0]).toBe('....' + t.rows[0] + '.....')
    expect(cellsToFill({ ...t, rows }).length).toBe(cellsToFill(t).length)
  })
  it('all pattern colours are in the palette, filled up with standard colours to a full palette', () => {
    for (const t of IMPORTED) {
      const pal = paletteFor(t)
      for (const [sym, hex] of Object.entries(t.palette!)) expect(pal[sym]).toBe(hex)
      const own = Object.keys(t.palette!).length
      expect(Object.keys(pal).length).toBeGreaterThan(own) // filled up ...
      expect(Object.keys(pal).length).toBeLessThanOrEqual(Math.max(PALETTE_SIZE, own)) // ... at most to a full palette
      for (const row of t.rows) for (const c of row) if (c !== '.') expect(pal[c], c).toBeTruthy()
    }
  })
  it('a pattern keeps all its colours, even more than the palette holds', () => {
    const palette = Object.fromEntries('ABCDEFGHIJKLMNO'.split('').map((s, i) => [s, `#${(i * 16).toString(16).padStart(2, '0')}2040`]))
    const pal = paletteFor({ name: 'x', rows: ['A'], kind: 'imported', palette })
    for (const s of Object.keys(palette)) expect(pal[s]).toBe(palette[s])
    const many = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [String.fromCharCode(65 + (i % 26)) + (i >= 26 ? 'x' : ''), `#${(i * 8).toString(16).padStart(2, '0')}3060`]))
    expect(Object.keys(paletteFor({ name: 'y', rows: ['A'], kind: 'imported', palette: many })).length).toBe(30)
  })
})
