import { praiseKey } from '../shared/praise'
import thingsData from '../../content/things.json'
import { shuffle } from '../../core/random'

/** Positions are in half tile units: a tile covers 2 x 2 units on layer `z`. */
export interface Slot { x: number; y: number; z: number }
/** `lift` and `shift`: how far (px) every layer up is moved up and to the left, so the height can be seen. */
export interface Layout { slots: Slot[]; ox: number; oy: number; ux: number; uy: number; lift: number; shift: number }
export interface Tile extends Slot { id: number; pic: string }
export interface Board { tiles: Tile[]; level: number }

const grid = (xs: number[], ys: number[], z: number): Slot[] => ys.flatMap((y) => xs.map((x) => ({ x, y, z })))
const range = (from: number, to: number, step: number): number[] => { const a: number[] = []; for (let v = from; v <= to; v += step) a.push(v); return a }

/** Level 1: 12 tiles, one layer. Level 2: 24 tiles on two layers. Level 3: 36 tiles on three layers (a pyramid). */
export const LAYOUTS: Layout[] = [
  { slots: grid([0, 2, 4, 6], [0, 2, 4], 0), ox: 320, oy: 220, ux: 120, uy: 110, lift: 0, shift: 0 },
  { slots: [...grid(range(0, 8, 2), range(0, 6, 2), 0), ...grid([3, 5], [2, 4], 1)], ox: 300, oy: 220, ux: 100, uy: 88, lift: 22, shift: 14 },
  { slots: [...grid(range(0, 10, 2), range(0, 6, 2), 0), ...grid([2, 4, 6, 8], [2, 4], 1), ...grid([4, 6], [2, 4], 2)], ox: 180, oy: 220, ux: 100, uy: 88, lift: 24, shift: 14 },
]

/** Pictures for the tiles: every distinct picture of the things list. */
export const TILE_PICS: string[] = [...new Set((thingsData as { image: string }[]).map((t) => t.image))]

/** `u` lies on top of `t`. */
export const blockedBy = (t: Slot, u: Slot): boolean => u.z === t.z + 1 && Math.abs(u.x - t.x) < 2 && Math.abs(u.y - t.y) < 2
const sideBlocked = (t: Slot, u: Slot, dir: -1 | 1): boolean => u.z === t.z && Math.abs(u.y - t.y) < 2 && (u.x - t.x) * dir > 0 && (u.x - t.x) * dir <= 2

function freeIn(slots: Slot[], i: number): boolean {
  const t = slots[i]
  if (slots.some((u) => blockedBy(t, u))) return false
  return !slots.some((u) => sideBlocked(t, u, -1)) || !slots.some((u) => sideBlocked(t, u, 1))
}

/** Free: nothing lies on it and its left or right side is open. */
export const isFree = (b: Board, i: number): boolean => freeIn(b.tiles, i)
export const freeTiles = (b: Board): number[] => b.tiles.map((_, i) => i).filter((i) => isFree(b, i))
/** Pairs of free tiles with the same picture. */
export function freePairs(b: Board): [number, number][] {
  const f = freeTiles(b)
  const out: [number, number][] = []
  for (let a = 0; a < f.length; a++) for (let c = a + 1; c < f.length; c++) if (b.tiles[f[a]].pic === b.tiles[f[c]].pic) out.push([f[a], f[c]])
  return out
}
export const hintPair = (b: Board): [number, number] | null => freePairs(b)[0] ?? null

export function remove(b: Board, i: number, j: number): Board {
  return { ...b, tiles: b.tiles.filter((_, k) => k !== i && k !== j) }
}

/**
 * Gives every slot a picture so that the board can be cleared: slots are paired in reverse removal order
 * (two currently free slots get one picture, then both leave), so any greedy play can finish it.
 */
function assign(slots: Slot[], pics: string[], rng: () => number): string[] {
  for (;;) {
    const left = slots.map((_, i) => i)
    const out: string[] = Array(slots.length)
    let k = 0
    let stuck = false
    while (left.length) {
      const sub = left.map((i) => slots[i])
      const free = left.filter((_, n) => freeIn(sub, n))
      if (free.length < 2) { stuck = true; break }
      const [a, c] = shuffle(free, rng)
      out[a] = out[c] = pics[k++]
      left.splice(left.indexOf(a), 1)
      left.splice(left.indexOf(c), 1)
    }
    if (!stuck) return out
  }
}

export function makeBoard(levelIndex: number, rng: () => number): Board {
  const slots = LAYOUTS[levelIndex].slots
  const pics = shuffle(TILE_PICS, rng).slice(0, slots.length / 2)
  const art = assign(slots, pics, rng)
  return { level: levelIndex, tiles: slots.map((s, i) => ({ ...s, id: i, pic: art[i] })) }
}

/** No free pair left (should not happen): the pictures are dealt anew over the remaining tiles, same places. */
export function shuffleRest(b: Board, rng: () => number): Board {
  const pics = [...new Set(b.tiles.map((t) => t.pic))]
  const art = assign(b.tiles, shuffle(pics, rng), rng)
  return { ...b, tiles: b.tiles.map((t, i) => ({ ...t, pic: art[i] })) }
}

export function solveGreedy(b: Board): boolean {
  let cur = b
  while (cur.tiles.length) {
    const p = hintPair(cur)
    if (!p) return false
    cur = remove(cur, p[0], p[1])
  }
  return true
}

export const askSpeech = (_level: number): string[] => ['tiles.ask']
export const hintSpeech = (why: 'blocked' | 'different'): string[] => ['hint.not_quite', `tiles.hint.${why}`]

/** After how many right pairs the next spoken praise comes: at random 5 to 12. In between only the sound effect plays. */
export const pairsUntilPraise = (rng: () => number): number => 5 + Math.floor(rng() * 8)

/** The spoken praise: the old "Ein Paar!" or one of the general praise lines. */
export const pairPraise = (rng: () => number): string[] => [rng() < 0.4 ? 'tiles.pair' : praiseKey(rng)]
