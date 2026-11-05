import type { GameModule } from '../types'
import Planets from './Planets.svelte'

export const planets: GameModule = {
  id: 'planets',
  icon: '1FA90',
  titleKey: 'game.planets.title',
  levels: [
    { id: 1, icon: '1F50D', labelKey: 'level.planets.1' },
    { id: 2, icon: '1F3AF', labelKey: 'level.planets.2' },
    { id: 3, icon: '1F504', labelKey: 'level.planets.3' },
    { id: 4, icon: '1F418', labelKey: 'level.planets.4' },
  ],
  isFree: (level) => level === 1,
  input: () => 'pointer',
  isDiscover: (level) => level === 1,
  component: Planets,
}
