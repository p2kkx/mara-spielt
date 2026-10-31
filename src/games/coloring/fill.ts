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
