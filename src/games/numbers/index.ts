import type { GameModule } from '../types'
import Numbers from './Numbers.svelte'

export const numbers: GameModule = {
  id: 'numbers',
  icon: '1F522',
  titleKey: 'game.numbers.title',
  levels: [
    { id: 1, icon: '1F50D', labelKey: 'level.numbers.1' },
    { id: 2, icon: '1F4A1', labelKey: 'level.numbers.2' },
    { id: 3, icon: '1F34E', labelKey: 'level.numbers.3' },
    { id: 4, icon: '1F353', labelKey: 'level.numbers.4' },
  ],
  input: () => 'keyboard',
  isDiscover: (level) => level === 1,
  component: Numbers,
}
