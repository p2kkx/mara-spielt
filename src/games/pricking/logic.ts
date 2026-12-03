import { thingKey } from '../shared/thingSpeech'
import { filterOn } from '../../content/gallery'
import { praiseKey } from '../shared/praise'
import pictureData from '../../content/pricking-pictures.json'
import { glyphMotifs } from './glyphs'

export interface Point { x: number; y: number }
/** One pen movement: an open line (letters, digits, clock hands) or a closed loop. */
export interface Stroke { pts: Point[]; closed: boolean }
/**
 * A shape is a closed `outline`; letters, digits and clocks are `strokes`.
 * `emoji` is the picture that "comes alive" (a function for letters, which need the loaded word list).
 */
export interface Motif { outline?: Point[]; strokes?: Stroke[]; emoji: string | (() => string); /** Outline pictures: the inner strokes (every stroke after the first) are dropped, smallest first, when their dots would touch. */ optionalInner?: boolean }
/** Either a fixed number of dots, or as many as fit with `spacing` px between neighbours. */
export interface LevelSpec { dots?: number; spacing?: number; radius: number }

/** The board on the stage (px) and how many px one unit of the 0–100 drawing space is. */
export const AREA = { x: 400, y: 170, w: 800, h: 800 }
export const SCALE = 8

/** Level 1: ten large dots (80 px). Level 2: twelve of 64 px. Levels 3 to 5: many dots in a row, closer each time and smaller each time (56, 48, 40 px: careful work). */
export const LEVELS: LevelSpec[] = [
  { dots: 10, radius: 40 },
  { dots: 12, radius: 32 },
  { spacing: 92, radius: 28 },
  { spacing: 74, radius: 24 },
  { spacing: 68, radius: 20 },
]

const subdivide = (pts: Point[]): Point[] =>
  pts.flatMap((p, i) => {
    const q = pts[(i + 1) % pts.length]
    return [p, { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }]
  })

function star(): Point[] {
  return Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 === 0 ? 42 : 18
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    return { x: 50 + r * Math.cos(a), y: 52 + r * Math.sin(a) }
  })
}

function heart(): Point[] {
  return Array.from({ length: 48 }, (_, i) => {
    const t = (i / 48) * Math.PI * 2
    const x = 16 * Math.sin(t) ** 3
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)
    return { x: 50 + 2.4 * x, y: 48 - 2.4 * y }
  })
}

function flower(): Point[] {
  return Array.from({ length: 80 }, (_, i) => {
    const t = (i / 80) * Math.PI * 2
    const r = 38 * (0.7 + 0.3 * Math.cos(5 * t))
    return { x: 50 + r * Math.cos(t - Math.PI / 2), y: 50 + r * Math.sin(t - Math.PI / 2) }
  })
}

function moon(): Point[] {
  const rad = (d: number) => (d * Math.PI) / 180
  const pts: Point[] = []
  for (let d = 55.3; d <= 304.7; d += 5) pts.push({ x: 45 + 40 * Math.cos(rad(d)), y: 50 + 40 * Math.sin(rad(d)) })
  for (let d = 275; d >= 85; d -= 6) pts.push({ x: 65 + 33 * Math.cos(rad(d)), y: 50 + 33 * Math.sin(rad(d)) })
  return pts
}

/** A cloud as the union of three circles and a flat base, traced around its middle. */
function cloud(): Point[] {
  const circles = [{ x: 28, y: 62, r: 20 }, { x: 50, y: 44, r: 26 }, { x: 74, y: 62, r: 20 }]
  const inside = (x: number, y: number) =>
    circles.some((c) => Math.hypot(x - c.x, y - c.y) <= c.r) || (x >= 28 && x <= 74 && y >= 55 && y <= 82)
  return Array.from({ length: 72 }, (_, i) => {
    const a = (i / 72) * Math.PI * 2
    let t = 0
    for (let u = 0; u < 70; u += 0.25) if (inside(50 + u * Math.cos(a), 62 + u * Math.sin(a))) t = u
    return { x: 50 + t * Math.cos(a), y: 62 + t * Math.sin(a) }
  })
}

