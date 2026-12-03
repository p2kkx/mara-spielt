import type { GameModule } from '../types'
import Pricking from './Pricking.svelte'

export const pricking: GameModule = {
  id: 'pricking',
  icon: '1F4CC',
  titleKey: 'game.pricking.title',
  levels: [
    { id: 1, icon: 'PRICK-1', labelKey: 'level.pricking.1' },
    { id: 2, icon: 'PRICK-2', labelKey: 'level.pricking.2' },
    { id: 3, icon: 'PRICK-3', labelKey: 'level.pricking.3' },
    { id: 4, icon: 'PRICK-4', labelKey: 'level.pricking.4' },
    { id: 5, icon: 'PRICK-5', labelKey: 'level.pricking.5' },
  ],
  input: () => 'pointer',
  component: Pricking,
}
