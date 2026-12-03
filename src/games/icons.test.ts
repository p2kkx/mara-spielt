import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { AVATARS } from '../app/state.svelte'
import { games } from './registry'

const root = resolve(__dirname, '../..')
// a picture must exist in BOTH icon sets (see docs/icon-style.md)
const file = (code: string) => resolve(root, 'public/images/icons', `${code}.png`)
const existsBoth = (code: string) => existsSync(file(code)) && existsSync(file(code).replace('/icons/', '/icons-new/'))
const subjects = Object.keys(JSON.parse(readFileSync(resolve(root, 'scripts/icon_subjects.json'), 'utf-8')))

describe('game icons', () => {
  it('every game, level and avatar icon has its picture (add the code to scripts/icon_subjects.json, then run scripts/generate_icons.py)', () => {
    const codes = [...games.flatMap((g) => [g.icon, ...g.levels.map((l) => l.icon)]), ...AVATARS]
    expect(codes.filter((c) => !existsBoth(c))).toEqual([])
  })

  it('every icon code used in the game screens, the app and the celebrations is listed with a subject and has its picture', () => {
    const used = new Set<string>()
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const p = resolve(dir, e.name)
        if (e.isDirectory()) walk(p)
        else if (/\.(svelte|ts)$/.test(e.name) && !/test|spec/.test(e.name)) {
          const src = readFileSync(p, 'utf-8')
          if (/\bicon\(/.test(src) || e.name === 'Celebration.svelte') for (const m of src.matchAll(/'([0-9A-F]{4,5}(?:-[0-9A-F]{4,5})*)'/g)) used.add(m[1])
        }
      }
    }
    walk(resolve(root, 'src/app'))
    walk(resolve(root, 'src/games'))
    expect([...used].filter((c) => !subjects.includes(c))).toEqual([])
    expect(subjects.filter((c) => !existsBoth(c))).toEqual([])
  })

  it('every picture of the content lists (things, words ...) that the games show as an icon has its picture', () => {
    const images = new Set<string>()
    const collect = (v: unknown) => {
      if (Array.isArray(v)) v.forEach(collect)
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) k === 'image' && typeof x === 'string' ? images.add(x) : collect(x)
    }
    collect(JSON.parse(readFileSync(resolve(root, 'src/content/things.json'), 'utf-8')))
    collect(JSON.parse(readFileSync(resolve(root, 'src/locales/de/words.json'), 'utf-8')))
    expect([...images].filter((c) => !existsBoth(c))).toEqual([])
  })
})

describe('game tiles', () => {
  it('no two games share the same home icon', () => {
    const icons = games.map((g) => g.icon)
    expect(icons.filter((c, i) => icons.indexOf(c) !== i)).toEqual([])
  })
})
