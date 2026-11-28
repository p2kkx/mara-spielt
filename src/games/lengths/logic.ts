import { COLS, GRID, CELL, ROWS, cellAt } from '../melody/logic'

export { COLS, GRID, CELL, ROWS, cellAt }

/** A drawn note: it starts in column `col`, lies on scale degree `row` (0 = C4 ... 7 = C5) and lasts `len` steps. */
export interface Block { col: number; row: number; len: number }

/** The longest note that can still be drawn from column `col`. */
export const maxLen = (col: number): number => COLS - col

/** Puts a note into the melody. Notes of the same row that it overlaps are replaced, so a row never holds two notes at once. */
export function placeBlock(blocks: Block[], b: Block): Block[] {
  const len = Math.max(1, Math.min(b.len, maxLen(b.col)))
  const next = { ...b, len }
  return [...blocks.filter((o) => o.row !== next.row || o.col + o.len <= next.col || o.col >= next.col + next.len), next]
}

/** The note that covers the cell, if any. */
export const blockAt = (blocks: Block[], col: number, row: number): Block | undefined => blocks.find((b) => b.row === row && col >= b.col && col < b.col + b.len)

export const removeBlock = (blocks: Block[], b: Block): Block[] => blocks.filter((o) => o !== b)

/** The length of a note dragged from `startCol` to `endCol` (dragging to the left makes no shorter than 1). */
export const dragLen = (startCol: number, endCol: number): number => Math.max(1, Math.min(endCol - startCol + 1, maxLen(startCol)))

export const signature = (blocks: Block[]): string => [...blocks].sort((a, b) => a.col - b.col || a.row - b.row).map((b) => `${b.col}.${b.row}.${b.len}`).join(',')

/** A new melody with at least 3 notes of which at least two have different lengths earns a star (at most one per `gapMs`). */
export function shouldReward(blocks: Block[], lastSig: string | null, lastAt: number, now: number, gapMs: number): boolean {
  return blocks.length >= 3 && new Set(blocks.map((b) => b.len)).size >= 2 && signature(blocks) !== lastSig && now - lastAt >= gapMs
}

export const askSpeech = (): string[] => ['lengths.ask.1']
