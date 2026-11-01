/** The area of the home screen for game tiles (below the caption band, clear of the stars and the lock). */
export const REGION = { w: 1500, h: 760, gap: 36, max: 320 }

/** Columns and tile size so that `n` square tiles fill the region as large as possible. */
export function tileLayout(n: number): { cols: number; size: number } {
  let best = { cols: 1, size: 0 }
  for (let cols = 1; cols <= Math.max(1, n); cols++) {
    const rows = Math.ceil(n / cols)
    const size = Math.floor(Math.min((REGION.w - REGION.gap * (cols - 1)) / cols, (REGION.h - REGION.gap * (rows - 1)) / rows, REGION.max))
    if (size > best.size) best = { cols, size }
  }
  return best
}
