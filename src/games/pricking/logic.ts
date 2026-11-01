export interface Point { x: number; y: number }
export interface Motif { outline: Point[]; emoji: string }
export interface LevelSpec { dots: number; radius: number }

/** The board on the stage (px) and how many px one unit of the 0–100 drawing space is. */
export const AREA = { x: 450, y: 200, w: 700, h: 700 }
export const SCALE = 7

/** Level 1: ten large dots. Level 2: twelve smaller ones, still 64 px wide (more precise mouse work). */
export const LEVELS: LevelSpec[] = [
  { dots: 10, radius: 44 },
  { dots: 12, radius: 32 },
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

/** Closed outlines of the motifs, with the picture that "comes alive" when all dots are pricked. */
export const MOTIFS: Record<string, Motif> = {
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

/** The dots of a motif in stage pixels. */
export function dotPositions(m: Motif, n: number): Point[] {
  return sampleDots(m.outline, n).map((p) => ({ x: AREA.x + p.x * SCALE, y: AREA.y + p.y * SCALE }))
}

export function nextMotif(rng: () => number, previous?: string): string {
  const names = Object.keys(MOTIFS).filter((n) => n !== previous)
  return names[Math.floor(rng() * names.length)]
}

/* Texts only until the audio is approved. */
export const startSpeech = (): string[] => ['pricking.start']
export const winSpeech = (rng: () => number): string[] => [`praise.${Math.floor(rng() * 6) + 1}`]
