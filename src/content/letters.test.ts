import { describe, expect, it } from 'vitest'
import { LETTERS, getLetter, pickExample } from './letters'
import images from '../locales/de/images.json'
import { loadLocale } from '../core/i18n/i18n'
import { beforeAll } from 'vitest'

beforeAll(async () => { await loadLocale('de') })

const FEW = ['C', 'Q', 'X', 'Y', 'Ä', 'Ö', 'Ü'] // hard to picture: >= 1 example
const MIN_I = 2

describe('letter content (de)', () => {
  it('covers A-Z plus Ä Ö Ü and no ß', () => {
    expect(LETTERS).toHaveLength(29)
    expect(LETTERS).not.toContain('ß')
    for (const l of 'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ') expect(LETTERS).toContain(l)
  })

  it('has enough examples per letter', () => {
    for (const l of LETTERS) {
      const min = FEW.includes(l) ? 1 : l === 'I' ? MIN_I : 3
      expect(getLetter(l).examples.length, `examples for ${l}`).toBeGreaterThanOrEqual(min)
    }
  })

  it('every word starts with its letter', () => {
    for (const l of LETTERS)
      for (const ex of getLetter(l).examples)
        expect(ex.word[0].toUpperCase(), `${ex.word} for ${l}`).toBe(l)
  })

  it('avoids words that do not start with the letter\'s plain sound', () => {
    const banned: Record<string, string[]> = { E: ['Ei', 'Eu'], S: ['Sch', 'Sp', 'St'], C: ['Ch'] }
    for (const [l, prefixes] of Object.entries(banned))
      for (const ex of getLetter(l).examples)
        for (const p of prefixes) expect(ex.word.startsWith(p), `${ex.word} for ${l}`).toBe(false)
  })

  it('every letter has a name and every image code is listed in images.json', () => {
    for (const l of LETTERS) {
      const e = getLetter(l)
      expect(e.name.length).toBeGreaterThan(0)
      for (const ex of e.examples) expect(Object.keys(images), `${ex.word}`).toContain(ex.image)
    }
  })

  it('pickExample avoids the previous word when alternatives exist', () => {
    const rng = (() => { let i = 0; return () => (i++ % 10) / 10 })()
    for (let i = 0; i < 50; i++) expect(pickExample('A', rng, 'Apfel').word).not.toBe('Apfel')
  })

  it('pickExample returns the only example for a single-example letter', () => {
    expect(pickExample('C', () => 0.5, 'Clown').word).toBe('Clown')
  })
})
