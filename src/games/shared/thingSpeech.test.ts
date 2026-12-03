import { describe, expect, it } from 'vitest'
import speech from '../../locales/de/speech.json'
import sentences from '../../locales/de/sentences.json'
import words from '../../locales/de/words.json'
import bigTemplates from '../beads/templates.generated.json'
import { TEMPLATES } from '../beads/logic'
import { ALL_MOTIFS } from '../pricking/logic'
import { thingKey } from './thingSpeech'

/** Does a clip exist for this key (hand-written phrase or generated from the sentence data)? */
function known(key: string): boolean {
  if ((speech as Record<string, string>)[key]) return true
  const [a, b, c] = key.split('.')
  if (a === 'thing' && b === 'letter') return c in words
  if (a === 'thing' && b === 'time') return `${c}.${key.split('.')[3]}` in sentences.times
  if (a === 'numwin') return b in sentences.numbers
  return false
}

describe('naming a finished picture', () => {
  it('maps names to clip keys', () => {
    expect(thingKey('fish')).toBe('thing.fish')
    expect(thingKey('sun2')).toBe('thing.sun')
    expect(thingKey('glyph-A')).toBe('thing.letter.A')
    expect(thingKey('letter-A')).toBe('thing.letter.A')
    expect(thingKey('glyph-7')).toBe('numwin.7')
    expect(thingKey('digit-7')).toBe('numwin.7')
    expect(thingKey('clock-1-30')).toBe('thing.time.1.30')
    expect(thingKey('digital-9:15')).toBe('thing.time.9.15')
  })
  it('every built-in bead template and every pricking motif has a spoken name', () => {
    void bigTemplates
    // imported .irb patterns carry whatever title their file has; the game says only the praise for them
    const names = [...new Set(Object.values(TEMPLATES).flat().filter((t) => t.kind !== 'imported').map((t) => t.name)), ...Object.keys(ALL_MOTIFS)]
    for (const n of names.filter((n) => thingKey(n) !== null)) expect(known(thingKey(n)!), `${n} -> ${thingKey(n)}`).toBe(true)
  })
  it('says the time like the child will read it', () => {
    expect(sentences.times['1.30']).toEqual(['1 Uhr 30!', 'Ein Uhr dreißig!'])
    expect(sentences.times['3.0']).toEqual(['3 Uhr!', 'Drei Uhr!'])
  })
})
