import type { Dir } from '../dig/logic'

export interface Cell { x: number; y: number }
/** `facing`: the last direction it moved in; a one-segment snake has no neck to read it from. */
export interface Snake { body: Cell[]; apple: Cell; eaten: number; facing?: Dir }
export type SnakeResult = 'moved' | 'ate' | 'won' | 'blocked' | 'ignored'

export const COLS = 12
export const ROWS = 8
/** Apples to eat for one star (`?apples=` changes it for tests). */
export const GOAL = 5

const STEP: Record<Dir, Cell> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }
const OPPOSITE: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' }

const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y

/** A free cell for the apple, at random. */
export function placeApple(body: Cell[], rng: () => number, cols = COLS, rows = ROWS): Cell {
  const free: Cell[] = []
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!body.some((c) => same(c, { x, y }))) free.push({ x, y })
  return free[Math.floor(rng() * free.length)]
}

export function newSnake(rng: () => number, cols = COLS, rows = ROWS): Snake {
  const body = [{ x: Math.floor(cols / 4), y: Math.floor(rows / 2) }]
  return { body, apple: placeApple(body, rng, cols, rows), eaten: 0 }
}

/** The direction the head is moving in (null for a snake of length 1). */
export function heading(s: Snake): Dir | null {
  if (s.body.length < 2) return null
  const dx = s.body[0].x - s.body[1].x
  const dy = s.body[0].y - s.body[1].y
  return dx === 1 ? 'right' : dx === -1 ? 'left' : dy === 1 ? 'down' : 'up'
}

/**
 * Which way the head looks. Until the first apple the snake is a single segment, so `heading` is null;
 * then it is the last step (or the direction the child chose for the creeping snake), not always right.
 */
export const facing = (s: Snake, chosen: Dir | null = null): Dir => heading(s) ?? chosen ?? s.facing ?? 'right'

const next = (s: Snake, d: Dir): Cell => ({ x: s.body[0].x + STEP[d].x, y: s.body[0].y + STEP[d].y })
const outside = (c: Cell, cols: number, rows: number) => c.x < 0 || c.y < 0 || c.x >= cols || c.y >= rows
/** Cells the head cannot enter: the tail moves away unless the snake grows, so its cell is free. */
const solid = (s: Snake, head: Cell) => (same(head, s.apple) ? s.body : s.body.slice(0, -1))

/**
 * One step. Turning straight back is ignored (a snake cannot do that). Walls and the snake's own body
 * block the step, nothing else happens: no game over, the child just turns another way.
 */
export function step(s: Snake, dir: Dir, rng: () => number, goal = GOAL, cols = COLS, rows = ROWS): { state: Snake; result: SnakeResult } {
  if (heading(s) === OPPOSITE[dir]) return { state: s, result: 'ignored' }
  const head = next(s, dir)
  const eats = same(head, s.apple)
  if (outside(head, cols, rows) || solid(s, head).some((c) => same(c, head))) return { state: s, result: 'blocked' }
  const body = [head, ...solid(s, head)]
  if (!eats) return { state: { ...s, body, facing: dir }, result: 'moved' }
  const eaten = s.eaten + 1
  if (eaten >= goal) return { state: { body, apple: s.apple, eaten, facing: dir }, result: 'won' }
  return { state: { body, apple: placeApple(body, rng, cols, rows), eaten, facing: dir }, result: 'ate' }
}

/** How many free cells the snake could still reach from `from` (its body minus the tail is in the way). */
function room(s: Snake, from: Cell, cols: number, rows: number): number {
  const seen = new Set([...solid(s, from), from].map((c) => c.y * cols + c.x))
  const todo = [from]
  let n = 0
  while (todo.length) {
    const c = todo.pop()!
    n++
    for (const d of Object.values(STEP)) {
      const nb = { x: c.x + d.x, y: c.y + d.y }
      if (outside(nb, cols, rows) || seen.has(nb.y * cols + nb.x)) continue
      seen.add(nb.y * cols + nb.x)
      todo.push(nb)
    }
  }
  return n
}

/**
 * The creeping snake never runs into a wall when it can turn: in front of a wall it turns to the side
 * with the most room (so away from its own body). Its own body is not avoided, biting itself ends the run.
 * If both sides are taken it keeps `dir` and `step` reports the crash.
 */
export function steer(s: Snake, dir: Dir, cols = COLS, rows = ROWS): Dir {
  if (!outside(next(s, dir), cols, rows)) return dir
  const turns = (dir === 'up' || dir === 'down' ? ['left', 'right'] : ['up', 'down']) as Dir[]
  let best = dir
  let most = 0
  for (const d of turns) {
    const c = next(s, d)
    if (outside(c, cols, rows) || solid(s, c).some((b) => same(b, c))) continue
    const r = room(s, c, cols, rows)
    if (r > most) { best = d; most = r }
  }
  return best
}

/**
 * Milliseconds per step of the creeping snake: very slow at first, a little faster with every apple and,
 * very gently, with every step (2 ms each, so about a tenth of a second per minute), never too fast.
 */
export const speedMs = (eaten: number, steps = 0, base = 1300): number => Math.max(450, base - 150 * eaten - 2 * steps)

/** Whether the snake can still go anywhere (else it is stuck for good). */
export function canMove(s: Snake, cols = COLS, rows = ROWS): boolean {
  return (['up', 'down', 'left', 'right'] as Dir[]).some((d) => {
    const r = step(s, d, () => 0, Infinity, cols, rows).result
    return r !== 'blocked' && r !== 'ignored'
  })
}

/** Which way the tail tip points (degrees, the drawing points right): away from the segment before it. */
export function tailAngle(s: Snake): number {
  const n = s.body.length
  if (n < 2) return 0
  const [prev, tail] = [s.body[n - 2], s.body[n - 1]]
  return tail.x > prev.x ? 0 : tail.x < prev.x ? 180 : tail.y > prev.y ? 90 : -90
}

/** Which picture a middle segment needs and how far to turn it (degrees, clockwise): the straight piece lies horizontal, the bend joins its left and bottom edge. */
export function segmentLook(s: Snake, i: number): { kind: 'body' | 'corner'; rot: number } {
  const [a, c, b] = [s.body[i - 1], s.body[i], s.body[i + 1]]
  if (a.y === b.y) return { kind: 'body', rot: 0 }
  if (a.x === b.x) return { kind: 'body', rot: 90 }
  const sides = new Set([a, b].map((n) => (n.x < c.x ? 'L' : n.x > c.x ? 'R' : n.y < c.y ? 'T' : 'B')))
  const has = (x: string, y: string) => sides.has(x) && sides.has(y)
  return { kind: 'corner', rot: has('L', 'B') ? 0 : has('T', 'L') ? 90 : has('R', 'T') ? 180 : 270 }
}
