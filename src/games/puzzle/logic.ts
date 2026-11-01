export interface Rect { x: number; y: number; w: number; h: number }
export interface LevelSpec { cols: number; rows: number; ghost: boolean }

/** 4, 6, 9 and 12 pieces. Only the first level shows a faint picture on the board. */
export const LEVELS: LevelSpec[] = [
  { cols: 2, rows: 2, ghost: true },
  { cols: 3, rows: 2, ghost: false },
  { cols: 3, rows: 3, ghost: false },
  { cols: 4, rows: 3, ghost: false },
]

/** Stage coordinates (1600×1000): the board on the left, a tray with the loose pieces on the right. */
export const BOARD: Rect = { x: 60, y: 230, w: 600, h: 600 }
export const TRAY: Rect = { x: 720, y: 330, w: 840, h: 630 }
/** The whole picture as a small reference above the tray, so the child always sees what to build. */
export const PREVIEW: Rect = { x: 1400, y: 165, w: 160, h: 160 }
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

/** After a finished puzzle: a praise clip, then the sentence clip "M wie Maus." */
export function completionSpeech(word: string, rng: () => number): string[] {
  return [`praise.${Math.floor(rng() * 6) + 1}`, `intro.${word}`]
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
