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
    { id: 5, icon: '1F984', labelKey: 'level.puzzle.5' },
    { id: 6, icon: '1F680', labelKey: 'level.puzzle.6' },
    { id: 7, icon: '1F451', labelKey: 'level.puzzle.7' },
    { id: 8, icon: '1F525', labelKey: 'level.puzzle.8' },
    { id: 9, icon: '1F3C6', labelKey: 'level.puzzle.9' },
    { id: 10, icon: '1F48E', labelKey: 'level.puzzle.10' },
  ],
  input: () => 'pointer',
  component: Puzzle,
}
