/**
 * The two "just play" modes. Random: a random game, a new one after a few won rounds.
 * Climb: one game from level 1, a level harder after a few won rounds.
 */
export type Mode = 'random' | 'climb'

/** Won rounds before random play moves on to another game. */
export const RANDOM_ROUNDS = 3
/** Won rounds before climbing goes one level up. */
export const CLIMB_ROUNDS = 2
/** How often random play picks an easier level than the highest one reached. */
export const EASIER_CHANCE = 0.25

export interface GameInfo { id: string; levels: unknown[]; isFree?: (level: number) => boolean; isDiscover?: (level: number) => boolean; isEndless?: (level: number) => boolean }

/** Tries (taps or key presses) before climbing leaves a discovery level. */
export const DISCOVER_TRIES = 3

/** Levels random play may start: up to the highest reached, without free play and discovery (they have no rounds to count). */
export function playableLevels(g: GameInfo, highest: number): number[] {
  const top = Math.min(Math.max(1, highest), g.levels.length)
  return Array.from({ length: top }, (_, i) => i + 1).filter((l) => !g.isFree?.(l) && !g.isDiscover?.(l) && !g.isEndless?.(l))
}

/** A random game (never the one just played) and its level: mostly the highest reached, sometimes an easier one. */
export function pickRandom(games: GameInfo[], highest: (id: string) => number, rng: () => number, lastId?: string): { gameId: string; level: number } | null {
  const pool = games.filter((g) => g.id !== lastId && playableLevels(g, highest(g.id)).length > 0)
  if (pool.length === 0) return null
  const g = pool[Math.floor(rng() * pool.length)]
  const levels = playableLevels(g, highest(g.id))
  const top = levels[levels.length - 1]
  const easier = levels.slice(0, -1)
  const level = easier.length > 0 && rng() < EASIER_CHANCE ? easier[Math.floor(rng() * easier.length)] : top
  return { gameId: g.id, level }
}

/** Counts a won round; true when it is time to move on (next game, or next level). */
export function roundWon(mode: Mode, rounds: number): { rounds: number; advance: boolean } {
  const next = rounds + 1
  return next >= (mode === 'random' ? RANDOM_ROUNDS : CLIMB_ROUNDS) ? { rounds: 0, advance: true } : { rounds: next, advance: false }
}
