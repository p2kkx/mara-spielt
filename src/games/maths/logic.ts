import { SHOW_ANSWER_AFTER } from '../shared/hints'
import { praiseKey } from '../shared/praise'

export type Kind = 'add' | 'sub' | 'bond' | 'groups'
export interface Task {
  kind: Kind
  id: string
  /** First number: items at the start, filled cells (bond) or plates (groups). */
  a: number
  /** Second number: items that come or go, the target (10) for a bond, or items per plate. */
  b: number
  op: '+' | '-' | '×'
  answer: number
  /** OpenMoji code of the thing in the picture. */
  picture: string
}

const ADDABLE = ['1F34E', '26BD', '1F41F', '1F337', '2B50', '1F697', '2764', '1F353', '1F388']
/** Things that can fly or run away. */
const FLIERS = ['1F426', '1F98B', '1F41D']

const pick = <T>(xs: T[], rng: () => number): T => xs[Math.floor(rng() * xs.length)]
const between = (lo: number, hi: number, rng: () => number) => lo + Math.floor(rng() * (hi - lo + 1))

export const KINDS: Kind[][] = [['add'], ['sub'], ['add', 'sub'], ['bond'], ['groups']]

/** A new task for the level, never equal to `previous`. Answers and pictures stay within 0..10. */
export function makeTask(level: number, rng: () => number, previous?: string): Task {
  for (let tries = 0; ; tries++) {
    const t = build(pick(KINDS[level - 1], rng), level, rng)
    if (t.id !== previous || tries > 100) return t
  }
}

function build(kind: Kind, level: number, rng: () => number): Task {
  switch (kind) {
    case 'add': {
      const max = level === 1 ? 5 : 10
      const a = between(1, max - 1, rng)
      const b = between(1, max - a, rng)
      const picture = pick(ADDABLE, rng)
      return { kind, id: `add.${a}.${b}.${picture}`, a, b, op: '+', answer: a + b, picture }
    }
    case 'sub': {
      const a = between(2, level === 2 ? 5 : 10, rng)
      const b = between(1, a, rng)
      const picture = pick(FLIERS, rng)
      return { kind, id: `sub.${a}.${b}.${picture}`, a, b, op: '-', answer: a - b, picture }
    }
    case 'bond': {
      const a = between(1, 9, rng)
      return { kind, id: `bond.${a}`, a, b: 10, op: '+', answer: 10 - a, picture: '' }
    }
    default: {
      const a = between(2, 3, rng)
      const b = between(2, 3, rng)
      return { kind: 'groups', id: `groups.${a}.${b}`, a, b, op: '×', answer: a * b, picture: '1F36A' }
    }
  }
}

/** The sum as digits under the pictures. */
export function caption(t: Task): string {
  if (t.kind === 'bond') return `${t.a} + ? = 10`
  return `${t.a} ${t.op === '-' ? '−' : t.op} ${t.b} = ?`
}

/** The picture sentence, then the sum as its own sentence (not for number bonds). */
export const askSpeech = (t: Task): string[] =>
  t.kind === 'bond' ? ['maths.bond'] : [`maths.${t.kind}`, `sumask.${t.a}.${t.kind === 'add' ? 'plus' : t.kind === 'sub' ? 'minus' : 'mal'}.${t.b}`]
/** `misses`: wrong tries in this task so far, this one included. The answer is only told from the third on. */
export const hintSpeech = (t: Task, misses: number): string[] =>
  misses < SHOW_ANSWER_AFTER ? ['hint.not_quite', 'hint.try_again'] : ['hint.not_quite', `answerhint.${t.answer}`, 'hint.glow']
export const winSpeech = (rng: () => number): string[] => [praiseKey(rng)]
