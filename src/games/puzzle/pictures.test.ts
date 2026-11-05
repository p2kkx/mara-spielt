import { beforeAll, describe, expect, it } from 'vitest'
import { loadLocale } from '../../core/i18n/i18n'
import { builtInPictures, findPicture, pickPicture } from './pictures'

beforeAll(async () => { await loadLocale('de') })

describe('puzzle pictures', () => {
  it('lists each built-in example once, with its word and an OpenMoji url', () => {
    const all = builtInPictures()
    expect(all.length).toBeGreaterThan(20)
    expect(new Set(all.map((p) => p.id)).size).toBe(all.length)
    expect(all.every((p) => p.word && p.url.endsWith(`${p.id}.svg`))).toBe(true)
  })
  it('finds a picture by its OpenMoji code', () => {
    const first = builtInPictures()[0]
    expect(findPicture(first.id)).toEqual(first)
    expect(findPicture('own/nothing.jpg')).toBeUndefined()
  })
  it('does not repeat the previous picture', () => {
    const previous = builtInPictures()[0].id
    for (let i = 0; i < 50; i++) expect(pickPicture(Math.random, previous).id).not.toBe(previous)
  })
})
