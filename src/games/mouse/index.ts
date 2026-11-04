import type { GameModule } from '../types'
import Mouse from './Mouse.svelte'

export const mouse: GameModule = {
  id: 'mouse',
  icon: '1F5B1',
  titleKey: 'game.mouse.title',
  levels: [
    { id: 1, icon: '1F448', labelKey: 'level.mouse.1' },
    { id: 2, icon: '1F449', labelKey: 'level.mouse.2' },
    { id: 3, icon: '2194', labelKey: 'level.mouse.3' },
    { id: 4, icon: '1F504', labelKey: 'level.mouse.4' },
  ],
  input: () => 'pointer',
  component: Mouse,
}
