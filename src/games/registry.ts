import type { GameModule } from './types'
import { letterHunt } from './letter-hunt'
import { memory } from './memory'

/** Adding a game = one import plus one entry here. */
export const games: GameModule[] = [letterHunt, memory]

export const gameById = (id: string): GameModule | undefined => games.find((g) => g.id === id)
