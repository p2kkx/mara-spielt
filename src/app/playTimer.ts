/**
 * The parents' play timer. After the set time the game ends, but never in the middle of a round:
 * the current game gets a grace period (until the round is done, at most `graceMs`). Free play
 * (a game without rounds, like free bead designs) gets a shorter grace period and then stops.
 */
export interface TimerConfig {
  /** 0 = timer off. */
  limitMs: number
  /** The child is warned this long before the end. */
  warnMs: number
  graceMs: number
  freeGraceMs: number
  /** After the round that ends the game: time for the celebration. */
  settleMs: number
}

export interface TimerState {
  elapsed: number
  /** Time since the limit was reached while a game is running. */
  graceElapsed: number
  /** A round was finished after the limit was reached. */
  roundDone: boolean
  settleElapsed: number
  over: boolean
}

export type Phase = 'off' | 'playing' | 'warning' | 'grace' | 'over'

export const newTimer = (): TimerState => ({ elapsed: 0, graceElapsed: 0, roundDone: false, settleElapsed: 0, over: false })

export const DEFAULTS: Omit<TimerConfig, 'limitMs'> = { warnMs: 3 * 60_000, graceMs: 3 * 60_000, freeGraceMs: 60_000, settleMs: 3500 }

export function phaseOf(s: TimerState, cfg: TimerConfig): Phase {
  if (s.over) return 'over' // also without a time limit: a parent can lock the device right away
  if (cfg.limitMs <= 0) return 'off'
  const left = cfg.limitMs - s.elapsed
  return left <= 0 ? 'grace' : left <= cfg.warnMs ? 'warning' : 'playing'
}

/** Moves the clock by `dt` ms of play. `inGame`: a game is open; `free`: it has no rounds. */
export function advance(s: TimerState, dt: number, cfg: TimerConfig, ctx: { inGame: boolean; free: boolean }): TimerState {
  if (cfg.limitMs <= 0 || s.over) return s
  const next = { ...s, elapsed: s.elapsed + dt }
  if (next.elapsed < cfg.limitMs) return next
  if (!ctx.inGame) return { ...next, over: true }
  next.graceElapsed += dt
  if (next.roundDone) next.settleElapsed += dt
  if (next.settleElapsed >= cfg.settleMs || next.graceElapsed >= (ctx.free ? cfg.freeGraceMs : cfg.graceMs)) next.over = true
  return next
}

/** A round was finished. It only counts as the last one when the limit is already reached. */
export function noteRound(s: TimerState, cfg: TimerConfig): TimerState {
  return cfg.limitMs > 0 && s.elapsed >= cfg.limitMs && !s.roundDone ? { ...s, roundDone: true } : s
}

/** Config from the parents' setting (minutes); `?timerSec=`, `warnSec=`, `graceSec=`, `freeGraceSec=`, `settleSec=` override it for tests. */
export function configFrom(minutes: number, param: (name: string) => string | null): TimerConfig {
  const sec = (name: string, fallback: number) => (param(name) === null ? fallback : Number(param(name)) * 1000)
  return {
    limitMs: sec('timerSec', minutes * 60_000),
    warnMs: sec('warnSec', DEFAULTS.warnMs),
    graceMs: sec('graceSec', DEFAULTS.graceMs),
    freeGraceMs: sec('freeGraceSec', DEFAULTS.freeGraceMs),
    settleMs: sec('settleSec', DEFAULTS.settleMs),
  }
}

export const MINUTE_CHOICES = [0, 5, 10, 15, 20, 30, 45, 60, 90, 120]

export const PAUSE_CHOICES = [0, 30, 60, 120, 180, 240, 360, 720, 1440]

/** Pause length from the parents' setting (minutes); `?pauseSec=` overrides it for tests. */
export function pauseMsFrom(minutes: number, param: (name: string) => string | null): number {
  return param('pauseSec') === null ? minutes * 60_000 : Number(param('pauseSec')) * 1000
}

/** "15:30" or "morgen 15:30": when a pause that ends at `until` is over, seen from `now`. */
export function pauseEndLabel(until: number, now: number): { time: string; tomorrow: boolean } {
  const end = new Date(until)
  const time = `${end.getHours()}:${String(end.getMinutes()).padStart(2, '0')}`
  return { time, tomorrow: end.toDateString() !== new Date(now).toDateString() }
}

/** "12:05": the play time left, rounded up to whole seconds. */
export function clockLabel(ms: number): string {
  const sec = Math.ceil(ms / 1000)
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`
}
