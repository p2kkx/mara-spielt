import { praiseKey } from '../shared/praise'
import thingsData from '../../content/things.json'

export interface Rect { x: number; y: number; w: number; h: number }
export interface Item { id: number; word: string; image: string }
export interface Round { items: Item[]; slots: number[] } // slots[i] = id of the item whose shadow is in slot i
export interface LevelSpec { pairs: number }

/** Two, three, then five pictures to match with their shadows. */
export const LEVELS: LevelSpec[] = [{ pairs: 2 }, { pairs: 3 }, { pairs: 5 }]

/** Rows on the stage: the shadows on top, the loose pictures below. */
export const SLOT_ROW = { y: 170, h: 320 }
export const ITEM_ROW = { y: 590, h: 320 }

const THINGS = thingsData as { word: string; image: string; kind: string }[]

function shuffle<T>(items: T[], rng: () => number): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Prefers things of different kinds, so the shadows look different from each other. */
export function buildRound(level: number, rng: () => number): Round {
  const n = LEVELS[level - 1].pairs
  const chosen: typeof THINGS = []
  const usedKinds = new Set<string>()
  for (const t of shuffle(THINGS, rng)) {
    if (chosen.length === n) break
    if (usedKinds.has(t.kind) && usedKinds.size < 4 && chosen.length < 4) continue
    chosen.push(t)
    usedKinds.add(t.kind)
  }
  const items: Item[] = chosen.map((t, id) => ({ id, word: t.word, image: t.image }))
  return { items: shuffle(items, rng), slots: shuffle(items.map((i) => i.id), rng) }
}

/** `n` equally sized cells in one row, centred on the 1600 px wide stage. */
export function rowRects(n: number, row: { y: number; h: number }): Rect[] {
  const gap = 50
  const w = Math.min(280, (1500 - gap * (n - 1)) / n)
  const total = n * w + (n - 1) * gap
  const left = (1600 - total) / 2
  return Array.from({ length: n }, (_, i) => ({ x: left + i * (w + gap), y: row.y, w, h: row.h }))
}

/** The slot whose centre is nearest to `point`, if the point is inside that slot or close to it. */
export function hitSlot(point: { x: number; y: number }, slots: Rect[], reach = 60): number | null {
  let best: number | null = null
  let bestDistance = Infinity
  slots.forEach((r, i) => {
    const dx = Math.max(r.x - point.x, 0, point.x - (r.x + r.w))
    const dy = Math.max(r.y - point.y, 0, point.y - (r.y + r.h))
    const outside = Math.hypot(dx, dy)
    const d = Math.hypot(point.x - (r.x + r.w / 2), point.y - (r.y + r.h / 2))
    if (outside <= reach && d < bestDistance) {
      best = i
      bestDistance = d
    }
  })
  return best
}

/* One clip per sentence. shadow.* and say.* are texts only until the audio is approved. */
export const askSpeech = (): string[] => ['shadow.ask']
export const matchSpeech = (word: string): string[] => [`say.${word}`]
export const winSpeech = (rng: () => number): string[] => [praiseKey(rng)]
