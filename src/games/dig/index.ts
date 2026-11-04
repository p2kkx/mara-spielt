import type { GameModule } from '../types'
import Dig from './Dig.svelte'

export const dig: GameModule = {
  id: 'dig',
  icon: '1F69C',
  titleKey: 'game.dig.title',
  levels: [
    { id: 1, icon: '1F3C1', labelKey: 'level.dig.1' },
    { id: 2, icon: '1F9ED', labelKey: 'level.dig.2' },
    { id: 3, icon: '1F40D', labelKey: 'level.dig.3' },
    { id: 4, icon: '1F409', labelKey: 'level.dig.4' },
  ],
  isEndless: (level) => level >= 3,
  component: Dig,
}
