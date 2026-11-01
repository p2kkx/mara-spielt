import type { GameModule } from './types'
import { coloring } from './coloring'
import { letterHunt } from './letter-hunt'
import { memory } from './memory'
import { puzzle } from './puzzle'

/** Adding a game = one import plus one entry here. */
export const games: GameModule[] = [letterHunt, coloring, memory, puzzle]

export const gameById = (id: string): GameModule | undefined => games.find((g) => g.id === id)
