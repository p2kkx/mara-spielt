import type { GameModule } from '../types'
import Maths from './Maths.svelte'

export const maths: GameModule = {
  id: 'maths',
  icon: '2795',
  titleKey: 'game.maths.title',
  levels: [
    { id: 1, icon: '2795', labelKey: 'level.maths.1' },
    { id: 2, icon: '2796', labelKey: 'level.maths.2' },
    { id: 3, icon: '1F522', labelKey: 'level.maths.3' },
    { id: 4, icon: '1F51F', labelKey: 'level.maths.4' },
    { id: 5, icon: '1F36A', labelKey: 'level.maths.5' },
  ],
  component: Maths,
}
