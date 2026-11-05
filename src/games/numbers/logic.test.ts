import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/random'
import { COUNTABLES, DIGITS, askSpeech, countSpeech, evaluateDigit, gridFor, hintSpeech, introSpeech, nextNumber, normalizeDigit, pickCountable, poolFor, winSpeech } from './logic'

const key = (k: string, repeat = false) => ({ key: k, repeat })

describe('digit keys', () => {
  it('accepts 0 to 9 and returns the digit', () => {
    for (const d of DIGITS) expect(normalizeDigit(key(d))).toBe(d)
  })

  it('ignores letters, modifiers, auto-repeat and multi-character keys', () => {
    for (const k of ['a', 'Shift', 'Enter', ' ', '10', 'ß', 'Dead', 'F1']) expect(normalizeDigit(key(k)), k).toBeNull()
    expect(normalizeDigit(key('3', true))).toBeNull()
  })

  it('evaluates correct, wrong and ignored', () => {
    expect(evaluateDigit('3', key('3'))).toBe('correct')
    expect(evaluateDigit('3', key('4'))).toBe('wrong')
    expect(evaluateDigit('3', key('x'))).toBe('ignored')
    expect(evaluateDigit('3', key('3', true))).toBe('ignored')
  })
})

describe('pools and targets', () => {
  it('level pools: all digits, counting to five, counting to nine', () => {
    expect(poolFor(2)).toEqual(DIGITS)
    expect(poolFor(3)).toEqual(['1', '2', '3', '4', '5'])
    expect(poolFor(4)).toEqual(DIGITS)
  })

  it('nextNumber never repeats the previous number and stays inside the pool', () => {
    const rng = createRng(4)
    let prev: string | undefined
    for (let i = 0; i < 200; i++) {
      const n = nextNumber(rng, prev, poolFor(3))
      expect(n).not.toBe(prev)
      expect(poolFor(3)).toContain(n)
      prev = n
    }
  })
})

describe('objects to count', () => {
  it('lays out every count from 0 to 9 in at most 3 rows and 5 columns', () => {
    for (let n = 1; n <= 9; n++) {
      const { cols, rows } = gridFor(n)
      expect(cols * rows).toBeGreaterThanOrEqual(n)
      expect(rows).toBeLessThanOrEqual(3)
      expect(cols).toBeLessThanOrEqual(5)
    }
  })

  it('picks a countable picture that differs from the last one', () => {
    const rng = createRng(2)
    let prev: string | undefined
    for (let i = 0; i < 60; i++) {
      const p = pickCountable(rng, prev)
      expect(COUNTABLES).toContain(p)
      expect(p).not.toBe(prev)
      prev = p
    }
  })
})

describe('speech keys (one clip per sentence)', () => {
  it('builds the keys the generator renders', () => {
    expect(introSpeech('2')).toEqual(['numintro.2'])
    expect(askSpeech('2')).toEqual(['numask.2'])
    expect(countSpeech()).toEqual(['count.ask'])
    expect(hintSpeech('2', 1)).toEqual(['hint.not_quite', 'numseek.2'])
    expect(hintSpeech('2', 3)).toEqual(['hint.not_quite', 'numseek.2', 'hint.glow'])
    expect(winSpeech('2', () => 0)).toEqual(['praise.1', 'numwin.2'])
  })
})
