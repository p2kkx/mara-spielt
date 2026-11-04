import type { GameModule } from '../types'
import DigMaze from './DigMaze.svelte'

export const dig: GameModule = {
  id: 'dig',
  icon: '1F69C',
  titleKey: 'game.dig.title',
  levels: [
    { id: 1, icon: '1F3C1', labelKey: 'level.dig.1' },
    { id: 2, icon: '1F9ED', labelKey: 'level.dig.2' },
  ],
  component: DigMaze,
}
