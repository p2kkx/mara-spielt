import type { GameModule } from '../types'
import NotesGame from './NotesGame.svelte'

export const notes: GameModule = {
  id: 'notes',
  icon: '1F3BC',
  titleKey: 'game.notes.title',
  levels: [
    { id: 1, icon: '1F50D', labelKey: 'level.notes.1' },
    { id: 2, icon: '1F308', labelKey: 'level.notes.2' },
    { id: 3, icon: '1F3BC', labelKey: 'level.notes.3' },
    { id: 4, icon: '1F3B6', labelKey: 'level.notes.4' },
    { id: 5, icon: '1F407', labelKey: 'level.notes.5' },
  ],
  isFree: (level) => level === 1,
  isDiscover: (level) => level === 1,
  component: NotesGame,
}
