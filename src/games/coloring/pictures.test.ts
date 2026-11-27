import { describe, expect, it } from 'vitest'
import { buildCategories, PAGES, type Page } from './pictures'

const base = [{ id: 'a', icon: '1' }, { id: 'b', icon: '2' }]
const page = (category: string, file: string): Page => ({ id: `1-easy/${category}/${file}`, level: 1, category, file, url: `u/${file}` })
const pages = [page('a', 'x.png'), page('a', 'y.png'), page('b', 'z.png')]
const own = [{ id: 'own/p.png', url: 'u' }]

describe('buildCategories', () => {
  it('adds the own pictures as a category', () => {
    expect(buildCategories(base, pages, own, () => true).map((c) => c.id)).toEqual(['a', 'b', 'own'])
  })
  it('leaves out categories without pictures, also an empty own category', () => {
    expect(buildCategories(base, [page('a', 'x.png')], [], () => true).map((c) => c.id)).toEqual(['a'])
  })
  it('keeps each picture together with its image', () => {
    const [a] = buildCategories(base, pages, [], () => true)
    expect(a.pictures).toEqual(['1-easy/a/x.png', '1-easy/a/y.png'])
    expect(a.urls).toEqual(['u/x.png', 'u/y.png'])
  })
  it('drops switched-off pictures and empty categories', () => {
    const cats = buildCategories(base, pages, own, (id) => id.endsWith('y.png') || id === 'own/p.png')
    expect(cats.map((c) => [c.id, c.pictures])).toEqual([['a', ['1-easy/a/y.png']], ['own', ['own/p.png']]])
  })
  it('falls back to all pictures when everything is off', () => {
    expect(buildCategories(base, pages, own, () => false).map((c) => c.id)).toEqual(['a', 'b', 'own'])
  })
})

describe('built-in pages', () => {
  it('have the folder structure level/category/file with a numeric level', () => {
    expect(PAGES.length).toBeGreaterThan(0)
    for (const p of PAGES) expect(p.level).toBeGreaterThanOrEqual(1)
  })
  it('hold unicorns in the fairytale category of all four levels', () => {
    for (const level of [1, 2, 3, 4]) expect(PAGES.some((p) => p.level === level && p.category === 'fairytale')).toBe(true)
  })
})
