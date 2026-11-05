import { praiseKey } from '../shared/praise'
import { noteName } from '../shared/music'
import { TUNES, type Tune } from '../melody/logic'

/** Treble clef stave: five lines `step * 2` apart; `bottom` is the E4 line. */
export const STAVE = { left: 250, right: 1350, bottom: 560, step: 20 }
/** Vertical centre of a note (scale degree 0 = C4 ... 11 = G5). */
export const noteY = (degree: number): number => STAVE.bottom + 2 * STAVE.step - degree * STAVE.step
export const needsLedger = (degree: number): boolean => degree === 0

export type Round =
  | { kind: 'find'; id: string; degree: number; colored: boolean }
  | { kind: 'tune'; id: string; tune: Tune }

/** Levels 2 and 3 show one note to find (coloured in level 2), level 4 a whole tune. */
export function makeRound(level: number, rng: () => number, previous?: string): Round {
  for (let tries = 0; ; tries++) {
    const r = build(level, rng)
    if (r.id !== previous || tries > 100) return r
  }
}
function build(level: number, rng: () => number): Round {
  if (level === 4) {
    const t = TUNES[Math.floor(rng() * TUNES.length)]
    return { kind: 'tune', id: `tune.${t.id}`, tune: t }
  }
  const degree = Math.floor(rng() * 8)
  return { kind: 'find', id: `find.${degree}`, degree, colored: level === 2 }
}

/** A key answers by its note name: there is one key per name on the typed keyboard, but two C keys on the piano. */
export const keyMatches = (target: number, key: number): boolean => noteName(target) === noteName(key)

export const askSpeech = (r: Round): string[] => (r.kind === 'find' ? [`notes.ask.${noteName(r.degree)}`] : ['notes.ask.4'])
export const hintSpeech = (r: Round): string[] =>
  r.kind === 'find' ? ['hint.not_quite', `notes.ask.${noteName(r.degree)}`, 'hint.glow'] : ['hint.not_quite', 'notes.hint.next', 'hint.glow']
export const winSpeech = (r: Round, rng: () => number): string[] => (r.kind === 'tune' ? [praiseKey(rng), `melody.tune.${r.tune.id}`] : [praiseKey(rng)])
