import { describe, expect, it } from 'vitest'
import { href, parseRoute, type Route } from './router'

const ROUTES: Route[] = [
  { name: 'start' },
  { name: 'profiles' },
  { name: 'home' },
  { name: 'levels', gameId: 'letter-hunt' },
  { name: 'game', gameId: 'letter-hunt', level: 3 },
  { name: 'parent' },
  { name: 'credits' },
  { name: 'check-sounds' },
]

describe('router', () => {
  it('round-trips every route', () => {
    for (const r of ROUTES) expect(parseRoute(href(r))).toEqual(r)
  })

  it('formats hash hrefs', () => {
    expect(href({ name: 'game', gameId: 'letter-hunt', level: 2 })).toBe('#/game/letter-hunt/2')
    expect(href({ name: 'check-sounds' })).toBe('#/check-sounds')
  })

  it('ignores a query string inside the hash', () => {
    expect(parseRoute('#/check-sounds?set=lab')).toEqual({ name: 'check-sounds' })
  })

  it('treats an empty hash as start', () => {
    expect(parseRoute('')).toEqual({ name: 'start' })
    expect(parseRoute('#/')).toEqual({ name: 'start' })
  })

  it('sends unknown or malformed hashes home', () => {
    for (const h of ['#/nope', '#/game', '#/game/x/abc', '#/game/x/0', '#/game/x/1/2', '#garbage']) {
      expect(parseRoute(h), h).toEqual({ name: 'home' })
    }
  })
})
