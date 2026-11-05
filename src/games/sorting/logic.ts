import { praiseKey } from '../shared/praise'
import thingsData from '../../content/things.json'

export type Look =
  | { type: 'ball'; color: string }
  | { type: 'pic'; code: string; size: 'big' | 'small' }
  | { type: 'card'; n: number }
  | { type: 'shape'; shape: 'circle' | 'square' | 'triangle'; color: 'red' | 'blue' }

export interface Thing { id: number; look: Look; box: string; kind?: string }
export interface Box { id: string; label: Look | { type: 'digit'; n: number } | { type: 'other' } }
export interface Round { boxes: Box[]; things: Thing[] }

export const COLORS: Record<string, string> = { red: '#e53935', blue: '#1e88e5', yellow: '#fdd835', green: '#43a047' }
const SHAPES = ['circle', 'square', 'triangle'] as const
const COLS2 = ['red', 'blue'] as const
/** Fantasy and ambiguous things stay out of the kinds level. */
const AMBIGUOUS = new Set(['Drache', 'Überraschungsei', 'Qualle', 'Krake'])
const KIND_ICON: Record<string, string> = { animal: '1F431', food: '1F34E', vehicle: '1F697' }
const THINGS = (thingsData as { word: string; image: string; kind: string }[]).filter((t) => KIND_ICON[t.kind] && !AMBIGUOUS.has(t.word))
/** Pictures that look clearly the same at two sizes. */
const SIZE_PICS = ['1F418', '1F34E', '1F697', '1F431', '1F3E0', '1F333']

const pick = <T>(xs: T[], rng: () => number): T => xs[Math.floor(rng() * xs.length)]
const between = (lo: number, hi: number, rng: () => number) => lo + Math.floor(rng() * (hi - lo + 1))
function shuffle<T>(xs: T[], rng: () => number): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

/** `total` things spread over the boxes so that every box gets at least two. */
function spread(boxIds: string[], total: number, rng: () => number): string[] {
  const out = boxIds.flatMap((b) => [b, b])
  while (out.length < total) out.push(pick(boxIds, rng))
  return shuffle(out, rng)
}

/** A round for the level; `roundNo` makes the first rounds easier (two boxes before three). */
export function makeRound(level: number, rng: () => number, roundNo: number): Round {
  const three = roundNo >= 3
  switch (level) {
    case 1: {
      const colors = shuffle(Object.keys(COLORS), rng).slice(0, three ? 3 : 2)
      const owners = spread(colors, three ? 9 : between(6, 8, rng), rng)
      return { boxes: colors.map((c) => ({ id: c, label: { type: 'ball', color: c } })), things: owners.map((c, id) => ({ id, box: c, look: { type: 'ball', color: c } })) }
    }
    case 2: {
      const code = pick(SIZE_PICS, rng)
      const owners = spread(['big', 'small'], between(6, 8, rng), rng)
      return { boxes: [{ id: 'big', label: { type: 'pic', code: '1F418', size: 'big' } }, { id: 'small', label: { type: 'pic', code: '1F42D', size: 'small' } }], things: owners.map((s, id) => ({ id, box: s, look: { type: 'pic', code, size: s as 'big' | 'small' } })) }
    }
    case 3: {
      const kinds = shuffle(Object.keys(KIND_ICON), rng).slice(0, three ? 3 : 2)
      const owners = spread(kinds, three ? 9 : between(6, 8, rng), rng)
      const used = new Set<string>()
      return {
        boxes: kinds.map((k) => ({ id: k, label: { type: 'pic', code: KIND_ICON[k], size: 'big' } })),
        things: owners.map((k, id) => {
          const t = pick(THINGS.filter((x) => x.kind === k && !used.has(x.image)), rng)
          used.add(t.image)
          return { id, box: k, kind: k, look: { type: 'pic', code: t.image, size: 'big' } }
        }),
      }
    }
    case 4: {
      const owners = spread(['1', '2', '3'], three ? 9 : between(6, 8, rng), rng)
      return { boxes: ['1', '2', '3'].map((n) => ({ id: n, label: { type: 'digit', n: Number(n) } })), things: owners.map((n, id) => ({ id, box: n, look: { type: 'card', n: Number(n) } })) }
    }
    default: {
      const color = pick([...COLS2], rng)
      const shape = pick([...SHAPES], rng)
      const ruleId = `rule.${color}.${shape}`
      const total = between(6, 9, rng)
      const things: Thing[] = []
      const yes = between(2, Math.min(4, total - 2), rng)
      for (let i = 0; i < total; i++) {
        let look: Look
        if (i < yes) look = { type: 'shape', shape, color }
        else { // anything that is not the rule shape in the rule colour
          do look = { type: 'shape', shape: pick([...SHAPES], rng), color: pick([...COLS2], rng) }
          while (look.shape === shape && look.color === color)
        }
        things.push({ id: i, look, box: i < yes ? ruleId : 'other' })
      }
      return { boxes: [{ id: ruleId, label: { type: 'shape', shape, color } }, { id: 'other', label: { type: 'other' } }], things: shuffle(things, rng).map((t, id) => ({ ...t, id })) }
    }
  }
}

export const askKey = (level: number, r: Round): string => (level === 5 ? `sorting.ask.${r.boxes[0].id}` : `sorting.ask.${level}`)
/** What a box says when the pointer rests on it. */
export function boxSpeech(b: Box): string {
  if (b.label.type === 'digit') return `numwin.${b.label.n}`
  return `sortbox.${b.id}`
}
/** After a wrong box: a gentle line that names the rule. */
export function hintSpeech(r: Round, t: Thing): string[] {
  const l = t.look
  switch (l.type) {
    case 'ball': return ['hint.not_quite', `sorthint.color.${l.color}`, 'hint.glow']
    case 'pic': return ['hint.not_quite', t.kind ? `sorthint.kind.${t.kind}` : `sorthint.size.${l.size}`, 'hint.glow']
    case 'card': return ['hint.not_quite', `sorthint.count.${l.n}`, 'hint.glow']
    case 'shape': return ['hint.not_quite', t.box === 'other' ? 'sorthint.rule.no' : 'sorthint.rule.yes', 'hint.glow']
  }
  void r
}
export const winSpeech = (rng: () => number): string[] => [praiseKey(rng)]
