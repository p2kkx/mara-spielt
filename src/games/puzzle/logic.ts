import { praiseKey } from '../shared/praise'
export interface Rect { x: number; y: number; w: number; h: number }
/** Every piece has the typical puzzle shape (tabs and notches). `hard`: a piece only snaps at the border, in the corners or next to a piece that is already placed. */
export interface LevelSpec { cols: number; rows: number; ghost: boolean; hard?: boolean }

/** 4, 6, 9, 12, 24, 48 and 96 pieces; then the same 24, 48 and 96 again in the hard mode. Only the first level shows a faint picture on the board. */
export const LEVELS: LevelSpec[] = [
  { cols: 2, rows: 2, ghost: true },
  { cols: 3, rows: 2, ghost: false },
  { cols: 3, rows: 3, ghost: false },
  { cols: 4, rows: 3, ghost: false },
  { cols: 4, rows: 6, ghost: false },
  { cols: 6, rows: 8, ghost: false },
  { cols: 8, rows: 12, ghost: false },
  { cols: 4, rows: 6, ghost: false, hard: true },
  { cols: 6, rows: 8, ghost: false, hard: true },
  { cols: 8, rows: 12, ghost: false, hard: true },
]

/** Stage coordinates (1600×1000): the board on the left, a tray with the loose pieces on the right. */
export const BOARD: Rect = { x: 60, y: 230, w: 600, h: 600 }
export const TRAY: Rect = { x: 720, y: 322, w: 840, h: 608 }
/** The whole picture as a small reference above the tray, so the child always sees what to build. */
export const PREVIEW: Rect = { x: 1400, y: 150, w: 160, h: 160 }
/** The hint button (a light bulb), left of the reference picture. */
export const HINT_BUTTON: Rect = { x: 1230, y: 170, w: 130, h: 130 }

/**
 * How close (px) a dropped piece must be to its slot to snap in: a third of the piece, so small pieces
 * do not snap from far away (never less than 14 px, never more than 80 px, for small hands).
 */
export function snapDistance(spec: LevelSpec, board: Rect = BOARD): number {
  const { w, h } = pieceSize(spec, board)
  return Math.min(80, Math.max(14, Math.min(w, h) / 3))
}

/** The slots a piece may snap into right now: all of them, or in the hard mode only border slots and slots next to a placed piece. */
export function snappable(spec: LevelSpec, slot: number, occupied: boolean[]): boolean {
  if (!spec.hard) return true
  const col = slot % spec.cols
  const row = Math.floor(slot / spec.cols)
  if (col === 0 || row === 0 || col === spec.cols - 1 || row === spec.rows - 1) return true
  return occupied[slot - 1] || occupied[slot + 1] || occupied[slot - spec.cols] || occupied[slot + spec.cols] || false
}

export function pieceSize(spec: LevelSpec, board: Rect = BOARD): { w: number; h: number } {
  return { w: board.w / spec.cols, h: board.h / spec.rows }
}

/** Slot `index` (row by row) on the board. */
export function slotRect(spec: LevelSpec, index: number, board: Rect = BOARD): Rect {
  const { w, h } = pieceSize(spec, board)
  return { x: board.x + (index % spec.cols) * w, y: board.y + Math.floor(index / spec.cols) * h, w, h }
}

/** True when a piece dropped with its top-left at `topLeft` is close enough to its own slot. */
export function snapsTo(spec: LevelSpec, index: number, topLeft: { x: number; y: number }, board: Rect = BOARD, snap = snapDistance(spec, board)): boolean {
  const slot = slotRect(spec, index, board)
  return Math.hypot(topLeft.x - slot.x, topLeft.y - slot.y) <= snap
}

/**
 * Loose starting positions (top-left) for all pieces: every piece gets its own cell of the tray
 * (cells are at least piece-sized, so nothing overlaps) with some jitter inside the cell.
 */
export function scatter(spec: LevelSpec, rngIn: () => number, trayIn: Rect = TRAY, board: Rect = BOARD): { x: number; y: number }[] {
  const rng = rngIn
  const m = tabMargin(spec, board)
  // the whole piece box (tabs included) must stay on the stage
  const tray = { ...trayIn, w: Math.min(trayIn.w, 1600 - m - trayIn.x), h: Math.min(trayIn.h, 1000 - m - trayIn.y) }
  const { w, h } = pieceSize(spec, board)
  const n = spec.cols * spec.rows
  const cols = Math.max(1, Math.floor(tray.w / w))
  const rows = Math.ceil(n / cols)
  const cellW = tray.w / cols
  const cellH = tray.h / rows
  // Shuffle which piece goes to which cell, so neighbours in the picture are not neighbours in the tray.
  const cells = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[cells[i], cells[j]] = [cells[j], cells[i]]
  }
  return cells.map((cell) => ({
    x: tray.x + (cell % cols) * cellW + rng() * Math.max(0, cellW - w),
    y: tray.y + Math.floor(cell / cols) * cellH + rng() * Math.max(0, cellH - h),
  }))
}

