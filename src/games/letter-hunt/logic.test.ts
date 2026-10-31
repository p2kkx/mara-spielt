import { beforeAll, describe, expect, it } from 'vitest'
import { loadLocale } from '../../core/i18n/i18n'
import { LETTERS, getLetter } from '../../content/letters'
import { createRng } from '../../core/random'
import { discoverSpeech, evaluateKey, hintSpeech, nextTarget, normalizeKey, successSpeech } from './logic'

beforeAll(async () => { await loadLocale('de') })

const key = (k: string, repeat = false) => ({ key: k, repeat })

describe('evaluateKey', () => {
  it('accepts the right letter in either case', () => {
    expect(evaluateKey('A', key('a'))).toBe('correct')
    expect(evaluateKey('A', key('A'))).toBe('correct')
    expect(evaluateKey('Ä', key('ä'))).toBe('correct')
  })

  it('marks another letter as wrong', () => {
    expect(evaluateKey('A', key('b'))).toBe('wrong')
  })

  it('ignores auto-repeat', () => {
    expect(evaluateKey('A', key('a', true))).toBe('ignored')
  })

  it('ignores non-letter and modifier keys', () => {
    for (const k of ['Shift', 'CapsLock', 'AltGraph', 'Dead', 'Tab', 'F5', 'Escape', '1', ' ', 'ß', 'Backspace']) {
      expect(evaluateKey('A', key(k)), k).toBe('ignored')
    }
  })
})

describe('normalizeKey', () => {
  it('returns the uppercase letter or null', () => {
    expect(normalizeKey(key('m'))).toBe('M')
    expect(normalizeKey(key('ü'))).toBe('Ü')
    expect(normalizeKey(key('Dead'))).toBeNull()
  })
})

describe('nextTarget', () => {
  it('never repeats the previous letter and stays inside the pool', () => {
    const rng = createRng(3)
    let prev: string | undefined
    for (let i = 0; i < 200; i++) {
      const t = nextTarget(rng, prev)
      expect(t).not.toBe(prev)
      expect(LETTERS).toContain(t)
      prev = t
    }
    expect(['A', 'B']).toContain(nextTarget(rng, undefined, ['A', 'B']))
  })
})

describe('speech sequences', () => {
  it('successSpeech has praise, name, sound, example word', () => {
    const ex = getLetter('M').examples[0]
    const seq = successSpeech('M', ex, () => 0)
    expect(seq).toEqual(['praise.1', 'phrase.this_is_the', 'letter.M.name', 'letter.M.sound', 'phrase.as_in', `word.${ex.word}`])
  })

  it('omits the sound key when a letter has no sound', () => {
    const ex = getLetter('M').examples[0]
    const noSound = { ...getLetter('M'), sound: null }
    expect(successSpeech('M', ex, () => 0, noSound)).not.toContain('letter.M.sound')
  })

  it('discoverSpeech has no praise', () => {
    const ex = getLetter('M').examples[0]
    expect(discoverSpeech('M', ex)[0]).toBe('phrase.this_is_the')
  })

  it('hintSpeech names the pressed letter and points to the target', () => {
    expect(hintSpeech('A', 'M')).toEqual(['phrase.that_was', 'letter.M.name', 'phrase.find', 'letter.A.name', 'phrase.here_it_is'])
  })
})
