import { beforeAll, describe, expect, it } from 'vitest'
import { getLetter } from '../../content/letters'
import { loadLocale } from '../../core/i18n/i18n'
import { createRng } from '../../core/random'
import { LEVELS, askSpeech, buildRound, hintSpeech, sayWord, winSpeech } from './logic'

beforeAll(async () => { await loadLocale('de') })

describe('buildRound', () => {
  it('has 2, 3 and 4 pictures for the three levels', () => {
    expect(LEVELS.map((l) => l.options)).toEqual([2, 3, 4])
  })

  it('has exactly one picture that starts with the asked letter, all pictures and first letters differ', () => {
    for (let level = 1; level <= LEVELS.length; level++) {
      for (let seed = 1; seed <= 80; seed++) {
        const r = buildRound(level, createRng(seed))
        expect(r.options).toHaveLength(LEVELS[level - 1].options)
        const starts = r.options.map((o) => o.word[0].toUpperCase())
        expect(starts.filter((s) => s === r.letter)).toHaveLength(1)
        expect(new Set(starts).size).toBe(starts.length)
        expect(new Set(r.options.map((o) => o.image)).size).toBe(r.options.length)
        expect(r.options.filter((o) => o.correct)).toHaveLength(1)
        expect(r.options.find((o) => o.correct)!.word[0].toUpperCase()).toBe(r.letter)
      }
    }
  })

  it('only asks for letters whose plain sound is easy to hear (several example words)', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const r = buildRound(1, createRng(seed))
      expect(getLetter(r.letter).examples.length).toBeGreaterThanOrEqual(3)
    }
  })

  it('does not ask for the same letter twice in a row', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const first = buildRound(2, createRng(seed))
      expect(buildRound(2, createRng(seed + 1000), first.letter).letter).not.toBe(first.letter)
    }
  })
})

describe('speech keys (one clip per sentence)', () => {
  it('builds the keys the generator renders', () => {
    expect(askSpeech('M')).toEqual(['anlaut.M'])
    expect(sayWord('Maus')).toEqual(['say.Maus'])
    expect(hintSpeech('M')).toEqual(['hint.not_quite', 'anlaut.M'])
    expect(winSpeech('Maus', () => 0)).toEqual(['praise.1', 'intro.Maus'])
  })
})
