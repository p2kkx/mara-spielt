import type { GameModule } from '../types'
import Beads from './Beads.svelte'
import { LEVELS } from './logic'

export const beads: GameModule = {
  id: 'beads',
  icon: 'IRON-BEADS',
  titleKey: 'game.beads.title',
  levels: [
    // The two free-play levels come last (the picker numbers the tiles by position, not by id).
    { id: 1, icon: 'BEADS-SMALL', labelKey: 'level.beads.1' },
    { id: 2, icon: 'BEADS-BIG', labelKey: 'level.beads.2' },
    { id: 4, icon: 'BEADS-MEDIUM-BOARD', labelKey: 'level.beads.4' },
    { id: 5, icon: 'BEADS-BIG-BOARD', labelKey: 'level.beads.5' },
    { id: 3, icon: 'BEADS-FREE', labelKey: 'level.beads.3' },
    { id: 6, icon: 'BEADS-FREE-BIG', labelKey: 'level.beads.6' },
  ],
  isFree: (level) => !LEVELS[level - 1].template,
  input: () => 'pointer',
  component: Beads,
}
