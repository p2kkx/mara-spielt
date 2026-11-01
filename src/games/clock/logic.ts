export interface Time { h: number; m: number } // h is 1..12
/** `step`: minutes between the positions of the long hand. `both`: the child also moves the long hand. */
export interface LevelSpec { minutes: number[]; both: boolean }

/** 1: full hours (only the short hand moves). 2: plus half hours. 3: plus quarter hours. */
export const LEVELS: LevelSpec[] = [
  { minutes: [0], both: false },
  { minutes: [0, 30], both: true },
  { minutes: [0, 15, 30, 45], both: true },
]

export const sameTime = (a: Time, b: Time): boolean => a.h === b.h && a.m === b.m

/** Hand angles in degrees clockwise from 12. The short hand creeps along with the minutes. */
export function handAngles(t: Time): { hour: number; minute: number } {
  return { hour: ((t.h % 12) + t.m / 60) * 30, minute: t.m * 6 }
}

/** Angle (degrees clockwise from 12, 0..360) of a point seen from the centre. */
export function angleFromPoint(cx: number, cy: number, x: number, y: number): number {
  const a = (Math.atan2(x - cx, cy - y) * 180) / Math.PI
  return (a + 360) % 360
}

/** The hour (1..12) the short hand points to when the long hand shows `m` minutes. */
export function snapHour(angle: number, m: number): number {
  const h = Math.round(angle / 30 - m / 60)
  return (((h % 12) + 12) % 12) || 12
}

/** The nearest allowed minute for the long hand. */
export function snapMinute(angle: number, minutes: number[]): number {
  const raw = (angle / 6) % 60
  let best = minutes[0]
  let bestDistance = Infinity
  for (const m of minutes) {
    const d = Math.min(Math.abs(raw - m), 60 - Math.abs(raw - m))
    if (d < bestDistance) { best = m; bestDistance = d }
  }
  return best
}

/** Moves the short hand by `dir` hours or the long hand to the next allowed minute (wrapping around). */
export function turn(t: Time, hand: 'hour' | 'minute', dir: 1 | -1, minutes: number[]): Time {
  if (hand === 'hour') return { h: (((t.h - 1 + dir) % 12) + 12) % 12 + 1, m: t.m }
  const i = minutes.indexOf(t.m)
  return { h: t.h, m: minutes[(((i < 0 ? 0 : i) + dir) % minutes.length + minutes.length) % minutes.length] }
}

export function randomTime(level: number, rng: () => number, avoid?: Time): Time {
  const { minutes } = LEVELS[level - 1]
  const all = Array.from({ length: 12 }, (_, i) => i + 1).flatMap((h) => minutes.map((m) => ({ h, m })))
  const choices = avoid ? all.filter((t) => !sameTime(t, avoid)) : all
  return choices[Math.floor(rng() * choices.length)]
}

/** A start position that is not the target: another hour, long hand at 12. */
export function startTime(target: Time, rng: () => number): Time {
  const h = ((target.h - 1 + 3 + Math.floor(rng() * 6)) % 12) + 1
  return { h, m: 0 }
}

export const digital = (t: Time): string => `${t.h}:${String(t.m).padStart(2, '0')}`

export const askSpeech = (t: Time): string[] => [`clock.ask.${t.h}.${t.m}`]
/** Which hand to talk about after a wrong answer. */
export const hintSpeech = (set: Time, target: Time): string[] => [
  'hint.not_quite',
  set.h !== target.h ? 'clock.hint.hour' : 'clock.hint.minute',
]
export const winSpeech = (rng: () => number): string[] => [`praise.${Math.floor(rng() * 6) + 1}`]
