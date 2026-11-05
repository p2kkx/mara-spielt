import type { GameModule } from '../types'
import Counting from './Counting.svelte'

export const counting: GameModule = {
  id: 'counting',
  icon: '1F9EE',
  titleKey: 'game.counting.title',
  levels: [
    { id: 1, icon: '1F34E', labelKey: 'level.counting.1' },
    { id: 2, icon: '1F51F', labelKey: 'level.counting.2' },
    { id: 3, icon: '2696', labelKey: 'level.counting.3' },
    { id: 4, icon: '1F4CF', labelKey: 'level.counting.4' },
    { id: 5, icon: '1F522', labelKey: 'level.counting.5' },
  ],
  input: (level) => (level === 3 || level === 5 ? 'pointer' : 'both'),
  component: Counting,
}
