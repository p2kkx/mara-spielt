import { praiseKey } from '../shared/praise'
export type Button = 'left' | 'right'
export interface Target { id: number; x: number; y: number; button: Button }
export type Kind = Button | 'both' | 'wheel'
export interface LevelSpec { kind: Kind }

export const LEVELS: LevelSpec[] = [{ kind: 'left' }, { kind: 'right' }, { kind: 'both' }, { kind: 'wheel' }]

/** Where the targets may appear on the 1600×1000 stage (the mouse picture sits above). */
export const FIELD = { x: 100, y: 400, w: 1400, h: 520 }
export const TARGET_SIZE = 150
export const COUNT = 5

/** Maps the pointer button of a DOM event (0 = left, 2 = right) to a mouse button. */
export const buttonOf = (domButton: number): Button | null => (domButton === 0 ? 'left' : domButton === 2 ? 'right' : null)

/** `COUNT` targets that do not overlap, each wanting the left or the right button. */
export function placeTargets(kind: Kind, rng: () => number, count = COUNT): Target[] {
  const out: Target[] = []
  const gap = TARGET_SIZE + 40
  for (let tries = 0; out.length < count && tries < 500; tries++) {
    const x = FIELD.x + rng() * (FIELD.w - TARGET_SIZE)
    const y = FIELD.y + rng() * (FIELD.h - TARGET_SIZE)
    if (out.some((t) => Math.hypot(t.x - x, t.y - y) < gap)) continue
    const button: Button = kind === 'both' ? (rng() < 0.5 ? 'left' : 'right') : kind === 'right' ? 'right' : 'left'
    out.push({ id: out.length, x, y, button })
  }
  return out
}

/* The mouse wheel moves a ball along a track. */
/** A long track and two wheel notches (2 x 100 px) per step: the child has to scroll a good while. */
export const TRACK_STEPS = 10
export const MIN_TRAVEL = 4
const WHEEL_PX = 200

export interface Wheel { pos: number; acc: number }

/** Scrolling down moves the ball down. `deltaMode` 1 (lines, Firefox) is turned into pixels. */
export function applyWheel(w: Wheel, deltaY: number, deltaMode = 0): Wheel {
  let acc = w.acc + (deltaMode === 1 ? deltaY * 40 : deltaY)
  let pos = w.pos
  while (acc >= WHEEL_PX && pos < TRACK_STEPS - 1) { pos++; acc -= WHEEL_PX }
  while (acc <= -WHEEL_PX && pos > 0) { pos--; acc += WHEEL_PX }
  if (pos === 0 || pos === TRACK_STEPS - 1) acc = Math.max(-WHEEL_PX + 1, Math.min(WHEEL_PX - 1, acc))
  return { pos, acc }
}

export function wheelTarget(pos: number, rng: () => number): number {
  const choices = Array.from({ length: TRACK_STEPS }, (_, i) => i).filter((i) => Math.abs(i - pos) >= MIN_TRAVEL)
  return choices[Math.floor(rng() * choices.length)]
}

export const askSpeech = (kind: Kind): string[] => [kind === 'wheel' ? 'mouse.wheel' : `mouse.ask.${kind}`]
export const hintSpeech = (kind: Kind | Button): string[] => [`mouse.hint.${kind}`]
export const winSpeech = (rng: () => number): string[] => [praiseKey(rng)]
