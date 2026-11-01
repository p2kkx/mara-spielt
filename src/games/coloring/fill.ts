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
