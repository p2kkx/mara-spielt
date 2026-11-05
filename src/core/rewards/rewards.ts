import type { Store } from '../storage/storage'

export const NEXT_LEVEL_THRESHOLD = 5

/**
 * Records one success: +1 star, counts it for the level, and offers the next level
 * exactly once, when the threshold is reached on the highest unlocked level.
 * Mistakes are never recorded (spec: never punish).
 */
export function recordSuccess(
  store: Store,
  profileId: string,
  gameId: string,
  level: number,
  maxLevel: number,
): { stars: number; offerNextLevel: boolean } {
  let result = { stars: 0, offerNextLevel: false }
  store.update((s) => {
    const p = s.profiles.find((x) => x.id === profileId)
    if (!p) return
    p.stars += 1
    const g = (p.games[gameId] ??= { highestLevel: 1, successes: {} })
    g.successes[level] = (g.successes[level] ?? 0) + 1
    const offer = g.successes[level] === NEXT_LEVEL_THRESHOLD && level === g.highestLevel && level < maxLevel
    if (offer) g.highestLevel = level + 1
    result = { stars: p.stars, offerNextLevel: offer }
  })
  return result
}
