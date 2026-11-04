import type { GameModule } from '../types'
import LetterHunt from './LetterHunt.svelte'

export const letterHunt: GameModule = {
  id: 'letter-hunt',
  icon: '1F524',
  titleKey: 'game.letter-hunt.title',
  levels: [
    { id: 1, icon: '1F50D', labelKey: 'level.letter-hunt.1' },
    { id: 2, icon: '1F4A1', labelKey: 'level.letter-hunt.2' },
    { id: 3, icon: '1F3AF', labelKey: 'level.letter-hunt.3' },
    { id: 4, icon: '1F388', labelKey: 'level.letter-hunt.4' },
    { id: 5, icon: '1F520', labelKey: 'level.letter-hunt.5' },
  ],
  input: () => 'keyboard',
  isDiscover: (level) => level === 1,
  component: LetterHunt,
}
