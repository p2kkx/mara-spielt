import { thingKey } from '../shared/thingSpeech'
import { praiseKey } from '../shared/praise'
import bigTemplates from './templates.generated.json'
import { DIGITAL_TIMES, clockTemplates, digitalTemplate, glyphTemplates } from './glyphs'
export type Cell = string | null
export type Board = Cell[][]
/** `kind`: 'picture' (default), 'glyph' (letters and digits) or 'time' (clocks); the game picks the kind first, so pictures are not drowned by 36 glyphs. */
export interface Template { name: string; rows: string[]; kind?: 'picture' | 'glyph' | 'time' }
export interface LevelSpec { size: number; template: boolean; hint: 'marks' | 'preview' | 'none'; tint?: boolean }

/** Bead colour codes (used in the template drawings) and their colours. */
export const COLORS: Record<string, string> = {
  P: '#ff5fa2', B: '#5ec8f2', R: '#ff4d4d', O: '#ff9f43', Y: '#ffd84a', G: '#5fd068',
  D: '#2fa84f', V: '#a66bff', N: '#a86a3d', K: '#333333', W: '#ffffff', S: '#ffcba4',
}

/** 1: copy a small template (the pegs are marked). 2: copy a bigger one from a preview. 3: free design. */
export const LEVELS: LevelSpec[] = [
  { size: 8, template: true, hint: 'marks', tint: true },
  { size: 12, template: true, hint: 'preview', tint: true },
  { size: 12, template: false, hint: 'none' },
  { size: 16, template: true, hint: 'preview' },
  { size: 20, template: true, hint: 'preview' },
  { size: 20, template: false, hint: 'none' },
]

/** Templates per level (1-based). `.` is an empty peg. */
const generated = bigTemplates as Record<string, Template[]>

export const TEMPLATES: Record<number, Template[]> = {
  1: [
    { name: 'heart', rows: ['........', '.RR..RR.', 'RRRRRRRR', 'RRRRRRRR', 'RRRRRRRR', '.RRRRRR.', '..RRRR..', '...RR...'] },
    { name: 'smiley', rows: ['..YYYY..', '.YYYYYY.', 'YYKYYKYY', 'YYYYYYYY', 'YKYYYYKY', 'YYKKKKYY', '.YYYYYY.', '..YYYY..'] },
    { name: 'flower', rows: ['...PP...', '..PPPP..', '.PPYYPP.', '..PPPP..', '...PP...', '...GG...', '..GGG...', '...GG...'] },
    { name: 'star', rows: ['...YY...', '...YY...', 'YYYYYYYY', '.YYYYYY.', '..YYYY..', '..YYYY..', '.YY..YY.', 'YY....YY'] },
    { name: 'mushroom', rows: ['..RRRR..', '.RRWWRR.', 'RRRWWRRR', 'RWWRRWWR', 'RRRRRRRR', '...SS...', '...SS...', '..SSSS..'] },
    { name: 'butterfly', rows: ['PP....PP', 'PPP..PPP', 'PPPKKPPP', '.PPKKPP.', '.PPKKPP.', 'PPPKKPPP', 'PPP..PPP', 'PP....PP'] },
    { name: 'cat', rows: ['NN....NN', 'NNN..NNN', 'NNNNNNNN', 'NKNNNNKN', 'NNNNNNNN', 'NNNPPNNN', 'NNNNNNNN', '.NNNNNN.'] },
    { name: 'apple', rows: ['....D...', '...DD...', '.RRRDRR.', 'RRRRRRRR', 'RRRRRRRR', 'RRRRRRRR', '.RRRRRR.', '..RR.RR.'] },
    { name: 'icecream', rows: ['..PPPP..', '.PPPPPP.', 'PPPPPPPP', '.OOOOOO.', '..OOOO..', '..OOOO..', '...OO...', '...OO...'] },
    { name: 'fish', rows: ['........', '..BBB..B', '.BBBBBBB', 'BBKBBBB.', '.BBBBBBB', '..BBB..B', '........', '........'] },
  ],
  2: [
    { name: 'house', rows: ['.....RR.....', '....RRRR....', '...RRRRRR...', '..RRRRRRRR..', '.RRRRRRRRRR.', 'RRRRRRRRRRRR', '.WWWWWWWWWW.', '.WWYYWWWNNW.', '.WWYYWWWNNW.', '.WWWWWWWNNW.', '.WWWWWWWNNW.', '.WWWWWWWWWW.'] },
    { name: 'tree', rows: ['.....GG.....', '....GGGG....', '...GGGGGG...', '..GGGGGGGG..', '.GGGGGGGGGG.', '..GGGGGGGG..', '.GGGGGGGGGG.', 'GGGGGGGGGGGG', '.....NN.....', '.....NN.....', '.....NN.....', '....NNNN....'] },
    { name: 'sun', rows: ['.....YY.....', '..Y..YY..Y..', '...YYYYYY...', '....YYYY....', '.YY.YYYY.YY.', 'YYYYYYYYYYYY', 'YYYYYYYYYYYY', '.YY.YYYY.YY.', '....YYYY....', '...YYYYYY...', '..Y..YY..Y..', '.....YY.....'] },
  ],
}

TEMPLATES[2].push(...generated['12'])
TEMPLATES[4] = generated['16']
TEMPLATES[5] = generated['20']
// Letters, digits and times, for every board with a template.
for (const [level, size] of [[1, 8], [2, 12], [4, 16], [5, 20]] as const) TEMPLATES[level].push(...glyphTemplates(size))
for (const [level, size] of [[2, 12], [4, 16], [5, 20]] as const) TEMPLATES[level].push(...clockTemplates(size, level > 2))
TEMPLATES[5].push(...DIGITAL_TIMES.map((t) => digitalTemplate(t, 20)))

export const emptyBoard = (size: number): Board => Array.from({ length: size }, () => Array<Cell>(size).fill(null))

/** Puts a bead of `color` on the peg; the same colour again takes it off, another colour replaces it. */
export function place(board: Board, x: number, y: number, color: string): Board {
  if (y < 0 || y >= board.length || x < 0 || x >= board[0].length) return board
  return board.map((row, ry) => row.map((cell, rx) => (rx === x && ry === y ? (cell === color ? null : color) : cell)))
}

/** A saved board is only used when it is a size x size grid of known colours or empty pegs. */
export const isValidBoard = (b: unknown, size: number): b is Board =>
  Array.isArray(b) && b.length === size && b.every((row) => Array.isArray(row) && row.length === size && row.every((c) => c === null || (typeof c === 'string' && c in COLORS)))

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
  const all = TEMPLATES[level]
  const kinds = [...new Set(all.map((t) => t.kind ?? 'picture'))]
  const kind = kinds[Math.floor(rng() * kinds.length)]
  const choices = all.map((_, i) => i).filter((i) => i !== previous && (all[i].kind ?? 'picture') === kind)
  return choices[Math.floor(rng() * choices.length)]
}

/* Texts only until the audio is approved. */
export const startSpeech = (level: number): string[] => [LEVELS[level - 1].template ? 'beads.start' : 'beads.free']
/** A praise clip, then (for a template) the name of the finished picture. */
export const winSpeech = (rng: () => number, name?: string): string[] => [praiseKey(rng), ...(name ? [thingKey(name)!] : [])]
