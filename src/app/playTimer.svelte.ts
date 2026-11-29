import { advance, configFrom, newTimer, noteRound, pauseMsFrom, phaseOf, type Phase, type TimerState } from './playTimer'
import { gameById } from '../games/registry'
import { app, go, speech, store } from './state.svelte'

const params = new URLSearchParams(location.search)

/** Reactive timer state; `PlayTimer.svelte` ticks it once a second. */
export const play = $state<{ s: TimerState; phase: Phase }>({ s: newTimer(), phase: 'off' })

const config = () => configFrom(app.save.settings.playMinutes ?? 0, (n) => params.get(n))
const refresh = () => { play.phase = phaseOf(play.s, config()) }

/** A pause that is still running (also after a reload) shows the pause screen again. */
if ((app.save.pauseUntil ?? 0) > Date.now() || app.save.timeUp) { play.s = { ...newTimer(), over: true }; refresh() }

const clearPause = () => { if (app.save.pauseUntil !== undefined || app.save.timeUp) store.update((s) => { delete s.pauseUntil; delete s.timeUp }) }

/** One tick of `dt` ms. Only time spent at the home screen, the level pickers and games counts. */
export function tick(dt: number): void {
  const until = app.save.pauseUntil
  if (until !== undefined && Date.now() >= until) {
    const waiting = play.phase === 'over'
    resetTimer()
    if (waiting) void speech.speak(['timer.resume'])
    return
  }
  const r = app.route
  if (!['home', 'levels', 'game'].includes(r.name)) return
  const before = play.phase
  const free = r.name === 'game' && (gameById(r.gameId)?.isFree?.(r.level) ?? false)
  play.s = advance(play.s, dt, config(), { inGame: r.name === 'game', free })
  refresh()
  if (play.phase === before) return
  if (play.phase === 'warning') void speech.speak(['timer.warn'])
  if (play.phase === 'over') startPause()
}

function startPause(): void {
  go({ name: 'home' }) // the game is closed, so nothing keeps running under the pause screen
  const pauseMs = pauseMsFrom(app.save.settings.pauseMinutes ?? 0, (n) => params.get(n))
  // Without a pause the lock stays until a parent unlocks it; either way it survives a reload and holds for every player.
  store.update((s) => { if (pauseMs > 0) s.pauseUntil = Date.now() + pauseMs; else s.timeUp = true })
  void speech.speak(['timer.over'])
}

/** A parent locks the device right now, whatever the timer says. */
export function lockNow(): void {
  play.s = { ...newTimer(), over: true }
  refresh()
  startPause()
}

/** Play time left in ms (0 once the limit is reached), or null when the timer is off or the pause screen is up. */
export function remainingMs(): number | null {
  const limit = config().limitMs
  if (limit <= 0 || play.phase === 'over') return null
  return Math.max(0, limit - play.s.elapsed)
}

export function noteRoundDone(): void {
  play.s = noteRound(play.s, config())
}

/** A parent confirmed (or the pause is over): the whole time starts again. Also used when a setting changes. */
export function resetTimer(): void {
  clearPause()
  play.s = newTimer()
  refresh()
}

export function setPlayMinutes(n: number): void {
  store.update((s) => { s.settings.playMinutes = n })
  resetTimer()
}

export function setPauseMinutes(n: number): void {
  store.update((s) => { s.settings.pauseMinutes = n })
  resetTimer()
}

// The corner clock lets a parent switch the timer off and on again. What it was set to is remembered on this device only.
const LAST_KEY = 'mara-spielt.lastPlayMinutes'
const readLast = (): number => { try { return Number(localStorage.getItem(LAST_KEY)) || 0 } catch { return 0 } }
const writeLast = (n: number) => { try { if (n > 0) localStorage.setItem(LAST_KEY, String(n)); else localStorage.removeItem(LAST_KEY) } catch { /* private mode */ } }

/** `minutes` > 0: a parent switched the timer off with the clock, and this was the limit before. */
export const switchedOff = $state({ minutes: readLast() })

export function switchOff(): void {
  const m = app.save.settings.playMinutes ?? 0
  if (m > 0) { switchedOff.minutes = m; writeLast(m) }
  setPlayMinutes(0)
}

/** Back on, with a new limit (or the one from before); a fresh clock. */
export function switchOn(minutes: number = switchedOff.minutes): void {
  switchedOff.minutes = 0
  writeLast(0)
  setPlayMinutes(minutes)
}
