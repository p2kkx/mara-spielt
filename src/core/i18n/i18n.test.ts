import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadLocale, t, currentLocale, spokenText } from './i18n'

describe('i18n', () => {
  beforeEach(async () => {
    await loadLocale('de')
  })

  it('looks up display strings', () => {
    expect(t('home.title')).toBe('Mara spielt')
    expect(currentLocale()).toBe('de')
  })

  it('returns the key for a missing key and warns only once', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(t('x.missing')).toBe('x.missing')
    expect(t('x.missing')).toBe('x.missing')
    expect(warn).toHaveBeenCalledTimes(1)
    warn.mockRestore()
  })

  it('interpolates {name}', () => {
    expect(t('profile.hello', { name: 'Mia' })).toBe('Hallo Mia!')
  })

  it('derives spoken text for letters and words from words.json', () => {
    expect(spokenText('letter.M.name')).toBe('Em')
    expect(spokenText('letter.M.sound')).toBe('Mmm')
    expect(spokenText('word.Maus')).toBe('Maus')
    expect(spokenText('phrase.find')).toBe('Finde das')
  })

  it('returns undefined for a missing spoken key', () => {
    expect(spokenText('no.such.key')).toBeUndefined()
  })
})
