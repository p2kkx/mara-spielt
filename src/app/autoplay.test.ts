import { describe, expect, it } from 'vitest'
import { createRng } from '../core/random'
import { pickRandom, playableLevels, roundWon, type GameInfo } from './autoplay'

const game = (id: string, n: number, free: number[] = []): GameInfo => ({ id, levels: Array(n).fill(0), isFree: (l) => free.includes(l) })

describe('random play', () => {
  it('never picks the game just played', () => {
    const games = [game('a', 3), game('b', 3)]
    const rng = createRng(1)
    for (let i = 0; i < 50; i++) expect(pickRandom(games, () => 1, rng, 'a')?.gameId).toBe('b')
  })
  it('mostly plays the highest level reached, sometimes an easier one, never a harder one', () => {
    const rng = createRng(2)
    const counts: Record<number, number> = {}
    for (let i = 0; i < 400; i++) {
      const l = pickRandom([game('a', 5)], () => 3, rng)!.level
      counts[l] = (counts[l] ?? 0) + 1
    }
    expect(Object.keys(counts).map(Number).sort()).toEqual([1, 2, 3])
    expect(counts[3]).toBeGreaterThan(250)
  })
  it('skips free-play levels and games that only have free play', () => {
    expect(playableLevels(game('a', 3, [2]), 3)).toEqual([1, 3])
    expect(pickRandom([game('free', 1, [1]), game('b', 2)], () => 1, createRng(1))?.gameId).toBe('b')
  })
  it('skips discovery levels', () => {
    expect(playableLevels({ ...game('a', 3), isDiscover: (l) => l === 1 }, 3)).toEqual([2, 3])
    expect(pickRandom([{ ...game('d', 2), isDiscover: (l) => l === 1 }], () => 1, createRng(1))).toBeNull()
  })
  it('never goes past the last level', () => {
    expect(playableLevels(game('a', 2), 9)).toEqual([1, 2])
  })
})

describe('rounds before moving on', () => {
  it('random moves on after three won rounds, climbing after two', () => {
    let r = { rounds: 0, advance: false }
    r = roundWon('random', r.rounds); r = roundWon('random', r.rounds)
    expect(r.advance).toBe(false)
    expect(roundWon('random', r.rounds)).toEqual({ rounds: 0, advance: true })
    expect(roundWon('climb', 0).advance).toBe(false)
    expect(roundWon('climb', 1)).toEqual({ rounds: 0, advance: true })
  })
})
