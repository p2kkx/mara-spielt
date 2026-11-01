export type Cell = string | null
export type Board = Cell[][]
export interface Template { name: string; rows: string[] }
export interface LevelSpec { size: number; template: boolean }

/** Bead colour codes (used in the template drawings) and their colours. */
export const COLORS: Record<string, string> = {
  P: '#ff5fa2', B: '#5ec8f2', R: '#ff4d4d', O: '#ff9f43', Y: '#ffd84a', G: '#5fd068',
  D: '#2fa84f', V: '#a66bff', N: '#a86a3d', K: '#333333', W: '#ffffff', S: '#ffcba4',
}

/** 1: copy a small template (the pegs are marked). 2: copy a bigger one from a preview. 3: free design. */
export const LEVELS: LevelSpec[] = [
  { size: 8, template: true },
  { size: 12, template: true },
  { size: 12, template: false },
]

/** Templates per level (1-based). `.` is an empty peg. */
export const TEMPLATES: Record<number, Template[]> = {
  1: [
    { name: 'heart', rows: ['........', '.RR..RR.', 'RRRRRRRR', 'RRRRRRRR', 'RRRRRRRR', '.RRRRRR.', '..RRRR..', '...RR...'] },
    { name: 'smiley', rows: ['..YYYY..', '.YYYYYY.', 'YYKYYKYY', 'YYYYYYYY', 'YKYYYYKY', 'YYKKKKYY', '.YYYYYY.', '..YYYY..'] },
    { name: 'flower', rows: ['...PP...', '..PPPP..', '.PPYYPP.', '..PPPP..', '...PP...', '...GG...', '..GGG...', '...GG...'] },
    { name: 'fish', rows: ['........', '..BBB..B', '.BBBBBBB', 'BBKBBBB.', '.BBBBBBB', '..BBB..B', '........', '........'] },
  ],
  2: [
    { name: 'house', rows: ['.....RR.....', '....RRRR....', '...RRRRRR...', '..RRRRRRRR..', '.RRRRRRRRRR.', 'RRRRRRRRRRRR', '.WWWWWWWWWW.', '.WWYYWWWNNW.', '.WWYYWWWNNW.', '.WWWWWWWNNW.', '.WWWWWWWNNW.', '.WWWWWWWWWW.'] },
    { name: 'tree', rows: ['.....GG.....', '....GGGG....', '...GGGGGG...', '..GGGGGGGG..', '.GGGGGGGGGG.', '..GGGGGGGG..', '.GGGGGGGGGG.', 'GGGGGGGGGGGG', '.....NN.....', '.....NN.....', '.....NN.....', '....NNNN....'] },
    { name: 'sun', rows: ['.....YY.....', '..Y..YY..Y..', '...YYYYYY...', '....YYYY....', '.YY.YYYY.YY.', 'YYYYYYYYYYYY', 'YYYYYYYYYYYY', '.YY.YYYY.YY.', '....YYYY....', '...YYYYYY...', '..Y..YY..Y..', '.....YY.....'] },
  ],
}

export const emptyBoard = (size: number): Board => Array.from({ length: size }, () => Array<Cell>(size).fill(null))

/** Puts a bead of `color` on the peg; the same colour again takes it off, another colour replaces it. */
export function place(board: Board, x: number, y: number, color: string): Board {
  if (y < 0 || y >= board.length || x < 0 || x >= board[0].length) return board
  return board.map((row, ry) => row.map((cell, rx) => (rx === x && ry === y ? (cell === color ? null : color) : cell)))
}

export const beadCount = (board: Board): number => board.flat().filter((c) => c !== null).length

export function cellsToFill(t: Template): { x: number; y: number; color: string }[] {
  return t.rows.flatMap((row, y) => [...row].flatMap((c, x) => (c === '.' ? [] : [{ x, y, color: c }])))
}

export function progress(board: Board, t: Template): { right: number; total: number } {
  const cells = cellsToFill(t)
  return { right: cells.filter((c) => board[c.y][c.x] === c.color).length, total: cells.length }
}

/** Finished when every peg of the template has the right bead (extra beads elsewhere do not matter). */
export function isComplete(board: Board, t: Template): boolean {
  const p = progress(board, t)
  return p.total > 0 && p.right === p.total
}

export function nextTemplate(level: number, rng: () => number, previous?: number): number {
  const choices = TEMPLATES[level].map((_, i) => i).filter((i) => i !== previous)
  return choices[Math.floor(rng() * choices.length)]
}

/* Texts only until the audio is approved. */
export const startSpeech = (level: number): string[] => [level === 3 ? 'beads.free' : 'beads.start']
export const winSpeech = (rng: () => number): string[] => [`praise.${Math.floor(rng() * 6) + 1}`]