/** Closed outlines of the motifs, with the picture that "comes alive" when all dots are pricked. */
export const MOTIFS: Record<string, Motif & { outline: Point[] }> = {
  star: { outline: star(), emoji: '2B50' },
  heart: { outline: heart(), emoji: '2764' },
  house: { outline: subdivide([{ x: 14, y: 88 }, { x: 14, y: 50 }, { x: 50, y: 14 }, { x: 86, y: 50 }, { x: 86, y: 88 }]), emoji: '1F3E0' },
  fish: {
    outline: subdivide([{ x: 8, y: 50 }, { x: 22, y: 32 }, { x: 45, y: 22 }, { x: 68, y: 30 }, { x: 78, y: 45 }, { x: 92, y: 28 }, { x: 92, y: 72 }, { x: 78, y: 55 }, { x: 68, y: 70 }, { x: 45, y: 78 }, { x: 22, y: 68 }]),
    emoji: '1F41F',
  },
  tree: {
    outline: subdivide([{ x: 50, y: 8 }, { x: 80, y: 45 }, { x: 65, y: 45 }, { x: 88, y: 72 }, { x: 58, y: 72 }, { x: 58, y: 92 }, { x: 42, y: 92 }, { x: 42, y: 72 }, { x: 12, y: 72 }, { x: 35, y: 45 }, { x: 20, y: 45 }]),
    emoji: '1F333',
  },
  flower: { outline: flower(), emoji: '1F33B' },
  moon: { outline: moon(), emoji: '1F319' },
  cloud: { outline: cloud(), emoji: '2601' },
  diamond: { outline: subdivide([{ x: 50, y: 6 }, { x: 88, y: 40 }, { x: 50, y: 94 }, { x: 12, y: 40 }]), emoji: '1F48E' },
  crown: { outline: subdivide([{ x: 10, y: 82 }, { x: 10, y: 30 }, { x: 30, y: 56 }, { x: 50, y: 14 }, { x: 70, y: 56 }, { x: 90, y: 30 }, { x: 90, y: 82 }]), emoji: '1F451' },
  rocket: {
    outline: subdivide([{ x: 50, y: 6 }, { x: 66, y: 24 }, { x: 66, y: 62 }, { x: 82, y: 82 }, { x: 82, y: 94 }, { x: 60, y: 84 }, { x: 40, y: 84 }, { x: 18, y: 94 }, { x: 18, y: 82 }, { x: 34, y: 62 }, { x: 34, y: 24 }]),
    emoji: '1F680',
  },
  cat: { outline: subdivide([{ x: 14, y: 10 }, { x: 40, y: 30 }, { x: 60, y: 30 }, { x: 86, y: 10 }, { x: 90, y: 60 }, { x: 70, y: 90 }, { x: 30, y: 90 }, { x: 10, y: 60 }]), emoji: '1F431' },
}

export function polygonLength(poly: Point[]): number {
  return poly.reduce((sum, p, i) => {
    const q = poly[(i + 1) % poly.length]
    return sum + Math.hypot(q.x - p.x, q.y - p.y)
  }, 0)
}

/** `n` points evenly spaced along the closed outline, the first on the first corner. */
export function sampleDots(poly: Point[], n: number): Point[] {
  const total = polygonLength(poly)
  const dots: Point[] = []
  let edge = 0
  let edgeStart = 0
  for (let k = 0; k < n; k++) {
    const target = (k * total) / n
    for (;;) {
      const p = poly[edge % poly.length]
      const q = poly[(edge + 1) % poly.length]
      const len = Math.hypot(q.x - p.x, q.y - p.y)
      if (target <= edgeStart + len + 1e-9) {
        const t = len === 0 ? 0 : (target - edgeStart) / len
        dots.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t })
        break
      }
      edgeStart += len
      edge++
    }
  }
  return dots
}

const toStage = (p: Point): Point => ({ x: AREA.x + p.x * SCALE, y: AREA.y + p.y * SCALE })

function minGap(dots: Point[]): number {
  let m = Infinity
  for (let i = 0; i < dots.length; i++) for (let j = i + 1; j < dots.length; j++) m = Math.min(m, Math.hypot(dots[i].x - dots[j].x, dots[i].y - dots[j].y))
  return m
}

export const strokesOf = (m: Motif): Stroke[] => m.strokes ?? [{ pts: m.outline!, closed: true }]
export const emojiOf = (m: Motif): string => (typeof m.emoji === 'function' ? m.emoji() : m.emoji)

const strokeLength = (s: Stroke): number => {
  const total = polygonLength(s.pts)
  return s.closed ? total : total - Math.hypot(s.pts[0].x - s.pts.at(-1)!.x, s.pts[0].y - s.pts.at(-1)!.y)
}

/** `k` points evenly spaced along an open line, the first and the last on its ends. */
export function sampleOpen(pts: Point[], k: number): Point[] {
  const lens = pts.slice(1).map((q, i) => Math.hypot(q.x - pts[i].x, q.y - pts[i].y))
  const total = lens.reduce((a, b) => a + b, 0)
  return Array.from({ length: k }, (_, n) => {
    const target = k === 1 ? 0 : (n * total) / (k - 1)
    let edge = 0
    let start = 0
    while (edge < lens.length - 1 && target > start + lens[edge] + 1e-9) start += lens[edge++]
    const t = lens[edge] === 0 ? 0 : Math.min(1, (target - start) / lens[edge])
    return { x: pts[edge].x + (pts[edge + 1].x - pts[edge].x) * t, y: pts[edge].y + (pts[edge + 1].y - pts[edge].y) * t }
  })
}

