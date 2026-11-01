import type { GameModule } from '../types'
import Pricking from './Pricking.svelte'

export const pricking: GameModule = {
  id: 'pricking',
  icon: '1F4CC',
  titleKey: 'game.pricking.title',
  levels: [
    { id: 1, icon: '1F534', labelKey: 'level.pricking.1' },
    { id: 2, icon: '1F535', labelKey: 'level.pricking.2' },
  ],
  component: Pricking,
}
