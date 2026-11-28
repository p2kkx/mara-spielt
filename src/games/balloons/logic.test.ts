import { describe, expect, it } from 'vitest'
import { LETTERS } from '../../content/letters'
import { createRng } from '../../core/random'
import { BALLOON, LEVELS, NEEDED, SKY, askSpeech, hintSpeech, popSpeech, hitsForTarget, labelPool, pickLabel, spawn, step, type Balloon } from './logic'

describe('levels', () => {
  it('level 1 pops anything, levels 2 and 3 need the right balloon, level 3 is faster', () => {
    expect(LEVELS.map((l) => l.targets)).toEqual([false, true, true])
    expect(LEVELS[2].speed).toBeGreaterThan(LEVELS[1].speed)
  })

  it('level 3 mixes letters and digits, level 2 uses only letters', () => {
    expect(labelPool(2).every((l) => LETTERS.includes(l))).toBe(true)
    expect(labelPool(3)).toContain('7')
    expect(labelPool(3)).toContain('M')
  })
})

describe('spawn and step', () => {
  it('spawns fully inside the stage width and below the sky', () => {
    const rng = createRng(1)
    for (let i = 0; i < 100; i++) {
      const b = spawn(i, 'A', rng)
      expect(b.x).toBeGreaterThanOrEqual(SKY.x)
      expect(b.x + BALLOON.w).toBeLessThanOrEqual(SKY.x + SKY.w)
      expect(b.y).toBeGreaterThanOrEqual(SKY.y + SKY.h)
    }
  })

  it('balloons rise with the speed and leave at the top without any penalty', () => {
    const b: Balloon = { id: 1, x: 100, y: 800, label: 'A', hue: 0 }
    const r = step([b], 1, 100)
    expect(r.balloons[0].y).toBeCloseTo(700)
    expect(r.escaped).toBe(0)
    const gone = step([{ ...b, y: SKY.y - BALLOON.h - 1 }], 0.1, 100)
    expect(gone.balloons).toHaveLength(0)
    expect(gone.escaped).toBe(1)
  })

  it('does not move at speed 0 (used by tests)', () => {
    const b: Balloon = { id: 1, x: 100, y: 800, label: 'A', hue: 0 }
    expect(step([b], 5, 0).balloons[0].y).toBe(800)
  })
})

describe('pickLabel', () => {
  it('always puts the target on screen when none is there', () => {
    const rng = createRng(3)
    for (let i = 0; i < 50; i++) expect(pickLabel(2, 'M', false, rng)).toBe('M')
  })

  it('otherwise mixes targets (about a third) with other labels, never undefined', () => {
    const rng = createRng(5)
    let hits = 0
    for (let i = 0; i < 600; i++) {
      const l = pickLabel(2, 'M', true, rng)
      expect(l).toBeTruthy()
      if (l === 'M') hits++
    }
    expect(hits / 600).toBeGreaterThan(0.2)
    expect(hits / 600).toBeLessThan(0.5)
  })

  it('level 1 has no target: any label of the pool', () => {
    expect(labelPool(1)).toContain(pickLabel(1, null, false, createRng(2)))
  })
})

describe('speech and rounds', () => {
  it('needs five right balloons per star', () => {
    expect(NEEDED).toBe(5)
  })

  it('asks for letters and digits with the clips that exist for them', () => {
    expect(askSpeech('M')).toEqual(['ask.M'])
    expect(askSpeech('7')).toEqual(['numask.7'])
    expect(hintSpeech('M')).toEqual(['hint.not_quite', 'seek.M', 'hint.glow'])
    expect(hintSpeech('7')).toEqual(['hint.not_quite', 'numseek.7', 'hint.glow'])
  })
})

describe('pop speech', () => {
  it('says just the letter or digit, and every label has its clip', async () => {
    const texts = (await import('../../locales/de/texts.json')).default as Record<string, string>
    expect(popSpeech('M')).toEqual(['thing.letter.M'])
    expect(popSpeech('7')).toEqual(['numwin.7'])
    for (const level of [1, 2, 3]) for (const l of labelPool(level)) for (const k of popSpeech(l)) expect(texts[k], k).toBeTruthy()
  })
})

describe('hitsForTarget', () => {
  it('is one, two or three in the rotating level and five in the others', () => {
    const rng = createRng(3)
    const seen = new Set<number>()
    for (let i = 0; i < 200; i++) seen.add(hitsForTarget(LEVELS[2], rng))
    expect([...seen].sort()).toEqual([1, 2, 3])
    expect(hitsForTarget(LEVELS[1], rng)).toBe(NEEDED)
  })
})
