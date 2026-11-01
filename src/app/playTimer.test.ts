import { describe, expect, it } from 'vitest'
import { DEFAULTS, advance, configFrom, newTimer, noteRound, phaseOf, type TimerConfig } from './playTimer'

const cfg: TimerConfig = { limitMs: 600_000, ...DEFAULTS }
const run = (s = newTimer(), ms: number, ctx = { inGame: true, free: false }) => {
  for (let t = 0; t < ms; t += 1000) s = advance(s, 1000, cfg, ctx)
  return s
}

describe('play timer', () => {
  it('does nothing when off', () => {
    const off = { ...cfg, limitMs: 0 }
    expect(phaseOf(advance(newTimer(), 99_999_999, off, { inGame: true, free: false }), off)).toBe('off')
  })
  it('warns shortly before the end', () => {
    expect(phaseOf(run(undefined, 300_000), cfg)).toBe('playing')
    expect(phaseOf(run(undefined, 430_000), cfg)).toBe('warning')
  })
  it('ends at once outside a game', () => {
    expect(phaseOf(run(undefined, 600_000, { inGame: false, free: false }), cfg)).toBe('over')
  })
  it('gives a running game a grace period instead of stopping it', () => {
    const s = run(undefined, 700_000)
    expect(phaseOf(s, cfg)).toBe('grace')
  })
  it('ends shortly after the round that finishes during the grace period', () => {
    let s = run(undefined, 700_000)
    s = noteRound(s, cfg)
    expect(phaseOf(run(s, 2000), cfg)).toBe('grace')
    expect(phaseOf(run(s, 4000), cfg)).toBe('over')
  })
  it('a round finished before the limit does not end the game', () => {
    const s = noteRound(run(undefined, 100_000), cfg)
    expect(s.roundDone).toBe(false)
  })
  it('ends after the grace period even without a finished round', () => {
    expect(phaseOf(run(undefined, 600_000 + 177_000), cfg)).toBe('grace')
    expect(phaseOf(run(undefined, 600_000 + 181_000), cfg)).toBe('over')
  })
  it('free play stops after the shorter grace period', () => {
    const s = run(undefined, 600_000 + 61_000, { inGame: true, free: true })
    expect(phaseOf(s, cfg)).toBe('over')
  })
  it('stays over until reset', () => {
    const s = run(undefined, 900_000)
    expect(advance(s, 1000, cfg, { inGame: true, free: false })).toBe(s)
  })
  it('takes the config from minutes or from test parameters', () => {
    expect(configFrom(20, () => null).limitMs).toBe(1_200_000)
    expect(configFrom(0, (n) => (n === 'timerSec' ? '5' : null)).limitMs).toBe(5000)
  })
})
