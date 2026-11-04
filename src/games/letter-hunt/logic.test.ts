import { PRAISE_COUNT } from '../shared/praise'
import { beforeAll, describe, expect, it } from 'vitest'
import { loadLocale } from '../../core/i18n/i18n'
import { LETTERS, getLetter } from '../../content/letters'
import { createRng } from '../../core/random'
import { askSpeech, balloonSpeech, discoverSpeech, evaluateKey, hintSpeech, nextTarget, normalizeKey, successSpeech } from './logic'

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

describe('speech is always one whole-sentence clip', () => {
  const first = () => getLetter('M').examples[0]

  it('success is a separate praise clip followed by one "M wie Maus" sentence clip', () => {
    const ex = first()
    expect(successSpeech(ex, () => 0)).toEqual(['praise.1', `intro.${ex.word}`])
    expect(successSpeech(ex, () => 0.999)).toEqual([`praise.${PRAISE_COUNT}`, `intro.${ex.word}`])
  })

  it('discover is a single clip per example word', () => {
    const ex = first()
    expect(discoverSpeech(ex)).toEqual([`intro.${ex.word}`])
  })

  it('ask is one clip per target letter', () => {
    expect(askSpeech('A')).toEqual(['ask.A'])
    expect(askSpeech('A', true)).toEqual(['ask_small.A'])
  })

  it('the hint is three sentence clips: "Nicht ganz." + "Such das X." + "Schau, es leuchtet!"', () => {
    expect(hintSpeech('A', true)).toEqual(['hint.not_quite', 'seek.A', 'hint.glow'])
    expect(hintSpeech('A', false)).toEqual(['hint.not_quite', 'seek.A'])
  })

  it('the balloon message is three sentence clips ending with the new target', () => {
    expect(balloonSpeech('A')).toEqual(['balloon.gone', 'balloon.new', 'ask.A'])
  })
})
