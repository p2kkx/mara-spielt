import type { Dir } from './logic'

export interface Cell { x: number; y: number }
export interface Snake { body: Cell[]; apple: Cell; eaten: number }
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
 * One step. Turning straight back is ignored (a snake cannot do that). Walls and the snake's own body
 * block the step, nothing else happens: no game over, the child just turns another way.
 */
export function step(s: Snake, dir: Dir, rng: () => number, goal = GOAL, cols = COLS, rows = ROWS): { state: Snake; result: SnakeResult } {
  if (heading(s) === OPPOSITE[dir]) return { state: s, result: 'ignored' }
  const head = { x: s.body[0].x + STEP[dir].x, y: s.body[0].y + STEP[dir].y }
  const eats = same(head, s.apple)
  // the tail moves away unless the snake grows, so its cell is free
  const solid = eats ? s.body : s.body.slice(0, -1)
  if (head.x < 0 || head.y < 0 || head.x >= cols || head.y >= rows || solid.some((c) => same(c, head))) return { state: s, result: 'blocked' }
  const body = [head, ...(eats ? s.body : s.body.slice(0, -1))]
  if (!eats) return { state: { ...s, body }, result: 'moved' }
  const eaten = s.eaten + 1
  if (eaten >= goal) return { state: { body, apple: s.apple, eaten }, result: 'won' }
  return { state: { body, apple: placeApple(body, rng, cols, rows), eaten }, result: 'ate' }
}

/** Milliseconds per step of the creeping snake: very slow at first, a little faster with every apple. */
export const speedMs = (eaten: number, base = 1300): number => Math.max(450, base - 150 * eaten)
