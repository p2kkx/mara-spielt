import { describe, expect, it } from 'vitest'
import { zoneAt } from './drag'

const zones = [
  { id: 'a', x: 0, y: 0, w: 100, h: 100 },
  { id: 'b', x: 200, y: 0, w: 100, h: 100 },
  { id: 'inner', x: 20, y: 20, w: 20, h: 20 },
]
describe('zoneAt', () => {
  it('finds the zone under a point', () => {
    expect(zoneAt({ x: 50, y: 50 }, zones)).toBe('a')
    expect(zoneAt({ x: 250, y: 50 }, zones)).toBe('b')
  })
  it('returns null between zones', () => expect(zoneAt({ x: 150, y: 50 }, zones)).toBeNull())
  it('prefers the smallest of overlapping zones', () => expect(zoneAt({ x: 30, y: 30 }, zones)).toBe('inner'))
  it('includes the edges and honours slack', () => {
    expect(zoneAt({ x: 100, y: 100 }, zones)).toBe('a')
    expect(zoneAt({ x: 130, y: 50 }, zones)).toBeNull()
    expect(zoneAt({ x: 130, y: 50 }, zones, 40)).toBe('a')
  })
})
