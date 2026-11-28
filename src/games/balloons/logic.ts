import { LETTERS } from '../../content/letters'

export interface Rect { x: number; y: number; w: number; h: number }
export interface Balloon { id: number; x: number; y: number; label: string; hue: number }
/** `rotate`: the asked letter changes after 1, 2 or 3 hits (never the same twice in a row), not after a fixed number. */
export interface LevelSpec { targets: boolean; speed: number; interval: number; rotate?: boolean }

/** The sky: below the caption band. Balloons start just below its bottom edge and rise out of the top. */
export const SKY: Rect = { x: 0, y: 130, w: 1600, h: 870 }
export const BALLOON = { w: 190, h: 240 }
/** Right balloons needed for one star in the levels with a target. */
export const NEEDED = 5

/** 1: pop anything. 2: pop the balloon with the asked letter. 3: faster, letters and digits, a new letter after 1 to 3 hits. */
export const LEVELS: LevelSpec[] = [
  { targets: false, speed: 110, interval: 900 },
  { targets: true, speed: 110, interval: 1000 },
  { targets: true, speed: 200, interval: 700, rotate: true },
]

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']

export function labelPool(level: number): string[] {
  return level === 3 ? [...LETTERS, ...DIGITS] : [...LETTERS]
}

export function spawn(id: number, label: string, rng: () => number): Balloon {
  return { id, x: SKY.x + 60 + rng() * (SKY.w - 120 - BALLOON.w), y: SKY.y + SKY.h + 10, label, hue: Math.floor(rng() * 360) }
}

/** Moves every balloon up by `speed*dt`. Balloons that left the top are dropped (no penalty). */
export function step(balloons: Balloon[], dt: number, speed: number): { balloons: Balloon[]; escaped: number } {
  const moved = balloons.map((b) => ({ ...b, y: b.y - speed * dt }))
  const kept = moved.filter((b) => b.y > SKY.y - BALLOON.h)
  return { balloons: kept, escaped: moved.length - kept.length }
}

/** The label of the next balloon: the target when none is on screen, else a target about a third of the time. */
export function pickLabel(level: number, target: string | null, targetOnScreen: boolean, rng: () => number): string {
  const pool = labelPool(level)
  if (target !== null) {
    if (!targetOnScreen || rng() < 0.3) return target
    const others = pool.filter((l) => l !== target)
    return others[Math.floor(rng() * others.length)]
  }
  return pool[Math.floor(rng() * pool.length)]
}

const isDigit = (l: string) => DIGITS.includes(l)

/* One clip per sentence; these keys exist in the rendered audio (ask.*) or as texts only (numask.*). */
export const askSpeech = (label: string): string[] => [isDigit(label) ? `numask.${label}` : `ask.${label}`]
export const hintSpeech = (label: string): string[] => ['hint.not_quite', isDigit(label) ? `numseek.${label}` : `seek.${label}`, 'hint.glow']

/** Said when a balloon pops: just its letter or digit ("M!", "7!"). */
export const popSpeech = (label: string): string[] => [isDigit(label) ? `numwin.${label}` : `thing.letter.${label}`]

/** How many balloons of the asked label are to be popped before it changes: 1, 2 or 3 in a rotating level, else `NEEDED`. */
export const hitsForTarget = (spec: LevelSpec, rng: () => number): number => (spec.rotate ? 1 + Math.floor(rng() * 3) : NEEDED)
