import { describe, expect, it } from 'vitest'
import { createStats, statsUrl, type StatsDeps } from './stats'

const EP = 'https://example.goatcounter.com/count'
function setup(over: Partial<StatsDeps> = {}) {
  const sent: string[] = []
  const stats = createStats({ endpoint: EP, allowed: () => undefined, doNotTrack: () => false, send: (u) => sent.push(u), ...over })
  return { stats, sent }
}

describe('anonymous usage numbers', () => {
  it('a start is a page view per game and level, a finished round an event', () => {
    const start = new URL(statsUrl(EP, { kind: 'start', game: 'tiles', level: 2 }))
    expect(start.origin + start.pathname).toBe(EP)
    expect(start.searchParams.get('p')).toBe('/game/tiles/2')
    expect(start.searchParams.get('e')).toBeNull()
    const done = new URL(statsUrl(EP, { kind: 'done', game: 'tiles', level: 2 }))
    expect(done.searchParams.get('p')).toBe('done/tiles/2')
    expect(done.searchParams.get('e')).toBe('true')
  })
  it('sends nothing but the game and level', () => {
    const u = new URL(statsUrl(EP, { kind: 'start', game: 'memory', level: 1 }))
    expect([...u.searchParams.keys()].sort()).toEqual(['p', 'rnd', 't'])
  })
  it('is on when configured and not switched off', () => {
    const { stats, sent } = setup()
    stats.track({ kind: 'start', game: 'memory', level: 1 })
    expect(sent).toHaveLength(1)
  })
  it('is off without an https endpoint, when a parent switched it off, or with Do Not Track', () => {
    for (const over of [{ endpoint: undefined }, { endpoint: '' }, { endpoint: 'http://insecure.example/count' }, { allowed: () => false }, { doNotTrack: () => true }]) {
      const { stats, sent } = setup(over)
      stats.track({ kind: 'start', game: 'memory', level: 1 })
      expect(sent, JSON.stringify(over)).toEqual([])
    }
  })
  it('never throws into the game', () => {
    const { stats } = setup({ send: () => { throw new Error('offline') } })
    expect(() => stats.track({ kind: 'done', game: 'x', level: 1 })).not.toThrow()
  })
})
