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
import { notes } from './notes'
import { cards } from './cards'
import { tiles } from './tiles'
import { hexfall } from './hexfall'
import { coloring } from './coloring'
import { dig } from './dig'
import { snake } from './snake'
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
export const games: GameModule[] = [letterHunt, numbers, anlaut, guess, balloons, coloring, memory, puzzle, shadow, dig, snake, pricking, beads, leftright, mouse, clock, calendar, counting, maths, sorting, stacking, months, planets, melody, notes, cards, tiles, hexfall]

export const gameById = (id: string): GameModule | undefined => games.find((g) => g.id === id)

/** The name that switches on debug mode: a player called Debug (any case) sees the untested and unfinished games too. */
export const isDebugName = (name: string | undefined): boolean => name?.trim().toLowerCase() === 'debug'

/** The games a player may see: everyone gets the finished ones, the debug player gets all of them. */
export const gamesFor = (name: string | undefined): GameModule[] => (isDebugName(name) ? games : games.filter((g) => !g.unfinished))
