import { praiseKey } from '../shared/praise'
export interface Rect { x: number; y: number; w: number; h: number }
/** `jigsaw`: pieces have tabs and notches; otherwise they are plain rectangles. */
export interface LevelSpec { cols: number; rows: number; ghost: boolean; jigsaw?: boolean }

/** 4, 6, 9, 12 pieces (rectangles), then 24, 48 and 96 with real puzzle-piece shapes. Only the first level shows a faint picture on the board. */
export const LEVELS: LevelSpec[] = [
  { cols: 2, rows: 2, ghost: true },
  { cols: 3, rows: 2, ghost: false },
  { cols: 3, rows: 3, ghost: false },
  { cols: 4, rows: 3, ghost: false },
  { cols: 4, rows: 6, ghost: false, jigsaw: true },
  { cols: 6, rows: 8, ghost: false, jigsaw: true },
  { cols: 8, rows: 12, ghost: false, jigsaw: true },
]

/** Stage coordinates (1600×1000): the board on the left, a tray with the loose pieces on the right. */
export const BOARD: Rect = { x: 60, y: 230, w: 600, h: 600 }
export const TRAY: Rect = { x: 720, y: 330, w: 840, h: 630 }
/** The whole picture as a small reference above the tray, so the child always sees what to build. */
export const PREVIEW: Rect = { x: 1400, y: 150, w: 160, h: 160 }
/** How close (px) a dropped piece must be to its slot to snap in. Generous, for small hands. */
export const SNAP = 80

export function pieceSize(spec: LevelSpec, board: Rect = BOARD): { w: number; h: number } {
  return { w: board.w / spec.cols, h: board.h / spec.rows }
}

/** Slot `index` (row by row) on the board. */
export function slotRect(spec: LevelSpec, index: number, board: Rect = BOARD): Rect {
  const { w, h } = pieceSize(spec, board)
  return { x: board.x + (index % spec.cols) * w, y: board.y + Math.floor(index / spec.cols) * h, w, h }
}

/** True when a piece dropped with its top-left at `topLeft` is close enough to its own slot. */
export function snapsTo(spec: LevelSpec, index: number, topLeft: { x: number; y: number }, board: Rect = BOARD, snap = SNAP): boolean {
  const slot = slotRect(spec, index, board)
  return Math.hypot(topLeft.x - slot.x, topLeft.y - slot.y) <= snap
}

/**
 * Loose starting positions (top-left) for all pieces: every piece gets its own cell of the tray
 * (cells are at least piece-sized, so nothing overlaps) with some jitter inside the cell.
 */
export function scatter(spec: LevelSpec, rng: () => number, tray: Rect = TRAY, board: Rect = BOARD): { x: number; y: number }[] {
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
  snap = SNAP,
): number | null {
  let best: number | null = null
  let bestDistance = Infinity
  for (let slot = 0; slot < spec.cols * spec.rows; slot++) {
    if (classes[slot] !== classes[piece] || occupied[slot]) continue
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
 * A tip for when nothing happened for a while: the first free slot and a loose piece that fits it
 * (its own, or an identical one). Null when the puzzle is done.
 */
export function hintFor(classes: number[], slots: (number | null)[]): { slot: number; piece: number } | null {
  const taken = new Set(slots.filter((s): s is number => s !== null))
  const slot = classes.findIndex((_, s) => !taken.has(s))
  if (slot < 0) return null
  const piece = classes.findIndex((c, i) => slots[i] === null && c === classes[slot])
  return piece < 0 ? null : { slot, piece }
}

/** Sign of every inner edge, fixed per level: +1 = the tab points right/down, -1 = left/up. */
function edgeSign(level: number, kind: 'v' | 'h', col: number, row: number): 1 | -1 {
  let x = (level * 73856093) ^ (col * 19349663) ^ (row * 83492791) ^ (kind === 'v' ? 0x5bd1e995 : 0x1b873593)
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d)
  x = Math.imul(x ^ (x >>> 12), 0x297a2d39)
  return ((x ^ (x >>> 15)) & 1) === 0 ? 1 : -1
}

/** Extra room around a jigsaw piece for its tabs. */
export const tabMargin = (spec: LevelSpec, board: Rect = BOARD): number => {
  const { w, h } = pieceSize(spec, board)
  return Math.ceil(Math.min(w, h) * 0.27) + 1
}

/**
 * CSS `path()` of a jigsaw piece in the coordinates of its box (cell plus `tabMargin` on all sides).
 * Neighbours get opposite signs on their shared edge, so a tab always fits the notch next to it.
 */
export function jigsawPath(spec: LevelSpec, index: number, level: number, board: Rect = BOARD): string {
  const { w, h } = pieceSize(spec, board)
  const m = tabMargin(spec, board)
  const d = Math.min(w, h) * 0.24
  const col = index % spec.cols
  const row = Math.floor(index / spec.cols)
  const right = col < spec.cols - 1 ? edgeSign(level, 'v', col, row) : 0
  const left = col > 0 ? -edgeSign(level, 'v', col - 1, row) : 0
  const bottom = row < spec.rows - 1 ? edgeSign(level, 'h', col, row) : 0
  const top = row > 0 ? -edgeSign(level, 'h', col, row - 1) : 0
  const f = (n: number) => Math.round(n * 100) / 100
  const out: string[] = [`M ${m} ${m}`]
  // One side: from a to b, outward normal n, sign 1 tab / -1 notch / 0 flat.
  const side = (ax: number, ay: number, bx: number, by: number, nx: number, ny: number, sign: number) => {
    const L = Math.hypot(bx - ax, by - ay)
    const dx = (bx - ax) / L
    const dy = (by - ay) / L
    const P = (u: number, v: number) => `${f(ax + dx * u * L + nx * v * d * sign)} ${f(ay + dy * u * L + ny * v * d * sign)}`
    if (sign === 0) { out.push(`L ${f(bx)} ${f(by)}`); return }
    out.push(`L ${P(0.38, 0)}`)
    out.push(`C ${P(0.42, 0)} ${P(0.34, 0.55)} ${P(0.36, 0.8)}`)
    out.push(`C ${P(0.38, 1.15)} ${P(0.62, 1.15)} ${P(0.64, 0.8)}`)
    out.push(`C ${P(0.66, 0.55)} ${P(0.58, 0)} ${P(0.62, 0)}`)
    out.push(`L ${f(bx)} ${f(by)}`)
  }
  side(m, m, m + w, m, 0, -1, top)
  side(m + w, m, m + w, m + h, 1, 0, right)
  side(m + w, m + h, m, m + h, 0, 1, bottom)
  side(m, m + h, m, m, -1, 0, left)
  out.push('Z')
  return out.join(' ')
}
