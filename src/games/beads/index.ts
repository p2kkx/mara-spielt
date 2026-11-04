import type { GameModule } from '../types'
import Beads from './Beads.svelte'
import { LEVELS } from './logic'

export const beads: GameModule = {
  id: 'beads',
  icon: '1F4FF',
  titleKey: 'game.beads.title',
  levels: [
    // The two free-play levels come last (the picker numbers the tiles by position, not by id).
    { id: 1, icon: '1F534', labelKey: 'level.beads.1' },
    { id: 2, icon: '1F535', labelKey: 'level.beads.2' },
    { id: 4, icon: '1F7E3', labelKey: 'level.beads.4' },
    { id: 5, icon: '1F7E1', labelKey: 'level.beads.5' },
    { id: 3, icon: '1F308', labelKey: 'level.beads.3' },
    { id: 6, icon: '1F984', labelKey: 'level.beads.6' },
  ],
  isFree: (level) => !LEVELS[level - 1].template,
  input: () => 'pointer',
  component: Beads,
}
