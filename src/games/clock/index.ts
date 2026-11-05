import type { GameModule } from '../types'
import Clock from './Clock.svelte'

export const clock: GameModule = {
  id: 'clock',
  icon: '1F550',
  titleKey: 'game.clock.title',
  levels: [
    { id: 1, icon: '1F552', labelKey: 'level.clock.1' },
    { id: 2, icon: '1F55E', labelKey: 'level.clock.2' },
    { id: 3, icon: '1F553', labelKey: 'level.clock.3' },
    { id: 4, icon: '1F561', labelKey: 'level.clock.4' },
  ],
  component: Clock,
}
