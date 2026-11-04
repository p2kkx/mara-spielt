import type { GameModule } from '../types'
import SixNine from './SixNine.svelte'

export const sixnine: GameModule = {
  id: 'sixnine',
  icon: '0036-FE0F-20E3',
  titleKey: 'game.sixnine.title',
  levels: [
    { id: 1, icon: '1F4A1', labelKey: 'level.sixnine.1' },
    { id: 2, icon: '1F50D', labelKey: 'level.sixnine.2' },
    { id: 3, icon: '26BD', labelKey: 'level.sixnine.3' },
  ],
  input: () => 'pointer',
  component: SixNine,
}
