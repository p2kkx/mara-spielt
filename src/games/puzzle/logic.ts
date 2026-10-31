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
export const BOARD: Rect = { x: 100, y: 200, w: 700, h: 700 }
export const TRAY: Rect = { x: 880, y: 170, w: 640, h: 780 }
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

/** Loose starting positions (top-left) for all pieces, spread over the tray with some jitter. */
export function scatter(spec: LevelSpec, rng: () => number, tray: Rect = TRAY, board: Rect = BOARD): { x: number; y: number }[] {
  const { w, h } = pieceSize(spec, board)
  const n = spec.cols * spec.rows
  const cols = Math.ceil(Math.sqrt(n))
  const rows = Math.ceil(n / cols)
  const freeW = Math.max(0, tray.w - w)
  const freeH = Math.max(0, tray.h - h)
  // Shuffle which piece goes to which cell, so neighbours in the picture are not neighbours in the tray.
  const cells = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[cells[i], cells[j]] = [cells[j], cells[i]]
  }
  return Array.from({ length: n }, (_, piece) => {
    const cell = cells[piece]
    const cx = cell % cols
    const cy = Math.floor(cell / cols)
    const fx = (cx + 0.15 + 0.7 * rng()) / cols
    const fy = (cy + 0.15 + 0.7 * rng()) / rows
    return { x: tray.x + Math.min(1, fx) * freeW, y: tray.y + Math.min(1, fy) * freeH }
  })
}

export const isComplete = (placed: boolean[]): boolean => placed.length > 0 && placed.every(Boolean)

/** After a finished puzzle: a praise clip, then the sentence clip "M wie Maus." */
export function completionSpeech(word: string, rng: () => number): string[] {
  return [`praise.${Math.floor(rng() * 6) + 1}`, `intro.${word}`]
}
