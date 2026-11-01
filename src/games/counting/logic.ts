import { praiseKey } from '../shared/praise'

export interface Pt { x: number; y: number }
export interface Box { x: number; y: number; w: number; h: number }

/** Things to count, OpenMoji code and the plural for the task. */
export const THINGS = [
  { code: '1F34E', plural: 'Äpfel' }, { code: '26BD', plural: 'Bälle' }, { code: '1F41F', plural: 'Fische' },
  { code: '1F337', plural: 'Blumen' }, { code: '2B50', plural: 'Sterne' }, { code: '1F697', plural: 'Autos' },
  { code: '2764', plural: 'Herzen' }, { code: '1F353', plural: 'Erdbeeren' }, { code: '1F388', plural: 'Ballons' },
]

export interface LevelSpec { kind: 'count' | 'compare' | 'gap' | 'order'; max?: number }
export const LEVELS: LevelSpec[] = [{ kind: 'count', max: 5 }, { kind: 'count', max: 10 }, { kind: 'compare' }, { kind: 'gap' }, { kind: 'order' }]

/** An answer tile of the number-line level: scattered, never in line with the number line. */
export interface Choice { n: number; x: number; y: number; rot: number }
export const GAP_BOX: Box = { x: 120, y: 520, w: 1360, h: 440 }
export const GAP_TILE = 120

export type Round =
  | { kind: 'count'; id: string; thing: string; n: number; positions: Pt[]; frame: boolean }
  | { kind: 'compare'; id: string; thing: string; a: number; b: number; ask: 'more' | 'less'; answer: 0 | 1; posA: Pt[]; posB: Pt[] }
  | { kind: 'gap'; id: string; gaps: number[]; choices: Choice[] }
  | { kind: 'order'; id: string; cards: number[] }

const pick = <T>(xs: T[], rng: () => number): T => xs[Math.floor(rng() * xs.length)]
const between = (lo: number, hi: number, rng: () => number) => lo + Math.floor(rng() * (hi - lo + 1))

/** `n` centres at least `size` apart, with the whole object (size x size) inside the box. */
export function scatter(n: number, rng: () => number, box: Box, size: number): Pt[] {
  const half = size / 2
  for (let attempt = 0; attempt < 60; attempt++) {
    const ps: Pt[] = []
    for (let i = 0; i < n; i++) {
      let placed = false
      for (let t = 0; t < 80 && !placed; t++) {
        const p = { x: box.x + half + rng() * (box.w - size), y: box.y + half + rng() * (box.h - size) }
        if (ps.every((q) => Math.hypot(p.x - q.x, p.y - q.y) >= size * 1.05)) { ps.push(p); placed = true }
      }
      if (!placed) break
    }
    if (ps.length === n) return ps
  }
  return grid(n, box, size) // crowded box: a plain grid always fits
}

function grid(n: number, box: Box, size: number): Pt[] {
  const cols = Math.max(1, Math.floor(box.w / size))
  return Array.from({ length: n }, (_, i) => ({ x: box.x + size / 2 + (i % cols) * size, y: box.y + size / 2 + Math.floor(i / cols) * size }))
}

/** Two rows of five slots (like a ten-frame), each object a little off its slot. */
export function tenFrame(n: number, rng: () => number, box: Box, size: number): Pt[] {
  const gap = (box.w - 5 * size) / 4
  const step = Math.min(gap + size, size + 40)
  const left = box.x + (box.w - (4 * step + size)) / 2
  const top = box.y + (box.h - (size * 2 + 60)) / 2
  const jitter = Math.min(14, (step - size) / 3)
  return Array.from({ length: n }, (_, i) => ({
    x: left + size / 2 + (i % 5) * step + (rng() - 0.5) * 2 * jitter,
    y: top + size / 2 + Math.floor(i / 5) * (size + 60) + (rng() - 0.5) * 2 * jitter,
  }))
}

export const COUNT_BOX: Box = { x: 150, y: 160, w: 1300, h: 600 }
export const COUNT_SIZE = 130
export const PANEL_A: Box = { x: 70, y: 200, w: 700, h: 560 }
export const PANEL_B: Box = { x: 830, y: 200, w: 700, h: 560 }
export const PANEL_SIZE = 110

