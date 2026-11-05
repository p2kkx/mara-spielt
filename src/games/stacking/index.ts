import type { GameModule } from '../types'
import Stacking from './Stacking.svelte'

export const stacking: GameModule = {
  id: 'stacking',
  icon: '1F9F1',
  titleKey: 'game.stacking.title',
  levels: [
    { id: 1, icon: '1F9F1', labelKey: 'level.stacking.1' },
    { id: 2, icon: '1F3AF', labelKey: 'level.stacking.2' },
    { id: 3, icon: '1F418', labelKey: 'level.stacking.3' },
    { id: 4, icon: '1F7E6', labelKey: 'level.stacking.4' },
  ],
  input: () => 'pointer',
  component: Stacking,
}
