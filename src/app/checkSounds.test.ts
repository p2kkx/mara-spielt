import { describe, expect, it } from 'vitest'
import { buildReport, orderKeys, type Clip } from './checkSounds'

describe('orderKeys', () => {
  it('puts letters first (name before sound, alphabetical), other phrases next, words last', () => {
    const keys = ['word.Auto', 'praise.1', 'letter.B.sound', 'letter.A.sound', 'letter.A.name', 'phrase.find', 'letter.B.name', 'word.Apfel']
    expect(orderKeys(keys)).toEqual([
      'letter.A.name', 'letter.A.sound', 'letter.B.name', 'letter.B.sound',
      'phrase.find', 'praise.1', 'word.Apfel', 'word.Auto',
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
