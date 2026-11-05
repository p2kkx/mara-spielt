import type { GameModule } from '../types'
import Hexfall from './Hexfall.svelte'

export const hexfall: GameModule = {
  id: 'hexfall',
  icon: '2B22',
  titleKey: 'game.hexfall.title',
  levels: [
    { id: 1, icon: '1F40C', labelKey: 'level.hexfall.1' },
    { id: 2, icon: '1F422', labelKey: 'level.hexfall.2' },
    { id: 3, icon: '1F407', labelKey: 'level.hexfall.3' },
  ],
  // endless play with a star per 10 cleared hexes: the parent play timer may stop it
  isFree: () => true,
  component: Hexfall,
}
