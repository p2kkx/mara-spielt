import type { GameModule } from '../types'
import Cards from './Cards.svelte'

export const cards: GameModule = {
  id: 'cards',
  icon: '1F0CF',
  titleKey: 'game.cards.title',
  levels: [
    { id: 1, icon: '1F6CE', labelKey: 'level.cards.1' },
    { id: 2, icon: '1F426', labelKey: 'level.cards.2' },
    { id: 3, icon: '1F534', labelKey: 'level.cards.3' },
  ],
  input: (level) => (level === 1 ? 'both' : 'pointer'),
  component: Cards,
}
