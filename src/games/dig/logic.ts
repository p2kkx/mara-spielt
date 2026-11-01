import { praiseKey } from '../shared/praise'
export type Dir = 'up' | 'down' | 'left' | 'right'
export interface Maze { cols: number; rows: number; start: { x: number; y: number }; goal: { x: number; y: number }; walls: boolean[][] }
export interface State { x: number; y: number; moves: number; bumps: number }
export type StepResult = 'moved' | 'blocked' | 'ignored' | 'goal'
export interface LevelDef { allowed: Dir[]; mazes: string[][] }

/** S start, G goal, # stone, . free. Both maze levels use all four arrows; level 2 has bigger mazes. */
export const LEVELS: LevelDef[] = [
  {
    allowed: ['up', 'down', 'left', 'right'],
    mazes: [
      ['S.#...', '..#.#.', '.##.#.', '....#G', '.####.'],
      ['.....S', '.#####', '.#....', '.#.##.', '...#G.'],
      ['S....#', '####.#', '....G#'],
    ],
  },
  {
    allowed: ['up', 'down', 'left', 'right'],
    mazes: [
      ['S.#.....', '..#.###.', '..#...#.', '.####.#.', '......#G', '.####...'],
      ['S...#...', '.##.#.#.', '.#..#.#.', '.#.##.#.', '.#....#G', '.######.'],
      ['.....S..', '.####.#.', '.#....#.', '.#.####.', '...#..G.', '.#...#..'],
    ],
  },
]

/** What each level of the game is: mazes, or the snake (one step per key press / slowly creeping). */
export const LEVEL_KINDS = ['maze', 'maze', 'snake-manual', 'snake-auto'] as const

const STEP: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }

export function parseMaze(rows: string[]): Maze {
  const walls = rows.map((r) => [...r].map((c) => c === '#'))
  let start = { x: 0, y: 0 }
  let goal = { x: 0, y: 0 }
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'S') start = { x, y }; if (c === 'G') goal = { x, y } }))
  return { cols: rows[0].length, rows: rows.length, start, goal, walls }
}

export const newState = (m: Maze): State => ({ x: m.start.x, y: m.start.y, moves: 0, bumps: 0 })

export function dirFromKey(key: string): Dir | null {
  return ({ ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' } as Record<string, Dir>)[key] ?? null
}

export function stepFor(s: State, m: Maze, dir: Dir, allowed: Dir[]): { state: State; result: StepResult } {
  if (!allowed.includes(dir)) return { state: s, result: 'ignored' }
  const nx = s.x + STEP[dir][0]
  const ny = s.y + STEP[dir][1]
  if (nx < 0 || ny < 0 || nx >= m.cols || ny >= m.rows || m.walls[ny][nx]) {
    return { state: { ...s, bumps: s.bumps + 1 }, result: 'blocked' }
  }
  const state = { ...s, x: nx, y: ny, moves: s.moves + 1 }
  return { state, result: nx === m.goal.x && ny === m.goal.y ? 'goal' : 'moved' }
}

/** Shortest list of arrows from start to goal, or null. */
export function solve(m: Maze, allowed: Dir[]): Dir[] | null {
  const queue: { x: number; y: number; path: Dir[] }[] = [{ ...m.start, path: [] }]
  const seen = new Set([`${m.start.x},${m.start.y}`])
  while (queue.length) {
    const cur = queue.shift()!
    if (cur.x === m.goal.x && cur.y === m.goal.y) return cur.path
    for (const d of allowed) {
      const nx = cur.x + STEP[d][0]
      const ny = cur.y + STEP[d][1]
      if (nx < 0 || ny < 0 || nx >= m.cols || ny >= m.rows || m.walls[ny][nx] || seen.has(`${nx},${ny}`)) continue
      seen.add(`${nx},${ny}`)
      queue.push({ x: nx, y: ny, path: [...cur.path, d] })
    }
  }
  return null
}

/** Index of a maze for the level, different from `previous`. */
export function pickMaze(level: number, rng: () => number, previous?: number): number {
  const n = LEVELS[level - 1].mazes.length
  const choices = Array.from({ length: n }, (_, i) => i).filter((i) => i !== previous)
  return choices[Math.floor(rng() * choices.length)]
}

/* One clip per sentence; dig.* are texts only until the audio is approved. */
export const startSpeech = (): string[] => ['dig.start']
export const hintSpeech = (): string[] => ['dig.hint']
export const winSpeech = (rng: () => number): string[] => [praiseKey(rng)]
