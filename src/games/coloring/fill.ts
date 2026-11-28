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
  if (r === 0) return { mask: core, box: { x0, y0, x1, y1 } } // nothing to grow back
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

let labelBuf: Int32Array | null = null
let queueBuf: Int32Array | null = null

/**
 * The fill the game uses ("watershed"). `tight` = the lines grown by 1 (no pinholes from
 * anti-aliasing), `closed` = the lines grown by r (gaps up to 2r sealed).
 * 1. The exact area around the click inside `tight` (it may run out through gaps in the outline).
 * 2. Inside it, the pieces that stay open when the gaps are sealed are the cores (e.g. "hill" and
 *    "meadow behind the gap").
 * 3. Every pixel of the exact area belongs to the core it reaches first without crossing a line.
 * The clicked core's pixels are filled: fills stop at gaps, yet narrow tips and corners are filled
 * completely (no square leftovers). With one core or none, the exact area is filled as it is.
 */
export function fillSmart(barrier: Uint8Array, tight: Uint8Array, closed: Uint8Array, w: number, h: number, x: number, y: number, r: number): { mask: Uint8Array; box: Box } | null {
  if (x < 0 || y < 0 || x >= w || y >= h || barrier[y * w + x]) return null
  let sx = x, sy = y
  if (tight[y * w + x]) {
    // right at a line: use the nearest open pixel
    let best = Infinity
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const nx = x + dx, ny = y + dy
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || tight[ny * w + nx]) continue
      if (dx * dx + dy * dy < best) { best = dx * dx + dy * dy; sx = nx; sy = ny }
    }
    if (best === Infinity) return null
  }
  // 1. exact area (fillRegion with r = 0 is a plain flood inside `tight`)
  const exact = fillRegion(barrier, tight, w, h, sx, sy, 0)
  if (!exact) return null
  const { mask: area, box } = exact
  const n = w * h
  if (!labelBuf || labelBuf.length !== n) { labelBuf = new Int32Array(n); queueBuf = new Int32Array(n) }
  const label = labelBuf, queue = queueBuf!
  for (let yy = box.y0; yy <= box.y1; yy++) label.fill(0, yy * w + box.x0, yy * w + box.x1 + 1)
  // 2. cores: connected pieces of the area outside the sealed lines (the queue holds them one after the other)
  const starts: number[] = []
  let qEnd = 0
  for (let yy = box.y0; yy <= box.y1; yy++) {
    for (let xx = box.x0; xx <= box.x1; xx++) {
      const i0 = yy * w + xx
      if (!area[i0] || closed[i0] || label[i0]) continue
      const id = starts.length + 1
      starts.push(qEnd)
      label[i0] = id
      queue[qEnd++] = i0
      for (let q = qEnd - 1; q < qEnd; q++) {
        const i = queue[q]
        const px = i % w
        if (px > 0 && area[i - 1] && !closed[i - 1] && !label[i - 1]) { label[i - 1] = id; queue[qEnd++] = i - 1 }
        if (px < w - 1 && area[i + 1] && !closed[i + 1] && !label[i + 1]) { label[i + 1] = id; queue[qEnd++] = i + 1 }
        if (i >= w && area[i - w] && !closed[i - w] && !label[i - w]) { label[i - w] = id; queue[qEnd++] = i - w }
        if (i < n - w && area[i + w] && !closed[i + w] && !label[i + w]) { label[i + w] = id; queue[qEnd++] = i + w }
      }
    }
  }
  starts.push(qEnd)
  // The core of the click: its own label, or the nearest core when the click is in the sealed band along a line.
  let clickCore = label[sy * w + sx]
  if (!clickCore) {
    let best = Infinity
    const reach = 3 * r + 2
    for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
      const nx = sx + dx, ny = sy + dy
      if (nx < box.x0 || nx > box.x1 || ny < box.y0 || ny > box.y1 || !label[ny * w + nx]) continue
      if (dx * dx + dy * dy < best) { best = dx * dx + dy * dy; clickCore = label[ny * w + nx] }
    }
  }
  // A small piece behind a narrow neck (between the arms of a snowflake) is part of the area next to it,
  // not an area of its own: only big pieces, and the one that was clicked, stay cores.
  let cores = 0
  let kept = 0
  for (let k = 0; k < starts.length - 1; k++) {
    const s0 = starts[k], e0 = starts[k + 1]
    if (e0 - s0 >= MIN_CORE || k + 1 === clickCore) {
      cores++
      for (let q = s0; q < e0; q++) queue[kept++] = queue[q]
    } else {
      for (let q = s0; q < e0; q++) label[queue[q]] = 0
    }
  }
  qEnd = kept
  const out = scratch(n, 3)
  if (cores > 1) {
    // 3. grow all cores at once through the rest of the area: first come, first served
    for (let q = 0; q < qEnd; q++) {
      const i = queue[q]
      const l = label[i]
      const px = i % w
      if (px > 0 && area[i - 1] && !label[i - 1]) { label[i - 1] = l; queue[qEnd++] = i - 1 }
      if (px < w - 1 && area[i + 1] && !label[i + 1]) { label[i + 1] = l; queue[qEnd++] = i + 1 }
      if (i >= w && area[i - w] && !label[i - w]) { label[i - w] = l; queue[qEnd++] = i - w }
      if (i < n - w && area[i + w] && !label[i + w]) { label[i + w] = l; queue[qEnd++] = i + w }
    }
  }
  const mine = cores > 1 ? label[sy * w + sx] : 0
  // 4. the chosen pixels, grown by 1 up to the real lines (the band `tight` added)
  const fb: Box = { x0: Math.max(0, box.x0 - 1), y0: Math.max(0, box.y0 - 1), x1: Math.min(w - 1, box.x1 + 1), y1: Math.min(h - 1, box.y1 + 1) }
  const take = (i: number) => area[i] === 1 && (cores <= 1 || label[i] === mine)
  for (let yy = fb.y0; yy <= fb.y1; yy++) {
    for (let xx = fb.x0; xx <= fb.x1; xx++) {
      const i = yy * w + xx
      if (barrier[i]) continue
      if (take(i)) { out[i] = 1; continue }
      if (!tight[i]) continue // only the band along the lines can be added
      // 8 neighbours, so the corners are reached too
      let hit = false
      for (let dy = -1; dy <= 1 && !hit; dy++) for (let dx = -1; dx <= 1 && !hit; dx++) {
        const nx = xx + dx, ny = yy + dy
        if (nx >= 0 && ny >= 0 && nx < w && ny < h && take(ny * w + nx)) hit = true
      }
      if (hit) out[i] = 1
    }
  }
  // 5. thin tips: a wedge narrower than 3 px (the point of a fir branch) is closed by `tight`, so the
  // colour stops where it gets thin. Go on for a few pixels, but only through that thin band along
  // the lines and through tiny cut-off bits, never into a real area of its own.
  const tb: Box = { x0: Math.max(0, fb.x0 - TIP), y0: Math.max(0, fb.y0 - TIP), x1: Math.min(w - 1, fb.x1 + TIP), y1: Math.min(h - 1, fb.y1 + TIP) }
  const small = scratch(n, 4) // 1 = tiny cut-off bit, 2 = part of a real area (tested on demand)
  const isTiny = (j: number): boolean => {
    if (small[j]) return small[j] === 1
    // flood the open piece around j, stop as soon as it is clearly not tiny
    const piece = [j]
    small[j] = 3
    for (let k = 0; k < piece.length && piece.length <= TINY; k++) {
      const i = piece[k], px = i % w
      if (px > 0 && !tight[i - 1] && !small[i - 1]) { small[i - 1] = 3; piece.push(i - 1) }
      if (px < w - 1 && !tight[i + 1] && !small[i + 1]) { small[i + 1] = 3; piece.push(i + 1) }
      if (i >= w && !tight[i - w] && !small[i - w]) { small[i - w] = 3; piece.push(i - w) }
      if (i < n - w && !tight[i + w] && !small[i + w]) { small[i + w] = 3; piece.push(i + w) }
    }
    const v = piece.length <= TINY ? 1 : 2
    for (const i of piece) small[i] = v
    return v === 1
  }
  // Only the pixels at the edge of the filled area can reach new ones.
  let qa = 0, qb = 0
  for (let yy = fb.y0; yy <= fb.y1; yy++) {
    for (let xx = fb.x0; xx <= fb.x1; xx++) {
      const i = yy * w + xx
      if (!out[i]) continue
      if ((xx > 0 && !out[i - 1] && !barrier[i - 1]) || (xx < w - 1 && !out[i + 1] && !barrier[i + 1]) ||
          (yy > 0 && !out[i - w] && !barrier[i - w]) || (yy < h - 1 && !out[i + w] && !barrier[i + w])) queue[qb++] = i
    }
  }
  const reach = (j: number, i: number) => {
    if (out[j] || barrier[j]) return
    if (!tight[j] && !isTiny(j)) return
    out[j] = 1
    queue[qb++] = j
    void i
  }
  for (let depth = 0; depth < TIP && qa < qb; depth++) {
    const end = qb
    for (; qa < end; qa++) {
      const i = queue[qa], px = i % w
      if (px > 0) reach(i - 1, i)
      if (px < w - 1) reach(i + 1, i)
      if (i >= w) reach(i - w, i)
      if (i < n - w) reach(i + w, i)
    }
  }
  // 6. small pockets: a bit of open space of its own that the colour has just missed (the gap between two touching petals, between a leaf
  // and a vine) and that is not enclosed by lines all around lies right next to the filled area: it belongs to it. Real small areas
  // (an eye, a star) are bounded by lines on all sides, so they are never next to the filled pixels.
  const seen = scratch(n, 5)
  const touches = (i: number, xx: number, yy: number): boolean => {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = xx + dx, ny = yy + dy
      if (nx >= 0 && ny >= 0 && nx < w && ny < h && out[ny * w + nx]) return true
    }
    return false
  }
  for (let yy = tb.y0; yy <= tb.y1; yy++) {
    for (let xx = tb.x0; xx <= tb.x1; xx++) {
      const i = yy * w + xx
      if (out[i] || barrier[i] || seen[i] || !touches(i, xx, yy)) continue
      const piece = [i]
      seen[i] = 1
      for (let k = 0; k < piece.length && piece.length <= POCKET; k++) {
        const j = piece[k], px = j % w
        const add = (m: number) => { if (!out[m] && !barrier[m] && !seen[m]) { seen[m] = 1; piece.push(m) } }
        if (px > 0) add(j - 1)
        if (px < w - 1) add(j + 1)
        if (j >= w) add(j - w)
        if (j < n - w) add(j + w)
      }
      if (piece.length <= POCKET) for (const j of piece) out[j] = 1
    }
  }
  void r
  return { mask: out, box: tb }
}

/** How far the colour may run on into thin tips, in pixels (of 1000). */
export const TIP = 16
/** An open piece of at most this many pixels, cut off by the 1 px line growth, is a bit of a tip. */
const TINY = 40
/** An open pocket right next to the filled area of at most this many pixels is filled with it. */
const POCKET = 220
/** A piece of the area that the sealed lines cut off is its own area only if it has at least this many pixels (of 1000×1000). */
const MIN_CORE = 1500
