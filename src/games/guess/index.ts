import type { GameModule } from '../types'
import Guess from './Guess.svelte'

export const guess: GameModule = {
  id: 'guess',
  icon: '2753',
  titleKey: 'game.guess.title',
  levels: [
    { id: 1, icon: '1F4A1', labelKey: 'level.guess.1' },
    { id: 2, icon: '1F34E', labelKey: 'level.guess.2' },
    { id: 3, icon: '1F680', labelKey: 'level.guess.3' },
  ],
  input: () => 'pointer',
  component: Guess,
}
