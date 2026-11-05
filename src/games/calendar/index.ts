import type { GameModule } from '../types'
import Calendar from './Calendar.svelte'

export const calendar: GameModule = {
  id: 'calendar',
  icon: '1F4C5',
  titleKey: 'game.calendar.title',
  levels: [
    { id: 1, icon: '1F522', labelKey: 'level.calendar.1' },
    { id: 2, icon: '1F4C6', labelKey: 'level.calendar.2' },
    { id: 3, icon: '1F4C5', labelKey: 'level.calendar.3' },
  ],
  input: () => 'pointer',
  component: Calendar,
}
