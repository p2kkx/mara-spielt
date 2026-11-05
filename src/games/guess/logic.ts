import { praiseKey } from '../shared/praise'
import thingsData from '../../content/things.json'

export interface Thing { word: string; image: string; kind: string }
export interface Option extends Thing { correct: boolean }
export interface Round { thing: Thing; options: Option[] }
export interface LevelSpec { options: number; sameKind: boolean }

const THINGS = thingsData as Thing[]

/** 1: three very different things. 2: three things of one kind. 3: four things of one kind. */
export const LEVELS: LevelSpec[] = [
  { options: 3, sameKind: false },
  { options: 3, sameKind: true },
  { options: 4, sameKind: true },
]

function shuffle<T>(items: T[], rng: () => number): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function buildRound(level: number, rng: () => number, previousWord?: string): Round {
  const spec = LEVELS[level - 1]
  const thing = shuffle(THINGS.filter((t) => t.word !== previousWord), rng)[0]
  const candidates = shuffle(THINGS.filter((t) => t.word !== thing.word && (spec.sameKind ? t.kind === thing.kind : t.kind !== thing.kind)), rng)
  const others: Thing[] = []
  for (const c of candidates) {
    if (others.length === spec.options - 1) break
    // On the easy level the wrong fields come from different kinds, so each is a different kind as well.
    if (!spec.sameKind && others.some((o) => o.kind === c.kind)) continue
    others.push(c)
  }
  // Not enough different kinds (only three kinds exist besides the thing's own): fill up from what is left.
  for (const c of candidates) {
    if (others.length === spec.options - 1) break
    if (!others.includes(c)) others.push(c)
  }
  return { thing, options: shuffle([{ ...thing, correct: true }, ...others.map((o) => ({ ...o, correct: false }))], rng) }
}

/* One clip per sentence. guess.* and say.* are texts only until the audio is approved. */
export const askSpeech = (): string[] => ['guess.ask']
export const sayWord = (word: string): string[] => [`say.${word}`]
export const hintSpeech = (): string[] => ['hint.not_quite', 'guess.ask']
export const winSpeech = (word: string, rng: () => number): string[] => [praiseKey(rng), `say.${word}`]
