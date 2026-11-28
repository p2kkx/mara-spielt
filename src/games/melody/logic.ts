import { praiseKey } from '../shared/praise'

export const COLS = 16
export const ROWS = 8
/** The grid on the stage: 16 steps wide, 8 rows high (the top row is the highest note, C5). */
export const GRID = { x: 200, y: 190, w: 1200, h: 620 }
export const CELL = { w: GRID.w / COLS, h: GRID.h / ROWS }

/** One scale degree (0 = C4 ... 7 = C5) or null per step: one note per column, so it is always a melody. */
export type Melody = (number | null)[]
export const emptyMelody = (): Melody => Array(COLS).fill(null)

/** The cell under a stage point, `row` as scale degree (0 at the bottom), or null outside the grid. */
export function cellAt(p: { x: number; y: number }): { col: number; row: number } | null {
  if (p.x < GRID.x || p.y < GRID.y || p.x >= GRID.x + GRID.w || p.y >= GRID.y + GRID.h) return null
  return { col: Math.floor((p.x - GRID.x) / CELL.w), row: ROWS - 1 - Math.floor((p.y - GRID.y) / CELL.h) }
}

export function toggleNote(m: Melody, col: number, row: number): Melody {
  const next = [...m]
  next[col] = next[col] === row ? null : row
  return next
}

/** A dragged line sets a note in every column between the two points. */
export function drawLine(m: Melody, a: { col: number; row: number }, b: { col: number; row: number }): Melody {
  const next = [...m]
  const [from, to] = a.col <= b.col ? [a, b] : [b, a]
  for (let c = from.col; c <= to.col; c++) {
    const t = to.col === from.col ? 1 : (c - from.col) / (to.col - from.col)
    next[c] = Math.round(from.row + (to.row - from.row) * t)
  }
  return next
}

export const countNotes = (m: Melody): number => m.filter((n) => n !== null).length
export const signature = (m: Melody): string => m.map((n) => n ?? '-').join(',')

/** Free play gives a star for the first loop of a new melody with at least 4 notes, at most once per `gapMs`. */
export function shouldReward(m: Melody, lastSig: string | null, lastAt: number, now: number, gapMs: number): boolean {
  return countNotes(m) >= 4 && signature(m) !== lastSig && now - lastAt >= gapMs
}

/** Public-domain tunes as scale degrees (0 = C ... 6 = H, 7 = high C). */
export interface Tune { id: string; notes: number[] }
export const TUNES: Tune[] = [
  { id: 'entchen', notes: [0, 1, 2, 3, 4, 4, 5, 5, 5, 5, 4] },
  { id: 'haenschen', notes: [4, 2, 2, 3, 1, 1, 0, 1, 2, 3, 4, 4, 4] },
  { id: 'freude', notes: [2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 2, 1, 1] },
  { id: 'jakob', notes: [0, 1, 2, 0, 0, 1, 2, 0, 2, 3, 4, 2, 3, 4] },
  { id: 'weihnachtsmann', notes: [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0] },
  { id: 'fuchs', notes: [0, 1, 2, 3, 4, 4, 4, 4, 5, 3, 7, 5, 4] },
]
/** The tune as faint cells: step i holds degree notes[i]. */
export const tuneGhost = (t: Tune): Melody => Array.from({ length: COLS }, (_, i) => t.notes[i] ?? null)
export function nextTune(rng: () => number, previous?: string): Tune {
  const choices = TUNES.filter((t) => t.id !== previous)
  return choices[Math.floor(rng() * choices.length)]
}

export const askSpeech = (level: number): string[] => [`melody.ask.${level}`]
export const hintSpeech = (): string[] => ['hint.not_quite', 'melody.hint', 'hint.glow']
export const winSpeech = (tune: string, rng: () => number): string[] => [praiseKey(rng), `melody.tune.${tune}`]

/** The column of the next note to the right of `from` (-1: before the first), wrapping around; null when the grid is empty. */
export function nextNoteCol(notes: Melody, from: number): number | null {
  for (let k = 1; k <= notes.length; k++) {
    const c = (from + k + notes.length) % notes.length
    if (notes[c] !== null) return c
  }
  return null
}
