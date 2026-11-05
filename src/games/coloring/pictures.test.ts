import { describe, expect, it } from 'vitest'
import { buildCategories } from './pictures'

const base = [{ id: 'a', icon: '1', pictures: ['x', 'y'] }, { id: 'b', icon: '2', pictures: ['z'] }]
const own = [{ id: 'own/p.png', url: 'u' }]

describe('buildCategories', () => {
  it('adds the own pictures as a category', () => {
    expect(buildCategories(base, own, () => true).map((c) => c.id)).toEqual(['a', 'b', 'own'])
  })
  it('hides an empty own category', () => {
    expect(buildCategories(base, [], () => true).map((c) => c.id)).toEqual(['a', 'b'])
  })
  it('drops switched-off pictures and empty categories', () => {
    const cats = buildCategories(base, own, (id) => id !== 'z' && id !== 'x')
    expect(cats.map((c) => [c.id, c.pictures])).toEqual([['a', ['y']], ['own', ['own/p.png']]])
  })
  it('falls back to the built-in pictures when everything is off', () => {
    expect(buildCategories(base, own, () => false)).toEqual(base)
  })
})
