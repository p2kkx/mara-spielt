import type { GameModule } from '../types'
import LeftRight from './LeftRight.svelte'

export const leftright: GameModule = {
  id: 'leftright',
  icon: '2194',
  titleKey: 'game.leftright.title',
  levels: [{ id: 1, icon: '1F449', labelKey: 'level.leftright.1' }],
  component: LeftRight,
}
