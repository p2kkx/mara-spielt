import type { GameModule } from '../types'
import Anlaut from './Anlaut.svelte'

export const anlaut: GameModule = {
  id: 'anlaut',
  icon: '1F442',
  titleKey: 'game.anlaut.title',
  levels: [
    { id: 1, icon: '1F4A1', labelKey: 'level.anlaut.1' },
    { id: 2, icon: '1F34E', labelKey: 'level.anlaut.2' },
    { id: 3, icon: '1F680', labelKey: 'level.anlaut.3' },
  ],
  input: () => 'pointer',
  component: Anlaut,
}
