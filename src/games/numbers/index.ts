import type { GameModule } from '../types'
import NumbersGame from './NumbersGame.svelte'

export const numbers: GameModule = {
  id: 'numbers',
  icon: '1F522',
  titleKey: 'game.numbers.title',
  levels: [
    { id: 1, icon: '1F50D', labelKey: 'level.numbers.1' },
    { id: 2, icon: '1F4A1', labelKey: 'level.numbers.2' },
    { id: 3, icon: '1F34E', labelKey: 'level.numbers.3' },
    { id: 4, icon: '1F353', labelKey: 'level.numbers.4' },
    { id: 5, icon: '0036-FE0F-20E3', labelKey: 'level.sixnine.1' },
    { id: 6, icon: '0039-FE0F-20E3', labelKey: 'level.sixnine.2' },
    { id: 7, icon: '26BD', labelKey: 'level.sixnine.3' },
  ],
  input: (level) => (level <= 4 ? 'keyboard' : 'pointer'),
  isDiscover: (level) => level === 1,
  component: NumbersGame,
}
