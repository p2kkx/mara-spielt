import type { Input } from '../games/types'

/** Something the child did inside a game: a key press, or a click / tap (on a button or not). */
export type Action = { kind: 'key'; key: string } | { kind: 'pointer'; onButton: boolean }

/** Keys a child presses on purpose to play: letters, digits, arrows. Enter and Space are left out, they also press a focused button. */
const playKey = (key: string) => (key.length === 1 && key !== ' ') || key.startsWith('Arrow')

/** The speech key that tells the child to use the other device, or null when the action fits the game. */
export function wrongInputHint(input: Input, a: Action): string | null {
  if (input === 'keyboard' && a.kind === 'pointer' && !a.onButton) return 'input.useKeyboard'
  if (input === 'pointer' && a.kind === 'key' && playKey(a.key)) return 'input.useMouse'
  return null
}

/** The hint is said at most this often. */
export const HINT_GAP_MS = 6000
