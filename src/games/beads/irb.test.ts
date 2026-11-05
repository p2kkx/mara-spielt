import { describe, expect, it } from 'vitest'
import { IrbError, parseIrb } from './irb'

const EXAMPLE = `IRB 1

[meta]
title = Mushroom
width = 5
height = 4
beads = 14
colors = 3

[palette]
# symbol  hex      count  name
A  #E02020  8  Red
B  #FFFFFF  2  White
C  #E8C39E  4  Skin

[grid]
.AAA.
ABABA
..C..
.CCC.
`

describe('IRB 1 reader', () => {
  it('reads the example from the format description', () => {
    const p = parseIrb(EXAMPLE)
    expect(p.meta.title).toBe('Mushroom')
    expect(p.palette).toEqual([
      { symbol: 'A', hex: '#e02020', name: 'Red' },
      { symbol: 'B', hex: '#ffffff', name: 'White' },
      { symbol: 'C', hex: '#e8c39e', name: 'Skin' },
    ])
    expect(p.grid).toEqual(['.AAA.', 'ABABA', '..C..', '.CCC.'])
    // the example in the format description itself says 14 beads and 8 x A, but its grid has 12 and 6
    expect(p.warnings).toEqual(['beads = 14, but the grid has 12', 'count of A is 8, but the grid has 6'])
  })
  it('accepts CRLF, a BOM, upper-case section names, unknown sections, spaces around lines and blank lines after the grid', () => {
    const text = '﻿' + EXAMPLE.replace('[grid]', '[x-hama]\nboard = 29x29\n\n[GRID]').replace(/\n/g, '\r\n') + '\r\n\r\n'
    expect(parseIrb(text.replace('ABABA', '  ABABA  ')).grid).toEqual(['.AAA.', 'ABABA', '..C..', '.CCC.'])
  })
  it('keeps multi-word colour names and splits meta at the first =', () => {
    const p = parseIrb(EXAMPLE.replace('C  #E8C39E  4  Skin', 'C  #E8C39E  4  Light skin tone').replace('title = Mushroom', 'title = a = b'))
    expect(p.palette[2].name).toBe('Light skin tone')
    expect(p.meta.title).toBe('a = b')
  })
  it('warns when derived values contradict the grid (the grid wins)', () => {
    const p = parseIrb(EXAMPLE.replace('beads = 14', 'beads = 12').replace('A  #E02020  8', 'A  #E02020  6').replace('width = 5', 'width = 6'))
    expect(p.warnings).toEqual(['width = 6, but the grid has 5'])
    expect(p.grid).toHaveLength(4)
  })
  it.each([
    ['another version', EXAMPLE.replace('IRB 1', 'IRB 2')],
    ['no palette', EXAMPLE.replace('[palette]', '[colours]')],
    ['no grid', EXAMPLE.replace('[grid]', '[pic]')],
    ['a two-letter symbol', EXAMPLE.replace('A  #E02020', 'AA  #E02020')],
    ['a bad colour', EXAMPLE.replace('#E02020', '#E0202')],
    ['a symbol twice', EXAMPLE.replace('C  #E8C39E', 'A  #E8C39E')],
    ['rows of different length', EXAMPLE.replace('..C..', '..C.')],
    ['an unknown symbol', EXAMPLE.replace('..C..', '..Z..')],
    ['a comment inside the grid', EXAMPLE.replace('..C..\n', '..C..\n# no\n')],
  ])('rejects %s', (_, text) => {
    expect(() => parseIrb(text)).toThrow(IrbError)
  })
})
