import type { GameModule } from '../types'
import Shadow from './Shadow.svelte'

export const shadow: GameModule = {
  id: 'shadow',
  icon: '1F465',
  titleKey: 'game.shadow.title',
  levels: [
    { id: 1, icon: '1F4A1', labelKey: 'level.shadow.1' },
    { id: 2, icon: '1F34E', labelKey: 'level.shadow.2' },
    { id: 3, icon: '1F680', labelKey: 'level.shadow.3' },
  ],
  input: () => 'pointer',
  component: Shadow,
}
