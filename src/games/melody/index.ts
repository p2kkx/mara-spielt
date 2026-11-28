import type { GameModule } from '../types'
import MelodyGame from './MelodyGame.svelte'

export const melody: GameModule = {
  id: 'melody',
  icon: '1F3B5',
  titleKey: 'game.melody.title',
  levels: [
    { id: 1, icon: '1F446', labelKey: 'level.melody.1' },
    { id: 2, icon: '1F58C', labelKey: 'level.melody.2' },
    { id: 3, icon: '1F3BC', labelKey: 'level.melody.3' },
    { id: 4, icon: 'NOTE-LENGTHS', labelKey: 'level.melody.4' },
    { id: 5, icon: 'ACID-303', labelKey: 'level.melody.5' },
  ],
  // levels 1, 2, 4 and 5 are free play (a star for a new melody); level 3 plays a tune
  isFree: (level) => level !== 3,
  sandbox: (level) => level !== 3,
  input: () => 'pointer',
  component: MelodyGame,
}
