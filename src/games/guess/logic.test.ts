import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/random'
import things from '../../content/things.json'
import { LEVELS, askSpeech, buildRound, hintSpeech, sayWord, winSpeech } from './logic'

describe('things', () => {
  it('has unique words and pictures and enough things of every kind for same-kind choices', () => {
    expect(new Set(things.map((t) => t.word)).size).toBe(things.length)
    expect(new Set(things.map((t) => t.image)).size).toBe(things.length)
    const perKind = new Map<string, number>()
    for (const t of things) perKind.set(t.kind, (perKind.get(t.kind) ?? 0) + 1)
    for (const n of perKind.values()) expect(n).toBeGreaterThanOrEqual(8)
  })

  it('includes the animals from the owner\'s example: Gorilla', () => {
    expect(things.some((t) => t.word === 'Gorilla')).toBe(true)
  })
})

describe('buildRound', () => {
  it('offers 3, 3 and 4 fields', () => {
    expect(LEVELS.map((l) => l.options)).toEqual([3, 3, 4])
  })

  it('has exactly one right field, all words and pictures different', () => {
    for (let level = 1; level <= 3; level++)
      for (let seed = 1; seed <= 100; seed++) {
        const r = buildRound(level, createRng(seed))
        expect(r.options).toHaveLength(LEVELS[level - 1].options)
        expect(r.options.filter((o) => o.correct)).toHaveLength(1)
        expect(r.options.find((o) => o.correct)!.word).toBe(r.thing.word)
        expect(new Set(r.options.map((o) => o.word)).size).toBe(r.options.length)
        expect(new Set(r.options.map((o) => o.image)).size).toBe(r.options.length)
      }
  })

  it('level 1 mixes different kinds, levels 2 and 3 offer only things of the same kind', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const easy = buildRound(1, createRng(seed))
      const wrong = easy.options.filter((o) => !o.correct)
      expect(wrong.every((o) => o.kind !== easy.thing.kind)).toBe(true)
      for (const level of [2, 3]) {
        const r = buildRound(level, createRng(seed))
        expect(r.options.every((o) => o.kind === r.thing.kind)).toBe(true)
      }
    }
  })

  it('never repeats the previous thing', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const first = buildRound(2, createRng(seed))
      expect(buildRound(2, createRng(seed + 500), first.thing.word).thing.word).not.toBe(first.thing.word)
    }
  })
})

describe('speech keys (one clip per sentence)', () => {
  it('builds the keys the generator renders', () => {
    expect(askSpeech()).toEqual(['guess.ask'])
    expect(sayWord('Gorilla')).toEqual(['say.Gorilla'])
    expect(hintSpeech()).toEqual(['hint.not_quite', 'guess.ask'])
    expect(winSpeech('Gorilla', () => 0)).toEqual(['praise.1', 'say.Gorilla'])
  })
})
