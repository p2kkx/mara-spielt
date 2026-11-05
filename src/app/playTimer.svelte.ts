import { advance, configFrom, newTimer, noteRound, pauseMsFrom, phaseOf, type Phase, type TimerState } from './playTimer'
import { gameById } from '../games/registry'
import { app, go, speech, store } from './state.svelte'

const params = new URLSearchParams(location.search)

/** Reactive timer state; `PlayTimer.svelte` ticks it once a second. */
export const play = $state<{ s: TimerState; phase: Phase }>({ s: newTimer(), phase: 'off' })

const config = () => configFrom(app.save.settings.playMinutes ?? 0, (n) => params.get(n))
const refresh = () => { play.phase = phaseOf(play.s, config()) }

/** A pause that is still running (also after a reload) shows the pause screen again. */
if ((app.save.pauseUntil ?? 0) > Date.now()) { play.s = { ...newTimer(), over: true }; refresh() }

const clearPause = () => { if (app.save.pauseUntil !== undefined) store.update((s) => { delete s.pauseUntil }) }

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
  if (play.phase === 'over') {
    go({ name: 'home' }) // the game is closed, so nothing keeps running under the pause screen
    const pauseMs = pauseMsFrom(app.save.settings.pauseMinutes ?? 0, (n) => params.get(n))
    if (pauseMs > 0) store.update((s) => { s.pauseUntil = Date.now() + pauseMs })
    void speech.speak(['timer.over'])
  }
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
