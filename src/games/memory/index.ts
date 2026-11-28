import type { GameModule } from '../types'
import Memory from './Memory.svelte'

export const memory: GameModule = {
  id: 'memory',
  icon: 'MEMORY-GAME',
  titleKey: 'game.memory.title',
  levels: [
    { id: 1, icon: '1F95A', labelKey: 'level.memory.1' },
    { id: 2, icon: '1F423', labelKey: 'level.memory.2' },
    { id: 3, icon: '1F425', labelKey: 'level.memory.3' },
    { id: 4, icon: '1F414', labelKey: 'level.memory.4' },
    { id: 5, icon: '1F520', labelKey: 'level.memory.5' },
    { id: 6, icon: '1F524', labelKey: 'level.memory.6' },
  ],
  input: () => 'pointer',
  component: Memory,
}
