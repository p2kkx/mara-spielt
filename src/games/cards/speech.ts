import { praiseKey } from '../shared/praise'

export const askSpeech = (level: number): string[] => [`cards.ask.${level}`]
export const winSpeech = (rng: () => number): string[] => [praiseKey(rng)]
