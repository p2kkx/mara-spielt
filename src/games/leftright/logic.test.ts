import { describe, expect, it } from 'vitest'
import { askSpeech, hintSpeech, nextSide, viaKeys } from './logic'

describe('leftright', () => {
  it('never gives the same side three times in a row', () => {
    for (const side of ['left', 'right'] as const) {
      expect(nextSide(() => 0.1, [side, side])).not.toBe(side)
    }
  })
  it('is random when the last two differ', () => {
    expect(nextSide(() => 0.1, ['left', 'right'])).toBe('left')
    expect(nextSide(() => 0.9, [])).toBe('right')
  })
  it('alternates between a click and an arrow key, starting with a click', () => {
    expect([0, 1, 2, 3, 4].map(viaKeys)).toEqual([false, true, false, true, false])
    expect(askSpeech(false, 'left')).toEqual(['leftright.ask.left'])
    expect(askSpeech(true, 'right')).toEqual(['leftright.key.right'])
    expect(hintSpeech('left')).toEqual(['hint.not_quite', 'leftright.hint.left'])
  })
})
