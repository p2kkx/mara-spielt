import type { GameModule } from '../types'
import Melody from './Melody.svelte'

export const melody: GameModule = {
  id: 'melody',
  icon: '1F3B5',
  titleKey: 'game.melody.title',
  levels: [
    { id: 1, icon: '1F446', labelKey: 'level.melody.1' },
    { id: 2, icon: '1F58C', labelKey: 'level.melody.2' },
    { id: 3, icon: '1F3BC', labelKey: 'level.melody.3' },
  ],
  isFree: (level) => level < 3,
  input: () => 'pointer',
  component: Melody,
}
