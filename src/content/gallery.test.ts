import { describe, expect, it, vi } from 'vitest'

vi.mock('./gallery.json', () => ({ default: { disabled: { coloring: [], puzzle: ['b'], beads: ['a', 'b'], pricking: [] } } }))
const { filterOn, isOn } = await import('./gallery')

describe('gallery', () => {
  it('is on unless listed', () => {
    expect(isOn('puzzle', 'a')).toBe(true)
    expect(isOn('puzzle', 'b')).toBe(false)
  })
  it('drops disabled items', () => expect(filterOn('puzzle', ['a', 'b', 'c'], (x) => x)).toEqual(['a', 'c']))
  it('keeps the whole pool when everything is off', () => expect(filterOn('beads', ['a', 'b'], (x) => x)).toEqual(['a', 'b']))
})
