import type { GameModule } from '../types'
import Sorting from './Sorting.svelte'

export const sorting: GameModule = {
  id: 'sorting',
  icon: '1F4E6',
  titleKey: 'game.sorting.title',
  levels: [
    { id: 1, icon: '1F534', labelKey: 'level.sorting.1' },
    { id: 2, icon: '1F418', labelKey: 'level.sorting.2' },
    { id: 3, icon: '1F431', labelKey: 'level.sorting.3' },
    { id: 4, icon: '1F522', labelKey: 'level.sorting.4' },
    { id: 5, icon: '1F7E5', labelKey: 'level.sorting.5' },
  ],
  input: () => 'pointer',
  component: Sorting,
}
