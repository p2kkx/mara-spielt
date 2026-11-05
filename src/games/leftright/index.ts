import type { GameModule } from '../types'
import LeftRight from './LeftRight.svelte'

export const leftright: GameModule = {
  id: 'leftright',
  icon: '2194',
  titleKey: 'game.leftright.title',
  levels: [
    { id: 1, icon: '1F448', labelKey: 'level.leftright.1' },
    { id: 2, icon: '1F449', labelKey: 'level.leftright.2' },
    { id: 3, icon: '2B05', labelKey: 'level.leftright.3' },
  ],
  component: LeftRight,
}