/** Same signature, same class: pieces in one class look identical and are interchangeable. */
export function classesFromSignatures(signatures: string[]): number[] {
  const ids = new Map<string, number>()
  return signatures.map((sig) => {
    if (!ids.has(sig)) ids.set(sig, ids.size)
    return ids.get(sig)!
  })
}

/**
 * The slot a dropped piece snaps into, or null. A piece fits its own slot and the slot of every
 * piece that looks identical (`classes`), if that slot is free (`occupied[slot]`) and close enough.
 */
export function slotFor(
  spec: LevelSpec,
  piece: number,
  topLeft: { x: number; y: number },
  classes: number[],
  occupied: boolean[],
  board: Rect = BOARD,
  snap = snapDistance(spec, board),
): number | null {
  let best: number | null = null
  let bestDistance = Infinity
  for (let slot = 0; slot < spec.cols * spec.rows; slot++) {
    if (classes[slot] !== classes[piece] || occupied[slot] || !snappable(spec, slot, occupied)) continue
    const r = slotRect(spec, slot, board)
    const d = Math.hypot(topLeft.x - r.x, topLeft.y - r.y)
    if (d <= snap && d < bestDistance) {
      best = slot
      bestDistance = d
    }
  }
  return best
}

/**
 * A compact fingerprint of the picture inside `rect` (RGBA pixel data of the whole image):
 * average colour and opacity of a cells×cells grid, coarsely quantised, so slices that look
 * the same (empty margins, flat colour) get the same string.
 */
export function sliceSignature(data: Uint8ClampedArray, imgW: number, imgH: number, rect: Rect, cells = 6): string {
  const parts: string[] = []
  for (let cy = 0; cy < cells; cy++) {
    for (let cx = 0; cx < cells; cx++) {
      const x0 = Math.floor(rect.x + (cx * rect.w) / cells)
      const x1 = Math.max(x0 + 1, Math.floor(rect.x + ((cx + 1) * rect.w) / cells))
      const y0 = Math.floor(rect.y + (cy * rect.h) / cells)
      const y1 = Math.max(y0 + 1, Math.floor(rect.y + ((cy + 1) * rect.h) / cells))
      let r = 0, g = 0, b = 0, a = 0, n = 0
      for (let y = y0; y < y1 && y < imgH; y++)
        for (let x = x0; x < x1 && x < imgW; x++) {
          const i = (y * imgW + x) * 4
          r += data[i] * data[i + 3]; g += data[i + 1] * data[i + 3]; b += data[i + 2] * data[i + 3]; a += data[i + 3]; n++
        }
      if (a === 0 || n === 0) { parts.push('-'); continue }
      parts.push(`${(r / a) >> 5}${(g / a) >> 5}${(b / a) >> 5}${(a / n) >> 6}`)
    }
  }
  return parts.join(',')
}

export const isComplete = (placed: boolean[]): boolean => placed.length > 0 && placed.every(Boolean)

/** After a finished puzzle: a praise clip, then the sentence clip "M wie Maus." (only for a picture with a word). */
export function completionSpeech(word: string | undefined, rng: () => number): string[] {
  return word ? [praiseKey(rng), `intro.${word}`] : [praiseKey(rng)]
}

/**
 * A tip when the child asks for one: a random free slot that a piece could snap into right now,
 * and a random loose piece that fits it (its own, or an identical one). Null when the puzzle is done.
 */
export function hintFor(spec: LevelSpec, classes: number[], slots: (number | null)[], rng: () => number): { slot: number; piece: number } | null {
  const taken = new Set(slots.filter((s): s is number => s !== null))
  const occupied = classes.map((_, s) => taken.has(s))
  const free = classes.map((_, s) => s).filter((s) => !occupied[s] && snappable(spec, s, occupied))
  if (free.length === 0) return null
  const slot = free[Math.floor(rng() * free.length)]
  const pieces = classes.map((_, i) => i).filter((i) => slots[i] === null && classes[i] === classes[slot])
  return pieces.length === 0 ? null : { slot, piece: pieces[Math.floor(rng() * pieces.length)] }
}

/** A stable pseudo-random number in [0, 1) for one inner edge of one level; `salt` tells the properties of an edge apart. */
function edgeRandom(level: number, kind: 'v' | 'h', col: number, row: number, salt: number): number {
  let x = (level * 73856093) ^ (col * 19349663) ^ (row * 83492791) ^ (kind === 'v' ? 0x5bd1e995 : 0x1b873593) ^ Math.imul(salt + 1, 0x9e3779b1)
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d)
  x = Math.imul(x ^ (x >>> 12), 0x297a2d39)
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296
}

