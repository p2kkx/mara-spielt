import type { GameModule } from '../types'
import SnakeGame from './SnakeGame.svelte'

export const snake: GameModule = {
  id: 'snake',
  icon: '1F40D',
  titleKey: 'game.snake.title',
  levels: [
    { id: 1, icon: '1F40D', labelKey: 'level.snake.1' },
    { id: 2, icon: '1F409', labelKey: 'level.snake.2' },
  ],
  isEndless: () => true,
  component: SnakeGame,
}
