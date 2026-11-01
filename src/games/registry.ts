import type { GameModule } from './types'
import { anlaut } from './anlaut'
import { balloons } from './balloons'
import { beads } from './beads'
import { calendar } from './calendar'
import { clock } from './clock'
import { counting } from './counting'
import { maths } from './maths'
import { sorting } from './sorting'
import { stacking } from './stacking'
import { months } from './months'
import { planets } from './planets'
import { melody } from './melody'
import { coloring } from './coloring'
import { dig } from './dig'
import { guess } from './guess'
import { leftright } from './leftright'
import { letterHunt } from './letter-hunt'
import { memory } from './memory'
import { mouse } from './mouse'
import { numbers } from './numbers'
import { pricking } from './pricking'
import { puzzle } from './puzzle'
import { shadow } from './shadow'

/** Adding a game = one import plus one entry here. */
export const games: GameModule[] = [letterHunt, numbers, anlaut, guess, balloons, coloring, memory, puzzle, shadow, dig, pricking, beads, leftright, mouse, clock, calendar, counting, maths, sorting, stacking, months, planets, melody]

export const gameById = (id: string): GameModule | undefined => games.find((g) => g.id === id)
