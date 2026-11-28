import type { GameModule } from '../types'
import Tiles from './Tiles.svelte'

export const tiles: GameModule = {
  id: 'tiles',
  icon: 'TILES-GAME',
  titleKey: 'game.tiles.title',
  levels: [
    { id: 1, icon: '0031-FE0F-20E3', labelKey: 'level.tiles.1' },
    { id: 2, icon: '0032-FE0F-20E3', labelKey: 'level.tiles.2' },
    { id: 3, icon: '0033-FE0F-20E3', labelKey: 'level.tiles.3' },
  ],
  input: () => 'pointer',
  component: Tiles,
}
