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
      for (const f of ['ask', 'ask_small', 'hint', 'balloon']) need(`${f}.${l}`)
      for (const ex of getLetter(l).examples) { need(`intro.${ex.word}`) }
    }
    for (const k of ['phrase.press_any', 'phrase.next_level', 'ui.back', 'ui.stars', 'ui.new_profile', 'game.letter-hunt.title']) need(k)
    for (let i = 1; i <= 5; i++) need(`level.letter-hunt.${i}`)
    for (let i = 1; i <= 6; i++) need(`praise.${i}`)
    expect(missing).toEqual([])
  })

  it('lists every clip with its spoken text, with no orphans left behind', () => {
    const texts = JSON.parse(readFileSync(`${dir}/texts.json`, 'utf8')) as Record<string, string>
    for (const k of Object.keys(texts)) expect(existsSync(`${dir}/${k}.ogg`), k).toBe(true)
    const onDisk = (JSON.parse(readFileSync(`${dir}/manifest.json`, 'utf8')) as Record<string, string>)
    expect(Object.keys(onDisk).sort()).toEqual(Object.keys(texts).sort())
  })

  it('uses whole sentences, never joined fragments', () => {
    const texts = JSON.parse(readFileSync(`${dir}/texts.json`, 'utf8')) as Record<string, string>
    expect(texts['intro.Apfel']).toBe('A wie Apfel.')
    expect(Object.keys(texts).some((k) => k.startsWith('win.'))).toBe(false)
    expect(Object.keys(texts).some((k) => k.startsWith('letter.') || k.startsWith('word.'))).toBe(false)
  })
})
