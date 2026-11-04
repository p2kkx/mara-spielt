import { describe, expect, it } from 'vitest'
import { wrongInputHint } from './wrongInput'

describe('wrong input device', () => {
  it('asks for the keyboard when a keyboard game is clicked', () => {
    expect(wrongInputHint('keyboard', { kind: 'pointer', onButton: false })).toBe('input.useKeyboard')
  })
  it('lets buttons in keyboard games work without a hint', () => {
    expect(wrongInputHint('keyboard', { kind: 'pointer', onButton: true })).toBeNull()
  })
  it('asks for the mouse when keys are pressed in a mouse game', () => {
    expect(wrongInputHint('pointer', { kind: 'key', key: 'a' })).toBe('input.useMouse')
    expect(wrongInputHint('pointer', { kind: 'key', key: 'ArrowLeft' })).toBe('input.useMouse')
  })
  it('ignores keys that are no play keys', () => {
    for (const key of ['Enter', ' ', 'Escape', 'Shift', 'Tab', 'F5']) expect(wrongInputHint('pointer', { kind: 'key', key })).toBeNull()
  })
  it('says nothing when the device fits or the game takes both', () => {
    expect(wrongInputHint('keyboard', { kind: 'key', key: 'a' })).toBeNull()
    expect(wrongInputHint('pointer', { kind: 'pointer', onButton: false })).toBeNull()
    expect(wrongInputHint('both', { kind: 'key', key: 'a' })).toBeNull()
    expect(wrongInputHint('both', { kind: 'pointer', onButton: false })).toBeNull()
  })
})
