import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { games } from './registry'

const file = (code: string) => resolve(__dirname, '../../public/images/openmoji', `${code}.svg`)

describe('game icons', () => {
  it('every game and level icon has its picture file (add new codes to src/locales/de/images.json, then fetch_images.py)', () => {
    const codes = games.flatMap((g) => [g.icon, ...g.levels.map((l) => l.icon)])
    expect(codes.filter((c) => !existsSync(file(c)))).toEqual([])
  })
})
