import type { GameModule } from './types'
import { anlaut } from './anlaut'
import { balloons } from './balloons'
import { beads } from './beads'
import { coloring } from './coloring'
import { dig } from './dig'
import { guess } from './guess'
import { letterHunt } from './letter-hunt'
import { memory } from './memory'
import { numbers } from './numbers'
import { pricking } from './pricking'
import { puzzle } from './puzzle'
import { shadow } from './shadow'

/** Adding a game = one import plus one entry here. */
export const games: GameModule[] = [letterHunt, numbers, anlaut, guess, balloons, coloring, memory, puzzle, shadow, dig, pricking, beads]

export const gameById = (id: string): GameModule | undefined => games.find((g) => g.id === id)