/** Dots per stroke → all dots in stroke order; dots that two strokes share (corners where they meet) appear once. */
function dotsOf(strokes: Stroke[], counts: number[]): Point[] {
  const dots: Point[] = []
  strokes.forEach((s, i) => {
    const pts = s.closed ? sampleDots(s.pts, counts[i]) : sampleOpen(s.pts, counts[i])
    for (const q of pts.map(toStage)) if (!dots.some((d) => Math.hypot(d.x - q.x, d.y - q.y) < 4)) dots.push(q)
  })
  return dots
}

const minCount = (s: Stroke) => (s.closed ? 3 : strokeLength(s) === 0 ? 1 : 2) // a single dot (umlaut) is one point

/** `n` dots spread over the strokes by length, each stroke keeping at least its minimum. */
function split(strokes: Stroke[], n: number): number[] {
  const lens = strokes.map(strokeLength)
  const total = lens.reduce((a, b) => a + b, 0)
  return strokes.map((s, i) => Math.max(minCount(s), Math.round((n * lens[i]) / total)))
}

/** The dots of a motif in stage pixels. Fixed count (`dots`) or as many as fit `spacing` px apart; never touching. */
export function levelDots(m: Motif, spec: LevelSpec): Point[] {
  const need = spec.radius * 2 + 6
  let strokes = strokesOf(m)
  for (;;) {
    const dots = dotsFor(strokes, spec)
    if (!m.optionalInner || strokes.length === 1 || minGap(dots) >= need) return dots
    // a small inner shape (an eye) has no room for its dots: leave out the shortest one
    const shortest = strokes.slice(1).reduce((a, st) => (strokeLength(st) < strokeLength(a) ? st : a))
    strokes = strokes.filter((st) => st !== shortest)
  }
}

function dotsFor(strokes: Stroke[], spec: LevelSpec): Point[] {
  const need = spec.radius * 2 + 6
  const floor = strokes.reduce((a, s) => a + minCount(s), 0)
  if (spec.dots !== undefined) {
    for (let n = spec.dots; ; n--) {
      const dots = dotsOf(strokes, split(strokes, n))
      if (n <= floor || minGap(dots) >= need) return dots
    }
  }
  const spacing = spec.spacing ?? 90
  for (let sp = spacing; ; sp += 4) {
    const counts = strokes.map((s) => Math.max(minCount(s), Math.floor((strokeLength(s) * SCALE) / sp) + (s.closed ? 0 : 1)))
    const dots = dotsOf(strokes, counts)
    if (dots.length <= floor || minGap(dots) >= need) return dots
  }
}

/** The outline pictures (`scripts/pricking_pictures.py build`): the same motifs as the colouring pages, each a closed outline plus a few simple inner shapes. No emoji: the finished outline fills itself in. */
export type PictureData = Record<string, { strokes: Array<{ closed: boolean; pts: number[][] }> }>
export function pictureMotifs(data: PictureData): Record<string, Motif> {
  return Object.fromEntries(Object.entries(data).map(([name, d]) => [name, {
    strokes: d.strokes.map((s) => ({ closed: s.closed, pts: s.pts.map(([x, y]) => ({ x, y })) })),
    emoji: '',
    optionalInner: true,
  }]))
}

/** Shapes, outline pictures, letters, digits and clock times together. */
export const ALL_MOTIFS: Record<string, Motif> = { ...MOTIFS, ...pictureMotifs(pictureData as PictureData), ...glyphMotifs() }
export const motifKind = (name: string): string => name.startsWith('pic-') ? 'picture' : name.split('-')[0] in { letter: 1, digit: 1, clock: 1 } ? name.split('-')[0] : 'shape'

/** Picks the kind first (shape, picture, letter, digit, clock), so 26 letters do not drown the pictures. */
export function nextMotif(rng: () => number, previous?: string): string {
  const names = Object.keys(ALL_MOTIFS).filter((n) => n !== previous)
  const kinds = [...new Set(names.map(motifKind))]
  const kind = kinds[Math.floor(rng() * kinds.length)]
  const ofKind = names.filter((n) => motifKind(n) === kind)
  const pool = kind === 'shape' || kind === 'picture' ? filterOn('pricking', ofKind, (n) => n) : ofKind // only shapes and pictures can be switched off
  return pool[Math.floor(rng() * pool.length)]
}

/* Texts only until the audio is approved. */
export const startSpeech = (): string[] => ['pricking.start']
/** A praise clip, then the name of the finished motif. */
export const winSpeech = (rng: () => number, motif?: string): string[] => {
  const name = motif ? thingKey(motif) : null
  return [praiseKey(rng), ...(name ? [name] : [])]
}
