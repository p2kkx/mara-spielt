import { describe, expect, it } from 'vitest'
import { buildReport, orderKeys, type Clip } from './checkSounds'

describe('orderKeys', () => {
  it('groups sentence families, letters in alphabet order (Ä Ö Ü last), then intro/win by word, then the rest', () => {
    const keys = ['ui.back', 'win.Auto', 'intro.Apfel', 'hint.A', 'ask.Z', 'ask.Ä', 'ask.A', 'balloon.B', 'ask_small.A', 'win.Apfel']
    expect(orderKeys(keys)).toEqual([
      'ask.A', 'ask.Z', 'ask.Ä', 'ask_small.A', 'hint.A', 'balloon.B',
      'intro.Apfel', 'win.Apfel', 'win.Auto', 'ui.back',
    ])
  })
})

describe('buildReport', () => {
  const clips: Clip[] = [
    { id: 'a', url: 'a.ogg', text: 'Eins' },
    { id: 'b', url: 'b.ogg', text: 'Zwei' },
    { id: 'c', url: 'c.ogg', text: 'Drei' },
  ]

  it('lists bad clips with their text, good clips and unrated ones', () => {
    const r = buildReport('default', clips, { a: 'j', b: 'n' })
    expect(r).toContain('BAD 1')
    expect(r).toContain('b | Zwei')
    expect(r).toContain('GOOD 1')
    expect(r).toMatch(/GOOD 1\na\n/)
    expect(r).toContain('UNRATED 1')
    expect(r).toMatch(/UNRATED 1\nc/)
    expect(r.split('\n')[0]).toContain('set: default')
  })

  it('handles an empty rating set', () => {
    const r = buildReport('lab', clips, {})
    expect(r).toContain('BAD 0')
    expect(r).toContain('GOOD 0')
    expect(r).toContain('UNRATED 3')
  })
})
