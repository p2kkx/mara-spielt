/**
 * Waben-Regen: a pure grid simulation of falling hexagon pieces.
 *
 * The field is a column-major grid `field[c][r]` (r = 0 is the top row) of flat-topped hexagons;
 * odd columns sit half a cell lower. A cell holds a colour index or null.
 * A piece is three hexes stacked in one column; `r` is the row of its top hex (negative while above the field).
 */

export type Field = (number | null)[][]
export interface Piece { c: number; r: number; colors: [number, number, number] }
export type Cell = [number, number]

export const COLS = 7
export const ROWS = 8

export interface LevelDef { colors: number; fallMs: number }
export const LEVELS: LevelDef[] = [
  { colors: 3, fallMs: 1400 },
  { colors: 4, fallMs: 1100 },
  { colors: 5, fallMs: 800 },
]

/** A star for every this many cleared hexes. */
export const GOAL = 10

export const emptyField = (cols = COLS, rows = ROWS): Field => Array.from({ length: cols }, () => Array(rows).fill(null))
const rowsOf = (f: Field) => f[0].length
const clone = (f: Field): Field => f.map((col) => col.slice())

/** A new piece over the middle column; only its bottom hex shows at first. */
export function newPiece(nColors: number, rng: () => number, cols = COLS): Piece {
  const pick = () => Math.floor(rng() * nColors)
  let colors: [number, number, number] = [pick(), pick(), pick()]
  // three equal hexes would vanish on their own: keep at least one different
  while (nColors > 1 && colors[0] === colors[1] && colors[1] === colors[2]) colors = [colors[0], colors[1], pick()]
  return { c: Math.floor(cols / 2), r: -2, colors }
}

export function canPlace(f: Field, c: number, r: number): boolean {
  if (c < 0 || c >= f.length) return false
  for (let i = 0; i < 3; i++) {
    const rr = r + i
    if (rr >= rowsOf(f)) return false
    if (rr >= 0 && f[c][rr] !== null) return false
  }
  return true
}

export const move = (f: Field, p: Piece, dx: -1 | 1): Piece => (canPlace(f, p.c + dx, p.r) ? { ...p, c: p.c + dx } : p)

/** The colours move one hex down; the bottom one comes up to the top. */
export const rotate = (p: Piece): Piece => ({ ...p, colors: [p.colors[2], p.colors[0], p.colors[1]] })

/** One row down, or null when the piece has landed. */
export const fall = (f: Field, p: Piece): Piece | null => (canPlace(f, p.c, p.r + 1) ? { ...p, r: p.r + 1 } : null)

/** Writes the piece into the field. `overflow` is true when part of it stuck out above the top. */
export function lock(f: Field, p: Piece): { field: Field; overflow: boolean } {
  const field = clone(f)
  let overflow = false
  p.colors.forEach((color, i) => {
    const rr = p.r + i
    if (rr < 0) overflow = true
    else field[p.c][rr] = color
  })
  return { field, overflow }
}

type Dir = 'v' | 'dr' | 'ur'
const DIRS: Dir[] = ['v', 'dr', 'ur']
function next(c: number, r: number, d: Dir): Cell {
  if (d === 'v') return [c, r + 1]
  const even = c % 2 === 0
  if (d === 'dr') return even ? [c + 1, r] : [c + 1, r + 1]
  return even ? [c + 1, r - 1] : [c + 1, r]
}

/** All cells that are part of a line of 3 or more equal colours, in any of the three hex directions. */
export function findMatches(f: Field): Cell[] {
  const cols = f.length
  const rows = rowsOf(f)
  const at = (c: number, r: number) => (c >= 0 && c < cols && r >= 0 && r < rows ? f[c][r] : null)
  const hit = new Set<string>()
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const color = f[c][r]
      if (color === null) continue
      for (const d of DIRS) {
        const line: Cell[] = [[c, r]]
        let [nc, nr] = next(c, r, d)
        while (at(nc, nr) === color) {
          line.push([nc, nr])
          ;[nc, nr] = next(nc, nr, d)
        }
        if (line.length >= 3) for (const [lc, lr] of line) hit.add(`${lc},${lr}`)
      }
    }
  }
  return [...hit].map((k) => k.split(',').map(Number) as Cell)
}

/** Lets every column settle downwards (no gaps under a hex). */
export function settle(f: Field): Field {
  const rows = rowsOf(f)
  return f.map((col) => {
    const kept = col.filter((x) => x !== null)
    return [...Array(rows - kept.length).fill(null), ...kept]
  })
}

/** Removes the given cells, then the hexes above fall down. */
export function clearCells(f: Field, cells: Cell[]): Field {
  const field = clone(f)
  for (const [c, r] of cells) field[c][r] = null
  return settle(field)
}

/** Clears matches again and again until nothing matches (chain reactions). */
export function resolve(f: Field): { field: Field; cleared: number; chains: number } {
  let field = f
  let cleared = 0
  let chains = 0
  for (;;) {
    const m = findMatches(field)
    if (m.length === 0) return { field, cleared, chains }
    cleared += m.length
    chains++
    field = clearCells(field, m)
  }
}

/** True when a hex sits in the top row: the next piece would have no room. */
export const topReached = (f: Field) => f.some((col) => col[0] !== null)

/** No game over: the lower half of the field clears and the rest sinks down. */
export function sinkAway(f: Field): Field {
  const rows = rowsOf(f)
  const half = Math.floor(rows / 2)
  return settle(f.map((col) => col.map((x, r) => (r >= half ? null : x))))
}
