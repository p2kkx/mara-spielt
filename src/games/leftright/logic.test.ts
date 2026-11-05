import { describe, expect, it } from 'vitest'
import { askSpeech, hintSpeech, nextSide } from './logic'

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
  it('asks for a click in levels 1 and 2, for a key in level 3', () => {
    expect(askSpeech(1, 'left')).toEqual(['leftright.ask.left'])
    expect(askSpeech(3, 'right')).toEqual(['leftright.key.right'])
    expect(hintSpeech('left')).toEqual(['hint.not_quite', 'leftright.hint.left'])
  })
})
