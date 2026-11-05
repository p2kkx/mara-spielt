import { describe, expect, it } from 'vitest'
import strings from '../locales/de/strings.json'
import { games } from './registry'

describe('game tiles', () => {
  it('every game title has a visible text (not just a spoken one)', () => {
    for (const g of games) expect((strings as Record<string, string>)[g.titleKey], g.titleKey).toBeTruthy()
  })
})
