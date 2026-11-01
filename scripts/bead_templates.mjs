// Turns OpenMoji SVGs into bead-board templates (rows of colour codes) by pixelating and
// snapping each cell to the nearest bead colour. Dev tool, not part of the app.
// Usage: node scripts/bead_templates.mjs <svg-dir> <out.json> <preview.png> <size>[,<size>...]
import { chromium } from 'playwright'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

const [dir, out, preview, sizesArg] = process.argv.slice(2)
const sizes = sizesArg.split(',').map(Number)
const COLORS = {
  P: '#ff5fa2', B: '#5ec8f2', R: '#ff4d4d', O: '#ff9f43', Y: '#ffd84a', G: '#5fd068',
  D: '#2fa84f', V: '#a66bff', N: '#a86a3d', K: '#333333', W: '#ffffff', S: '#ffcba4',
}
const files = readdirSync(dir).filter((f) => f.endsWith('.svg')).sort()
const svgs = Object.fromEntries(files.map((f) => [f.replace('.svg', ''), readFileSync(`${dir}/${f}`, 'utf8')]))

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } })
const result = await page.evaluate(async ({ svgs, sizes, COLORS }) => {
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const pal = Object.entries(COLORS).map(([k, h]) => [k, hex(h)])
  const nearest = (r, g, b) => {
    let best = 'W', bd = Infinity
    for (const [k, [pr, pg, pb]] of pal) {
      const d = 2 * (r - pr) ** 2 + 4 * (g - pg) ** 2 + 3 * (b - pb) ** 2
      if (d < bd) { bd = d; best = k }
    }
    return best
  }
  const res = {}
  for (const [code, svg] of Object.entries(svgs)) {
    const im = new Image()
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    await im.decode()
    for (const n of sizes) {
      const k = 8, px = n * k
      const c = document.createElement('canvas')
      c.width = c.height = px
      const ctx = c.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(im, 0, 0, px, px)
      const d = ctx.getImageData(0, 0, px, px).data
      const rows = []
      for (let y = 0; y < n; y++) {
        let row = ''
        for (let x = 0; x < n; x++) {
          let a = 0, r = 0, g = 0, b = 0
          for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) {
            const o = ((y * k + j) * px + x * k + i) * 4
            const al = d[o + 3] / 255
            a += al; r += d[o] * al; g += d[o + 1] * al; b += d[o + 2] * al
          }
          row += a / (k * k) < 0.5 ? '.' : nearest(r / a, g / a, b / a)
        }
        rows.push(row)
      }
      ;(res[code] ??= {})[n] = rows
    }
  }
  return res
}, { svgs, sizes, COLORS })
writeFileSync(out, JSON.stringify(result, null, 1))

const html = Object.entries(result).map(([code, bySize]) =>
  Object.entries(bySize).map(([n, rows]) =>
    `<div style="display:inline-block;margin:6px;font:12px sans-serif">${code}/${n}<br><div style="display:grid;grid-template-columns:repeat(${n},${Math.floor(130 / n)}px)">${rows.join('').split('').map((c) =>
      `<span style="width:${Math.floor(130 / n)}px;height:${Math.floor(130 / n)}px;background:${c === '.' ? '#eee' : COLORS[c]}"></span>`).join('')}</div></div>`).join('')).join('')
await page.setContent(`<body style="background:#fff">${html}`)
await page.screenshot({ path: preview, fullPage: true })
await browser.close()
