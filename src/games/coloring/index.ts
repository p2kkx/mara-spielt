import type { GameModule } from '../types'
import Coloring from './Coloring.svelte'

export const coloring: GameModule = {
  id: 'coloring',
  icon: '1F3A8',
  titleKey: 'game.coloring.title',
  levels: [
    { id: 1, icon: '2B50', labelKey: 'level.coloring.1' },
    { id: 2, icon: '1F31F', labelKey: 'level.coloring.2' },
    { id: 3, icon: '1F451', labelKey: 'level.coloring.3' },
    { id: 4, icon: '1F48E', labelKey: 'level.coloring.4' },
  ],
  input: () => 'pointer',
  component: Coloring,
}
