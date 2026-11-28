import { gameById, gamesFor } from '../games/registry'
import { DISCOVER_TRIES, pickRandom, roundWon, type Mode } from './autoplay'
import { app, currentProfile, go } from './state.svelte'

/** The running play mode (none when a single level was picked). Kept in memory only: a reload ends it. */
/** `restart` counts forward presses that start the same level afresh (the game is opened again). */
export const autoplay = $state<{ mode: Mode | null; rounds: number; tries: number; restart: number; last?: string }>({ mode: null, rounds: 0, tries: 0, restart: 0 })

/** Time for the win animation before the next game or level opens. */
const ADVANCE_MS = 2600
const highest = (id: string) => currentProfile()?.games[id]?.highestLevel ?? 1

function nextRandom(): void {
  const p = pickRandom(gamesFor(currentProfile()?.name), highest, Math.random, autoplay.last)
  if (!p) return
  autoplay.last = p.gameId
  autoplay.rounds = 0
  autoplay.tries = 0
  go({ name: 'game', ...p })
}

export function startRandom(): void {
  autoplay.mode = 'random'
  nextRandom()
}

/** The game's Play button: start easy, get harder. */
export function startClimb(gameId: string): void {
  autoplay.mode = 'climb'
  autoplay.rounds = 0
  autoplay.tries = 0
  autoplay.last = gameId
  go({ name: 'game', gameId, level: 1 })
}

export function stopAutoplay(): void {
  autoplay.mode = null
  autoplay.rounds = 0
}

/**
 * The forward arrow in a game. Random play: the next game. After Play (climbing): the next level.
 * A level picked by hand (and the last level when climbing): the same level starts afresh, e.g. a new template.
 */
export function forward(gameId: string, level: number): void {
  if (autoplay.mode === 'random') return nextRandom()
  autoplay.rounds = 0
  autoplay.tries = 0
  if (autoplay.mode === 'climb' && level < (gameById(gameId)?.levels.length ?? 0)) go({ name: 'game', gameId, level: level + 1 })
  else autoplay.restart++
}

/** A tap or key press in the game. In a play mode a discovery level is left after a few of them. */
export function noteTry(gameId: string, level: number): void {
  if (!autoplay.mode || !gameById(gameId)?.isDiscover?.(level)) return
  autoplay.tries++
  if (autoplay.tries === DISCOVER_TRIES) moveOnLater(gameId, level)
}

function moveOnLater(gameId: string, level: number): void {
  setTimeout(() => {
    const now = app.route
    if (autoplay.mode && now.name === 'game' && now.gameId === gameId && now.level === level) forward(gameId, level)
  }, ADVANCE_MS)
}

/** A round was won. In a play mode this counts towards moving on; true = the mode decides, so no "harder?" offer. */
export function noteWin(gameId: string, level: number): boolean {
  if (!autoplay.mode) return false
  if (gameById(gameId)?.isEndless?.(level)) return true // stays until the forward arrow
  const r = roundWon(autoplay.mode, autoplay.rounds)
  autoplay.rounds = r.rounds
  if (r.advance) moveOnLater(gameId, level)
  return true
}
