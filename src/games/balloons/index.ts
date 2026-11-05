import type { GameModule } from '../types'
import Balloons from './Balloons.svelte'

export const balloons: GameModule = {
  id: 'balloons',
  icon: '1F388',
  titleKey: 'game.balloons.title',
  levels: [
    { id: 1, icon: '1F388', labelKey: 'level.balloons.1' },
    { id: 2, icon: '1F3AF', labelKey: 'level.balloons.2' },
    { id: 3, icon: '1F680', labelKey: 'level.balloons.3' },
  ],
  input: () => 'pointer',
  component: Balloons,
}
