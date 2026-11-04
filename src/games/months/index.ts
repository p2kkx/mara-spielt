import type { GameModule } from '../types'
import Months from './Months.svelte'

export const months: GameModule = {
  id: 'months',
  icon: '1F4C6',
  titleKey: 'game.months.title',
  levels: [
    { id: 1, icon: '1F50D', labelKey: 'level.months.1' },
    { id: 2, icon: '1F3AF', labelKey: 'level.months.2' },
    { id: 3, icon: '2194', labelKey: 'level.months.3' },
    { id: 4, icon: '1F504', labelKey: 'level.months.4' },
    { id: 5, icon: '1F342', labelKey: 'level.months.5' },
  ],
  isFree: (level) => level === 1,
  input: () => 'pointer',
  isDiscover: (level) => level === 1,
  component: Months,
}
