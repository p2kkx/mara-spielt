import { describe, expect, it } from 'vitest'
import { games, gamesFor, isDebugName } from './registry'

describe('debug mode', () => {
  it('is switched on by a player named Debug, in any case', () => {
    for (const n of ['Debug', 'debug', 'DEBUG', ' dEbUg ']) expect(isDebugName(n), n).toBe(true)
    for (const n of ['Mara', 'debugger', '', undefined]) expect(isDebugName(n), String(n)).toBe(false)
  })

  it('hides unfinished games from everyone but Debug', () => {
    const unfinished = games.filter((g) => g.unfinished)
    expect(gamesFor('Mara').some((g) => g.unfinished)).toBe(false)
    expect(gamesFor('debug')).toHaveLength(games.length)
    expect(gamesFor('Mara')).toHaveLength(games.length - unfinished.length)
  })
})
