import { PRAISE_COUNT } from '../games/shared/praise'
/// <reference types="node" />
import { existsSync, readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { LETTERS, getLetter } from './letters'
import { loadLocale } from '../core/i18n/i18n'

const dir = 'public/audio/de'

beforeAll(async () => { await loadLocale('de') })

describe('speech coverage (de)', () => {
  it('has a committed clip for every sentence the game can ask for', () => {
    const missing: string[] = []
    const need = (key: string) => { if (!existsSync(`${dir}/${key}.ogg`)) missing.push(key) }
    for (const l of LETTERS) {
      for (const f of ['ask', 'ask_small', 'seek']) need(`${f}.${l}`)
      for (const ex of getLetter(l).examples) { need(`intro.${ex.word}`) }
    }
    for (const k of ['hint.not_quite', 'hint.glow', 'balloon.gone', 'balloon.new', 'phrase.press_any', 'phrase.next_level', 'ui.back', 'ui.stars', 'ui.new_profile', 'game.letter-hunt.title']) need(k)
    for (let i = 1; i <= 5; i++) need(`level.letter-hunt.${i}`)
    for (let i = 1; i <= PRAISE_COUNT; i++) need(`praise.${i}`)
    expect(missing).toEqual([])
  })

  it('has a clip for every text the game can say, except the deliberately deferred ones', () => {
    const texts = JSON.parse(readFileSync(`${dir}/texts.json`, 'utf8')) as Record<string, string>
    const deferred = new Set(JSON.parse(readFileSync('src/locales/de/deferred.json', 'utf8')) as string[])
    const manifest = JSON.parse(readFileSync(`${dir}/manifest.json`, 'utf8')) as Record<string, string>
    const missing = Object.keys(texts).filter((k) => !deferred.has(k) && (!manifest[k] || !existsSync(`${dir}/${k}.ogg`)))
    expect(missing).toEqual([])
  })

  it('has no orphan clips: every rendered clip has a text, a spoken text and a file', () => {
    const texts = JSON.parse(readFileSync(`${dir}/texts.json`, 'utf8')) as Record<string, string>
    const spoken = JSON.parse(readFileSync(`${dir}/spoken.json`, 'utf8')) as Record<string, string>
    const rendered = Object.keys(JSON.parse(readFileSync(`${dir}/manifest.json`, 'utf8')) as Record<string, string>)
    for (const k of rendered) {
      expect(texts[k], `text for ${k}`).toBeTruthy()
      expect(spoken[k], `spoken text for ${k}`).toBeTruthy()
      expect(existsSync(`${dir}/${k}.ogg`), k).toBe(true)
    }
    // Texts without a clip are allowed: audio for new games is rendered only after the audio is approved.
    expect(Object.keys(texts).length).toBeGreaterThanOrEqual(rendered.length)
  })

  it('shows the letter itself on screen, not the spoken name given to the voice', () => {
    const texts = JSON.parse(readFileSync(`${dir}/texts.json`, 'utf8')) as Record<string, string>
    const spoken = JSON.parse(readFileSync(`${dir}/spoken.json`, 'utf8')) as Record<string, string>
    expect(texts['ask.M']).toBe('Finde das M.')
    expect(texts['ask.Q']).toBe('Finde das Q.')
    expect(texts['intro.Maus']).toBe('M wie Maus.')
    expect(spoken['ask.M']).toBe('Finde das Emm.')
  })

  it('uses whole sentences, never joined fragments', () => {
    const texts = JSON.parse(readFileSync(`${dir}/texts.json`, 'utf8')) as Record<string, string>
    expect(texts['intro.Apfel']).toBe('A wie Apfel.')
    expect(Object.keys(texts).some((k) => k.startsWith('win.'))).toBe(false)
    expect(Object.keys(texts).some((k) => k.startsWith('letter.') || k.startsWith('word.'))).toBe(false)
  })

  it('bundles the caption texts into the app: the file the app imports equals the generated one', () => {
    const generated = JSON.parse(readFileSync(`${dir}/texts.json`, 'utf8'))
    const bundled = JSON.parse(readFileSync('src/locales/de/texts.json', 'utf8'))
    expect(bundled).toEqual(generated)
  })
})
