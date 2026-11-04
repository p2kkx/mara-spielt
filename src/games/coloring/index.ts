import type { GameModule } from '../types'
import Coloring from './Coloring.svelte'

export const coloring: GameModule = {
  id: 'coloring',
  icon: '1F3A8',
  titleKey: 'game.coloring.title',
  levels: [
    { id: 1, icon: '1F4A7', labelKey: 'level.coloring.1' },
    { id: 2, icon: '1F58C', labelKey: 'level.coloring.2' },
  ],
  input: () => 'pointer',
  component: Coloring,
}
