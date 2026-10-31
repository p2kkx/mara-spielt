import type { GameModule } from './types'
import { letterHunt } from './letter-hunt'

/** Adding a game = one import plus one entry here. */
export const games: GameModule[] = [letterHunt]

export const gameById = (id: string): GameModule | undefined => games.find((g) => g.id === id)
