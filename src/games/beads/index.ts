import type { GameModule } from '../types'
import Beads from './Beads.svelte'

export const beads: GameModule = {
  id: 'beads',
  icon: '1F4FF',
  titleKey: 'game.beads.title',
  levels: [
    { id: 1, icon: '1F534', labelKey: 'level.beads.1' },
    { id: 2, icon: '1F535', labelKey: 'level.beads.2' },
    { id: 3, icon: '1F308', labelKey: 'level.beads.3' },
  ],
  component: Beads,
}
