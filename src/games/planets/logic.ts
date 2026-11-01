import { praiseKey } from '../shared/praise'
import data from '../../content/planets.json'

export interface PlanetInfo { id: string; order: number; size: number; article: string; name: string; ring?: boolean; facts: string[] }
export const PLANETS = data as PlanetInfo[]
export const byId = (id: string): PlanetInfo => PLANETS.find((p) => p.id === id)!

/** Drawn width: a ringed planet is wider than it is tall. */
export const widthOf = (p: PlanetInfo, scale = 1): number => Math.round(p.size * (p.ring ? 1.7 : 1) * scale)

export interface Placed { id: string; cx: number; w: number; h: number }
/** Planets side by side. With `left` they start there; without it the row is centred on the stage. */
export function layoutRow(ids: string[], scale = 1, left?: number, gap = 18): Placed[] {
  const items = ids.map((id) => ({ id, w: widthOf(byId(id), scale), h: Math.round(byId(id).size * scale) }))
  const total = items.reduce((s, i) => s + i.w, 0) + gap * (items.length - 1)
  let x = left ?? 800 - total / 2
  return items.map((i) => { const cx = x + i.w / 2; x += i.w + gap; return { ...i, cx } })
}

/** Ids from smallest to biggest. */
export const sizeRank = (ids: string[]): string[] => [...ids].sort((a, b) => byId(a).size - byId(b).size)

export type Round =
  | { kind: 'find'; id: string; target: string; shown: string[] }
  | { kind: 'orbit'; id: string; ids: string[]; loose: string[] }
  | { kind: 'size'; id: string; task: 'biggest' | 'smallest' | 'order'; ids: string[]; answer: string | null }

function shuffle<T>(xs: T[], rng: () => number): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
const allIds = PLANETS.map((p) => p.id)

export function makeRound(level: number, rng: () => number, previous: string | undefined, roundNo: number): Round {
  for (let tries = 0; ; tries++) {
    const r = build(level, rng, roundNo)
    if (r.id !== previous || tries > 100) return r
  }
}
function build(level: number, rng: () => number, roundNo: number): Round {
  switch (level) {
    case 2: {
      const target = allIds[Math.floor(rng() * 8)]
      const shown = roundNo < 3 ? shuffle([target, ...shuffle(allIds.filter((i) => i !== target), rng).slice(0, 2)], rng) : [...allIds]
      return { kind: 'find', id: `find.${target}.${shown.length}`, target, shown }
    }
    case 3: {
      const ids = allIds.slice(0, roundNo < 2 ? 4 : 8)
      let loose = shuffle(ids, rng)
      while (loose.every((x, i) => x === ids[i])) loose = shuffle(ids, rng)
      return { kind: 'orbit', id: `orbit.${ids.length}.${loose.join('.')}`, ids, loose }
    }
    default: {
      const task = (['biggest', 'smallest', 'order'] as const)[Math.floor(rng() * 3)]
      let ids = shuffle(allIds, rng).slice(0, 4)
      if (task === 'order') while (ids.every((x, i) => x === sizeRank(ids)[i])) ids = shuffle(ids, rng)
      const rank = sizeRank(ids)
      return { kind: 'size', id: `size.${task}.${ids.join('.')}`, task, ids, answer: task === 'order' ? null : rank[task === 'biggest' ? 3 : 0] }
    }
  }
}

export function askSpeech(r: Round): string[] {
  switch (r.kind) {
    case 'find': return [`planets.find.${r.target}`]
    case 'orbit': return ['planets.ask.orbit']
    case 'size': return [r.task === 'order' ? 'planets.ask.order' : `planets.${r.task}`]
  }
}
export function hintSpeech(r: Round): string[] {
  switch (r.kind) {
    case 'find': return ['hint.not_quite', `planets.find.${r.target}`, 'hint.glow']
    case 'orbit': return ['hint.not_quite', 'planets.hint.orbit', 'hint.glow']
    case 'size': return ['hint.not_quite', `planets.hint.${r.task}`, 'hint.glow']
  }
}
export const winSpeech = (rng: () => number): string[] => [praiseKey(rng)]
