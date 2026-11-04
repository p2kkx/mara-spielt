/**
 * Flood fill by region: returns a mask (1 = pixel belongs to the region) of all open pixels
 * connected (4-neighbourhood) to the clicked one, or null when the click lands on a line or
 * outside the picture. `barrier[y*w+x] = 1` marks line pixels.
 */
export function regionAt(barrier: Uint8Array, w: number, h: number, x: number, y: number): Uint8Array | null {
  if (x < 0 || y < 0 || x >= w || y >= h || barrier[y * w + x]) return null
  const region = new Uint8Array(w * h)
  const stack: number[] = [x, y]
  while (stack.length) {
    const sy = stack.pop()!
    let sx = stack.pop()!
    if (region[sy * w + sx]) continue
    // Walk left to the start of the run, then fill rightwards and queue the rows above and below.
    while (sx > 0 && !barrier[sy * w + sx - 1] && !region[sy * w + sx - 1]) sx--
    let upOpen = false
    let downOpen = false
    for (let cx = sx; cx < w && !barrier[sy * w + cx] && !region[sy * w + cx]; cx++) {
      region[sy * w + cx] = 1
      if (sy > 0) {
        const open = !barrier[(sy - 1) * w + cx] && !region[(sy - 1) * w + cx]
        if (open && !upOpen) stack.push(cx, sy - 1)
        upOpen = open
      }
      if (sy < h - 1) {
        const open = !barrier[(sy + 1) * w + cx] && !region[(sy + 1) * w + cx]
        if (open && !downOpen) stack.push(cx, sy + 1)
        downOpen = open
      }
    }
  }
  return region
}

/** Square dilation: every cell within `r` cells (in x and y) of a set cell becomes set. */
export function dilate(mask: Uint8Array, w: number, h: number, r: number): Uint8Array {
  const tmp = new Uint8Array(w * h)
  const out = new Uint8Array(w * h)
  const prefix = new Int32Array(Math.max(w, h) + 1)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) prefix[x + 1] = prefix[x] + mask[y * w + x]
    for (let x = 0; x < w; x++) tmp[y * w + x] = prefix[Math.min(w - 1, x + r) + 1] - prefix[Math.max(0, x - r)] > 0 ? 1 : 0
  }
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) prefix[y + 1] = prefix[y] + tmp[y * w + x]
    for (let y = 0; y < h; y++) out[y * w + x] = prefix[Math.min(h - 1, y + r) + 1] - prefix[Math.max(0, y - r)] > 0 ? 1 : 0
  }
  return out
}

/**
 * Fill that survives small gaps in the outline. `closed` is `dilate(barrier, r)`: lines are thickened
 * so gaps up to 2r wide are sealed, the region is found with that, and then grown back by r so the
 * colour still reaches the real lines. A click inside the thickened band snaps to the nearest open cell.
 */
export function regionWithGapClosing(barrier: Uint8Array, closed: Uint8Array, w: number, h: number, x: number, y: number, r: number): Uint8Array | null {
  if (x < 0 || y < 0 || x >= w || y >= h || barrier[y * w + x]) return null
  let sx = x
  let sy = y
  if (closed[y * w + x]) {
    let best = Infinity
    for (let dy = -3 * r; dy <= 3 * r; dy++) {
      for (let dx = -3 * r; dx <= 3 * r; dx++) {
        const nx = x + dx
        const ny = y + dy
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || closed[ny * w + nx]) continue
        const d = dx * dx + dy * dy
        if (d < best) { best = d; sx = nx; sy = ny }
      }
    }
    if (best === Infinity) return null
  }
  const core = regionAt(closed, w, h, sx, sy)
  if (!core) return null
  const grown = dilate(core, w, h, r)
  const out = new Uint8Array(w * h)
  for (let i = 0; i < out.length; i++) out[i] = grown[i] && !barrier[i] ? 1 : 0
  return out
}

/** Inclusive pixel rectangle. */
export interface Box { x0: number; y0: number; x1: number; y1: number }

// Scratch buffers reused between fills (a 1000×1000 fill used to allocate about 8 MB every time).
const pool = new Map<number, Uint8Array[]>()
function scratch(n: number, slot: number): Uint8Array {
  let list = pool.get(n)
  if (!list) pool.set(n, (list = []))
  const b = (list[slot] ??= new Uint8Array(n))
  b.fill(0)
  return b
}

/**
 * Same result as `regionWithGapClosing`, but without new allocations and only working inside the
 * region's bounding box. Returns the mask (a shared scratch buffer: use it before the next fill) and
 * the box that holds every set pixel, or null.
 */
