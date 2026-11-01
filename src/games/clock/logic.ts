import { praiseKey } from '../shared/praise'
/** The hands show h in 1..12; a target may use the 24-hour clock (h in 1..24). */
export interface Time { h: number; m: number }
/** `minutes`: positions of the long hand. `both`: the child also moves the long hand. `day`: targets use 1..24 hours. */
export interface LevelSpec { minutes: number[]; both: boolean; day?: boolean }

/** 1: full hours (only the short hand moves). 2: plus half hours. 3: plus quarter hours. 4: half hours around the whole day (1..24). */
export const LEVELS: LevelSpec[] = [
  { minutes: [0], both: false },
  { minutes: [0, 30], both: true },
  { minutes: [0, 15, 30, 45], both: true },
  { minutes: [0, 30], both: true, day: true },
]

export const sameTime = (a: Time, b: Time): boolean => a.h === b.h && a.m === b.m

/** The hour (1..12) the short hand shows for a 24-hour value. */
export const dialHour = (h: number): number => ((h - 1) % 12) + 1

/** Does the time set on the dial show the target (a 19:00 target is shown as 7:00)? */
export const matches = (set: Time, target: Time): boolean => set.h === dialHour(target.h) && set.m === target.m

/** Hours 13..24 are the "afternoon" half of the day; the dial cannot tell them from 1..12. */
export const isDay = (t: Time): boolean => t.h > 12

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
  const hours = LEVELS[level - 1].day ? 24 : 12
  // 24:30 does not exist
  const all = Array.from({ length: hours }, (_, i) => i + 1).flatMap((h) => minutes.filter((m) => h < 24 || m === 0).map((m) => ({ h, m })))
  const choices = avoid ? all.filter((t) => !sameTime(t, avoid)) : all
  return choices[Math.floor(rng() * choices.length)]
}

/** A start position that is not the target: another hour, long hand at 12. */
export function startTime(target: Time, rng: () => number): Time {
  const h = ((dialHour(target.h) - 1 + 3 + Math.floor(rng() * 6)) % 12) + 1
  return { h, m: 0 }
}

export const digital = (t: Time): string => `${t.h}:${String(t.m).padStart(2, '0')}`


export const askSpeech = (t: Time): string[] => [`clock.ask.${t.h}.${t.m}`]
/** Which hand to talk about after a wrong answer. */
export const hintSpeech = (set: Time, target: Time): string[] => [
  'hint.not_quite',
  set.h !== dialHour(target.h) ? (isDay(target) ? `clock.tip.${target.h}.${target.m}` : 'clock.hint.hour') : 'clock.hint.minute',
]
export const winSpeech = (rng: () => number): string[] => [praiseKey(rng)]