/** A new round for the level, never equal to `previous`. `roundNo` (0, 1, 2 ...) lets a level grow harder. */
export function makeRound(level: number, rng: () => number, previous: string | undefined, roundNo: number): Round {
  const spec = LEVELS[level - 1]
  for (let tries = 0; ; tries++) {
    const r = build(spec, rng, roundNo)
    if (r.id !== previous || tries > 100) return r
  }
}

function build(spec: LevelSpec, rng: () => number, roundNo: number): Round {
  switch (spec.kind) {
    case 'count': {
      const n = between(1, spec.max!, rng)
      const thing = pick(THINGS, rng).code
      const frame = spec.max === 10 && roundNo < 3
      const positions = frame ? tenFrame(n, rng, COUNT_BOX, COUNT_SIZE) : scatter(n, rng, COUNT_BOX, COUNT_SIZE)
      return { kind: 'count', id: `count.${n}.${thing}`, thing, n, positions, frame }
    }
    case 'compare': {
      const a = between(1, 9, rng)
      let b = between(1, 8, rng)
      if (b >= a) b++
      const ask = rng() < 0.5 ? 'more' : 'less'
      const answer = (ask === 'more' ? (a > b ? 0 : 1) : (a < b ? 0 : 1)) as 0 | 1
      const thing = pick(THINGS, rng).code
      return { kind: 'compare', id: `compare.${a}.${b}.${ask}`, thing, a, b, ask, answer, posA: scatter(a, rng, PANEL_A, PANEL_SIZE), posB: scatter(b, rng, PANEL_B, PANEL_SIZE) }
    }
    case 'gap': {
      const first = between(0, 10, rng)
      const gaps = [first]
      if (roundNo >= 3 && rng() < 0.5) { let g = between(0, 9, rng); if (g >= first) g++; gaps.push(g) }
      const others = Array.from({ length: 11 }, (_, i) => i).filter((i) => !gaps.includes(i))
      shuffleAny(others, rng)
      const nums = [...gaps, ...others.slice(0, gaps.length + 3 - gaps.length)]
      shuffleAny(nums, rng)
      const pos = scatter(nums.length, rng, GAP_BOX, GAP_TILE + 24)
      const choices = nums.map((n, i) => ({ n, x: pos[i].x, y: pos[i].y, rot: Math.round((rng() - 0.5) * 16) }))
      return { kind: 'gap', id: `gap.${gaps.join('.')}`, gaps, choices }
    }
    case 'order': {
      const n = roundNo < 2 ? 3 : roundNo < 5 ? 4 : 5
      const pool = Array.from({ length: 11 }, (_, i) => i)
      const cards: number[] = []
      while (cards.length < n) cards.push(pool.splice(Math.floor(rng() * pool.length), 1)[0])
      shuffleUnsorted(cards, rng)
      return { kind: 'order', id: `order.${cards.join('.')}`, cards }
    }
  }
}

function shuffleAny<T>(a: T[], rng: () => number): void {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
}

/** Fisher-Yates shuffle that never leaves the cards in ascending order. */
export function shuffleUnsorted(a: number[], rng: () => number): void {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  if (a.every((c, k) => k === 0 || c > a[k - 1])) a.reverse()
}

/** The slot (0 = leftmost) a card belongs to. */
export const slotOf = (cards: number[], card: number): number => [...cards].sort((a, b) => a - b).indexOf(card)

export function askSpeech(r: Round): string[] {
  switch (r.kind) {
    case 'count': return [`countask.${r.thing}`]
    case 'compare': return [`counting.${r.ask}`]
    case 'gap': return ['counting.gap']
    case 'order': return ['counting.order']
  }
}
/** After a mistake: a gentle line that names the right answer. `step` is the gap being asked. */
export function hintSpeech(r: Round, step: number): string[] {
  switch (r.kind) {
    case 'count': return ['hint.not_quite', `counthint.${r.n}`, 'hint.glow']
    case 'compare': return ['hint.not_quite', `counting.hint.${r.ask}`, 'hint.glow']
    case 'gap': return ['hint.not_quite', `gaphint.${r.gaps[step]}`, 'hint.glow']
    case 'order': return ['hint.not_quite', 'counting.hint.order', 'hint.glow']
  }
}
export const winSpeech = (rng: () => number): string[] => [praiseKey(rng)]
