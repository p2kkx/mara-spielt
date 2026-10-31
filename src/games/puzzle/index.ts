import type { GameModule } from '../types'
import Puzzle from './Puzzle.svelte'

export const puzzle: GameModule = {
  id: 'puzzle',
  icon: '1F9E9',
  titleKey: 'game.puzzle.title',
  levels: [
    { id: 1, icon: '1F331', labelKey: 'level.puzzle.1' },
    { id: 2, icon: '1F337', labelKey: 'level.puzzle.2' },
    { id: 3, icon: '1F33B', labelKey: 'level.puzzle.3' },
    { id: 4, icon: '1F333', labelKey: 'level.puzzle.4' },
  ],
  component: Puzzle,
}
