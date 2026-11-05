import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/random'
import { STAVE, noteY, needsLedger, makeRound, keyMatches, askSpeech, hintSpeech, type Round } from './logic'
import { hasText } from '../shared/testKeys'

describe('stave geometry', () => {
  it('puts E4 on the bottom line and G5 above the top line', () => {
    expect(noteY(2)).toBe(STAVE.bottom)
    expect(noteY(4)).toBe(STAVE.bottom - STAVE.step * 2)
    expect(noteY(0)).toBe(STAVE.bottom + STAVE.step * 2)
    expect(STAVE.bottom - noteY(8)).toBe(STAVE.step * 6) // D5 sits in the space on top of the fourth line
    expect(noteY(11)).toBeLessThan(STAVE.bottom - 4 * STAVE.step * 2 + 1)
  })
  it('only C4 needs a ledger line', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].filter(needsLedger)).toEqual([0])
  })
  it('keeps everything inside the stage', () => {
    for (let d = 0; d <= 11; d++) { expect(noteY(d) - 40).toBeGreaterThanOrEqual(130); expect(noteY(d) + 40).toBeLessThanOrEqual(1000) }
  })
})

describe('keys', () => {
  it('matches by note name, so either C key answers a C', () => {
    expect(keyMatches(7, 0)).toBe(true)
    expect(keyMatches(0, 7)).toBe(true)
    expect(keyMatches(4, 5)).toBe(false)
  })
})

function valid(r: Round, level: number) {
  if (r.kind === 'find') { expect(r.degree).toBeGreaterThanOrEqual(0); expect(r.degree).toBeLessThanOrEqual(7); expect(r.colored).toBe(level === 2) }
  else { expect(r.tune.notes.length).toBeGreaterThanOrEqual(6); for (const n of r.tune.notes) expect(n).toBeLessThanOrEqual(7) }
}
describe('note rounds', () => {
  it('levels 2..4, seeds 1..50, 12 rounds: valid, no repeat, texts exist', () => {
    for (let level = 2; level <= 4; level++) for (let seed = 1; seed <= 50; seed++) {
      const rng = createRng(seed)
      let prev: string | undefined
      for (let i = 0; i < 12; i++) {
        const r = makeRound(level, rng, prev)
        valid(r, level)
        expect(r.id).not.toBe(prev)
        for (const k of [...askSpeech(r), ...hintSpeech(r)]) expect(hasText(k), k).toBe(true)
        prev = r.id
      }
    }
  })
  it('has name texts for the seven notes', () => {
    for (const n of 'CDEFGAH') for (const f of ['ask', 'say']) expect(hasText(`notes.${f}.${n}`)).toBe(true)
  })
})