/** Sign of every inner edge, fixed per level: +1 = the tab points right/down, -1 = left/up. */
const edgeSign = (level: number, kind: 'v' | 'h', col: number, row: number): 1 | -1 => (edgeRandom(level, kind, col, row, 0) < 0.5 ? 1 : -1)

/**
 * The tab of an inner edge as a chain of cubic curves in edge coordinates (u along the edge from 0 to 1,
 * v away from it, in units of the tab depth). Every edge has its own tab: it sits a little off the middle,
 * is wider or narrower, deeper or flatter, has a thicker or thinner neck and leans to one side.
 */
function tabChain(level: number, kind: 'v' | 'h', col: number, row: number): [number, number][] {
  const r = (salt: number, lo: number, hi: number) => lo + (hi - lo) * edgeRandom(level, kind, col, row, salt)
  const c = r(1, 0.44, 0.56)
  const neck = r(2, 0.085, 0.14)
  const knob = r(3, 0.12, 0.17)
  const H = r(4, 0.88, 1.06)
  const lean = r(5, -0.07, 0.07)
  const u0 = c - neck, u1 = c + neck, k0 = c - knob, k1 = c + knob
  const pts: [number, number][] = [
    [0, 0],
    [u0 / 3, 0], [(2 * u0) / 3, 0], [u0, 0],
    [u0 + 0.04, 0], [k0 - 0.02, 0.55 * H], [k0, 0.8 * H],
    [k0 + 0.02, 1.15 * H], [k1 - 0.02, 1.15 * H], [k1, 0.8 * H],
    [k1 + 0.02, 0.55 * H], [u1 - 0.04, 0], [u1, 0],
    [u1 + (1 - u1) / 3, 0], [u1 + (2 * (1 - u1)) / 3, 0], [1, 0],
  ]
  return pts.map(([u, v]) => [u + lean * v, v])
}

/** Extra room around a piece for its tabs. */
export const tabMargin = (spec: LevelSpec, board: Rect = BOARD): number => Math.ceil(tabDepth(spec, board) * 1.4) + 1

/** How far the middle of a tab reaches out (px): about a quarter of the piece, but not more than 52 px on the big pieces. */
const tabDepth = (spec: LevelSpec, board: Rect = BOARD): number => {
  const { w, h } = pieceSize(spec, board)
  return Math.min(52, Math.min(w, h) * 0.24)
}

/**
 * CSS `path()` of a piece in the coordinates of its box (cell plus `tabMargin` on all sides).
 * Neighbours get opposite signs on their shared edge and the very same curve (run the other way round),
 * so a tab always fits the notch next to it, while every edge has its own shape.
 */
export function jigsawPath(spec: LevelSpec, index: number, level: number, board: Rect = BOARD): string {
  const { w, h } = pieceSize(spec, board)
  const m = tabMargin(spec, board)
  const d = tabDepth(spec, board)
  const col = index % spec.cols
  const row = Math.floor(index / spec.cols)
  const f = (n: number) => Math.round(n * 100) / 100
  const out: string[] = [`M ${m} ${m}`]
  // One side from a to b with outward normal n. `sign` 1 tab / -1 notch / 0 flat; `edge` identifies the shared edge; `forward`: the side runs the way the edge's curve is defined.
  const side = (ax: number, ay: number, bx: number, by: number, nx: number, ny: number, sign: number, edge: { kind: 'v' | 'h'; col: number; row: number }, forward: boolean) => {
    if (sign === 0) { out.push(`L ${f(bx)} ${f(by)}`); return }
    const L = Math.hypot(bx - ax, by - ay)
    const dx = (bx - ax) / L
    const dy = (by - ay) / L
    let chain = tabChain(level, edge.kind, edge.col, edge.row)
    if (!forward) chain = chain.map(([u, v]) => [1 - u, v] as [number, number]).reverse()
    const P = ([u, v]: [number, number]) => `${f(ax + dx * u * L + nx * v * d * sign)} ${f(ay + dy * u * L + ny * v * d * sign)}`
    for (let i = 1; i < chain.length; i += 3) out.push(`C ${P(chain[i])} ${P(chain[i + 1])} ${P(chain[i + 2])}`)
  }
  const right = col < spec.cols - 1 ? edgeSign(level, 'v', col, row) : 0
  const left = col > 0 ? -edgeSign(level, 'v', col - 1, row) : 0
  const bottom = row < spec.rows - 1 ? edgeSign(level, 'h', col, row) : 0
  const top = row > 0 ? -edgeSign(level, 'h', col, row - 1) : 0
  side(m, m, m + w, m, 0, -1, top, { kind: 'h', col, row: row - 1 }, true)
  side(m + w, m, m + w, m + h, 1, 0, right, { kind: 'v', col, row }, true)
  side(m + w, m + h, m, m + h, 0, 1, bottom, { kind: 'h', col, row }, false)
  side(m, m + h, m, m, -1, 0, left, { kind: 'v', col: col - 1, row }, false)
  out.push('Z')
  return out.join(' ')
}