export function fillRegion(barrier: Uint8Array, closed: Uint8Array, w: number, h: number, x: number, y: number, r: number): { mask: Uint8Array; box: Box } | null {
  if (x < 0 || y < 0 || x >= w || y >= h || barrier[y * w + x]) return null
  let sx = x
  let sy = y
  if (closed[y * w + x]) {
    let best = Infinity
    for (let dy = -3 * r; dy <= 3 * r; dy++) {
      for (let dx = -3 * r; dx <= 3 * r; dx++) {
        const nx = x + dx
        const ny = y + dy
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || closed[ny * w + nx]) continue
        const d = dx * dx + dy * dy
        if (d < best) { best = d; sx = nx; sy = ny }
      }
    }
    if (best === Infinity) return null
  }
  const n = w * h
  // flood fill on the thickened lines, keeping the bounding box
  const core = scratch(n, 0)
  let x0 = sx, x1 = sx, y0 = sy, y1 = sy
  const stack: number[] = [sx, sy]
  while (stack.length) {
    const py = stack.pop()!
    let px = stack.pop()!
    if (core[py * w + px]) continue
    while (px > 0 && !closed[py * w + px - 1] && !core[py * w + px - 1]) px--
    let upOpen = false
    let downOpen = false
    if (px < x0) x0 = px
    if (py < y0) y0 = py
    if (py > y1) y1 = py
    let cx = px
    for (; cx < w && !closed[py * w + cx] && !core[py * w + cx]; cx++) {
      core[py * w + cx] = 1
      if (py > 0) {
        const open = !closed[(py - 1) * w + cx] && !core[(py - 1) * w + cx]
        if (open && !upOpen) stack.push(cx, py - 1)
        upOpen = open
      }
      if (py < h - 1) {
        const open = !closed[(py + 1) * w + cx] && !core[(py + 1) * w + cx]
        if (open && !downOpen) stack.push(cx, py + 1)
        downOpen = open
      }
    }
    if (cx - 1 > x1) x1 = cx - 1
  }
  // grow back by r, only inside the box widened by r
  const box: Box = { x0: Math.max(0, x0 - r), y0: Math.max(0, y0 - r), x1: Math.min(w - 1, x1 + r), y1: Math.min(h - 1, y1 + r) }
  const tmp = scratch(n, 1)
  const out = scratch(n, 2)
  const prefix = new Int32Array(Math.max(w, h) + 1)
  for (let yy = y0; yy <= y1; yy++) {
    for (let xx = box.x0; xx <= box.x1; xx++) prefix[xx + 1] = prefix[xx] + core[yy * w + xx]
    for (let xx = box.x0; xx <= box.x1; xx++) tmp[yy * w + xx] = prefix[Math.min(box.x1, xx + r) + 1] - prefix[Math.max(box.x0, xx - r)] > 0 ? 1 : 0
  }
  for (let xx = box.x0; xx <= box.x1; xx++) {
    for (let yy = box.y0; yy <= box.y1; yy++) prefix[yy + 1] = prefix[yy] + tmp[yy * w + xx]
    for (let yy = box.y0; yy <= box.y1; yy++) {
      const i = yy * w + xx
      out[i] = prefix[Math.min(box.y1, yy + r) + 1] - prefix[Math.max(box.y0, yy - r)] > 0 && !barrier[i] ? 1 : 0
    }
  }
  return { mask: out, box }
}

/** The exact fill reaches this many times the area of the gap-closing fill: it has leaked through a gap in the outline. */
export const LEAK_RATIO = 1.5

const area = (mask: Uint8Array, box: Box, w: number) => {
  let n = 0
  for (let y = box.y0; y <= box.y1; y++) for (let x = box.x0; x <= box.x1; x++) n += mask[y * w + x]
  return n
}

/**
 * The fill the game uses. First an exact fill along the real lines (`tight` = the lines grown by 1,
 * so faint anti-aliased pixels do not open pinholes; the colour is then grown back by 1 up to the
 * lines): narrow areas, tips and corners are filled completely. Only when that fill runs out through
 * a gap in the outline (much larger than the gap-closing fill) does the gap-closing fill win.
 */
export function fillSmart(barrier: Uint8Array, tight: Uint8Array, closed: Uint8Array, w: number, h: number, x: number, y: number, r: number): { mask: Uint8Array; box: Box } | null {
  if (x < 0 || y < 0 || x >= w || y >= h || barrier[y * w + x]) return null
  if (tight[y * w + x]) return fillRegion(barrier, closed, w, h, x, y, r) // right at a line: let the old fill snap
  const viaClosed = fillRegion(barrier, closed, w, h, x, y, r)
  const closedArea = viaClosed ? area(viaClosed.mask, viaClosed.box, w) : 0
  const closedBox = viaClosed?.box
  // fillRegion with r = 1 on `tight` is exactly "flood inside tight, grow back by 1, never onto a line".
  // It reuses the same scratch buffers, so copy the gap-closing result first if it might win.
  const keep = viaClosed && closedBox ? viaClosed.mask.slice() : null
  const exact = fillRegion(barrier, tight, w, h, x, y, 1)
  if (!exact) return viaClosed && keep && closedBox ? { mask: keep, box: closedBox } : null
  if (keep && closedBox && area(exact.mask, exact.box, w) > LEAK_RATIO * closedArea) return { mask: keep, box: closedBox }
  return exact
}
