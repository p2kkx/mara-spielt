import { filterOn } from '../../content/gallery'
import { thingKey } from '../shared/thingSpeech'
import { praiseKey } from '../shared/praise'
import bigTemplates from './templates.generated.json'
import { DIGITAL_TIMES, clockTemplates, digitalTemplate, glyphTemplates } from './glyphs'
import { parseIrb } from './irb'
export type Cell = string | null
export type Board = Cell[][]
/**
 * `kind`: 'picture' (default), 'glyph' (letters and digits), 'time' (clocks) or 'imported' (.irb
 * files); the game picks the kind first, so pictures are not drowned by 36 glyphs.
 * `file`: the .irb file name of an imported pattern.
 * `palette`: own colours (symbol -> hex) of an imported pattern; otherwise the codes are COLORS keys.
 */
export interface Template { name: string; rows: string[]; kind?: 'picture' | 'glyph' | 'time' | 'imported'; palette?: Record<string, string>; file?: string }
export interface LevelSpec { size: number; template: boolean; hint: 'marks' | 'preview' | 'none'; tint?: boolean }

/** Bead colour codes (used in the template drawings) and their colours. */
export const COLORS: Record<string, string> = {
  P: '#ff5fa2', B: '#5ec8f2', R: '#ff4d4d', O: '#ff9f43', Y: '#ffd84a', G: '#5fd068',
  D: '#2fa84f', V: '#a66bff', N: '#a86a3d', K: '#333333', W: '#ffffff', S: '#ffcba4',
  // more colours to pick from (the built-in templates use only the twelve above)
  I: '#ffc4dd', H: '#a8202e', Q: '#e0a800', J: '#c6ef4b', T: '#1fb8a6', M: '#a8e6cf',
  C: '#a0e2ff', F: '#2552a8', L: '#d4b5ff', E: '#f1e0c5', A: '#9e9e9e', U: '#dcdcdc',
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

/** Bead patterns from `src/content/beads/*.irb` (IRB 1, see docs/irb-format.md), for the big template levels. */
const irbFiles = import.meta.glob('../../content/beads/*.irb', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
export const IMPORTED: Template[] = Object.entries(irbFiles).sort(([a], [b]) => a.localeCompare(b)).flatMap(([path, text]) => {
  try {
    const p = parseIrb(text)
    for (const w of p.warnings) console.warn(`[beads] ${path}: ${w}`)
    const name = p.meta.title || path.split('/').pop()!.replace(/\.irb$/, '')
    return [{ name, rows: p.grid, kind: 'imported' as const, file: path.split('/').pop()!, palette: Object.fromEntries(p.palette.map((c) => [c.symbol, c.hex])) }]
  } catch (e) {
    console.warn(`[beads] ${path} skipped:`, e)
    return []
  }
})
for (const level of [2, 5]) TEMPLATES[level].push(...IMPORTED)

/** The board for a template: the level's size, or bigger when the pattern needs it (square). */
export const boardSize = (level: number, t: Template | null): number =>
  Math.max(LEVELS[level - 1].size, ...(t ? [t.rows.length, ...t.rows.map((r) => r.length)] : []))

/** The template's rows centred on a square board of `size`. */
export function fitRows(rows: string[], size: number): string[] {
  const w = Math.max(...rows.map((r) => r.length))
  const left = Math.floor((size - w) / 2)
  const top = Math.floor((size - rows.length) / 2)
  const line = (r: string) => '.'.repeat(left) + r.padEnd(w, '.') + '.'.repeat(size - w - left)
  return Array.from({ length: size }, (_, y) => (y >= top && y < top + rows.length ? line(rows[y - top]) : '.'.repeat(size)))
}

/** The palette is full with this many colours. */
export const PALETTE_SIZE = 24
const rgbOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const near = (a: string, b: string) => { const [x, y] = [rgbOf(a), rgbOf(b)]; return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) < 60 }

/**
 * The colours to pick from (code -> hex). An imported pattern brings its own colours, which are
 * always all there; when there are fewer than PALETTE_SIZE, standard colours that do not look the
 * same fill it up (their codes get a `+` so they never clash with the pattern's symbols).
 */
export function paletteFor(t: Template | null): Record<string, string> {
  if (!t?.palette) return COLORS
  const out: Record<string, string> = { ...t.palette }
  for (const [code, hex] of Object.entries(COLORS)) {
    if (Object.keys(out).length >= PALETTE_SIZE) break
    if (!Object.values(out).some((h) => near(h, hex))) out[`+${code}`] = hex
  }
  return out
}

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

/** Finished when the board shows exactly the template: every bead right, and no bead where the template has none. */
export function isComplete(board: Board, t: Template): boolean {
  const p = progress(board, t)
  return p.total > 0 && p.right === p.total && beadCount(board) === p.total
}

export type Mistake = { x: number; y: number; kind: 'color' | 'place' | 'missing' }

/** For the help button: one bead in the wrong colour, else one bead where none belongs, else one missing bead (top left first). */
export function findMistake(board: Board, t: Template): Mistake | null {
  const want = (x: number, y: number) => t.rows[y]?.[x] ?? '.'
  const cells = board.flatMap((row, y) => row.map((bead, x) => ({ x, y, bead, want: want(x, y) })))
  const color = cells.find((c) => c.bead && c.want !== '.' && c.bead !== c.want)
  if (color) return { x: color.x, y: color.y, kind: 'color' }
  const extra = cells.find((c) => c.bead && c.want === '.')
  if (extra) return { x: extra.x, y: extra.y, kind: 'place' }
  const missing = cells.find((c) => !c.bead && c.want !== '.')
  return missing ? { x: missing.x, y: missing.y, kind: 'missing' } : null
}

/** The index of the template called `name` (the `template` query parameter, for tests and for opening a pattern directly); null if there is none. */
export function templateByName(level: number, name: string | null): number | null {
  const i = name ? TEMPLATES[level].findIndex((t) => t.name === name) : -1
  return i >= 0 ? i : null
}

export function nextTemplate(level: number, rng: () => number, previous?: number): number {
  const all = TEMPLATES[level]
  const kinds = [...new Set(all.map((t) => t.kind ?? 'picture'))]
  const kind = kinds[Math.floor(rng() * kinds.length)]
  const ofKind = all.map((_, i) => i).filter((i) => (all[i].kind ?? 'picture') === kind)
  // Pictures and imported patterns can be switched off in the gallery; glyphs and clocks always stay on.
  const on = kind === 'picture' || kind === 'imported' ? filterOn('beads', ofKind, (i) => all[i].name) : ofKind
  const choices = on.filter((i) => i !== previous)
  const pool = choices.length > 0 ? choices : on
  return pool[Math.floor(rng() * pool.length)]
}

/* Texts only until the audio is approved. */
export const startSpeech = (level: number): string[] => [LEVELS[level - 1].template ? 'beads.start' : 'beads.free']
/** A praise clip, then (for a template) the name of the finished picture. */
export function winSpeech(rng: () => number, name?: string): string[] {
  const named = name ? thingKey(name) : null // imported patterns have no spoken name
  return [praiseKey(rng), ...(named ? [named] : [])]
}
