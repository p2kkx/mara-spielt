import { getLetter } from '../../content/letters'
import type { Motif, Point, Stroke } from './logic'

const L = 20, R = 80, T = 10, B = 90
const p = (x: number, y: number): Point => ({ x, y })
const line = (...xy: [number, number][]): Point[] => xy.map(([x, y]) => p(x, y))
/** Points on an ellipse; angles in degrees, 0 = right, 90 = down (screen coordinates). */
function arc(cx: number, cy: number, rx: number, ry: number, from: number, to: number): Point[] {
  const n = Math.max(2, Math.ceil(Math.abs(to - from) / 10))
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180
    return p(cx + rx * Math.cos(a), cy + ry * Math.sin(a))
  })
}
const open = (...pts: Point[][]): Stroke => ({ pts: pts.flat(), closed: false })
const closed = (pts: Point[]): Stroke => ({ pts, closed: true })
const oval = (cx: number, cy: number, rx: number, ry: number): Stroke => closed(arc(cx, cy, rx, ry, -90, 270).slice(0, -1))

/** Centre lines of the letters and digits (one stroke per pen movement) in the 0–100 drawing space. */
export const SKELETONS: Record<string, Stroke[]> = {
  A: [open(line([L, B], [50, T], [R, B])), open(line([32, 62], [68, 62]))],
  B: [open(line([L, B], [L, T])), open(line([L, T], [52, T]), arc(52, 30, 26, 20, -90, 90), line([L, 50])), open(line([L, 50], [56, 50]), arc(56, 70, 26, 20, -90, 90), line([L, B]))],
  C: [open(arc(55, 50, 35, 40, -45, -315))],
  D: [closed([...line([L, T], [45, T]), ...arc(45, 50, 38, 40, -90, 90).slice(1, -1), ...line([45, B], [L, B])])],
  E: [open(line([R, T], [L, T], [L, B], [R, B])), open(line([L, 50], [65, 50]))],
  F: [open(line([R, T], [L, T], [L, B])), open(line([L, 50], [65, 50]))],
  G: [open(arc(55, 50, 35, 40, -45, -360), line([55, 50]))],
  H: [open(line([L, T], [L, B])), open(line([R, T], [R, B])), open(line([L, 50], [R, 50]))],
  I: [open(line([32, T], [68, T])), open(line([50, T], [50, B])), open(line([32, B], [68, B]))],
  J: [open(line([R, T], [R, 65]), arc(50, 65, 30, 25, 0, 150))],
  K: [open(line([L, T], [L, B])), open(line([R, T], [L, 55])), open(line([35, 45], [R, B]))],
  L: [open(line([L, T], [L, B], [R, B]))],
  M: [open(line([L, B], [L, T], [50, 60], [R, T], [R, B]))],
  N: [open(line([L, B], [L, T], [R, B], [R, T]))],
  O: [oval(50, 50, 32, 40)],
  P: [open(line([L, B], [L, T], [55, T]), arc(55, 30, 25, 20, -90, 90).slice(1), line([L, 50]))],
  Q: [oval(50, 48, 32, 38), open(line([55, 65], [88, 94]))],
  R: [open(line([L, B], [L, T], [55, T]), arc(55, 30, 25, 20, -90, 90).slice(1), line([L, 50])), open(line([48, 50], [R, B]))],
  S: [open(arc(50, 30, 28, 20, -30, -270), arc(50, 70, 28, 20, -90, 150).slice(1))],
  T: [open(line([L, T], [R, T])), open(line([50, T], [50, B]))],
  U: [open(line([L, T], [L, 60]), arc(50, 60, 30, 30, 180, 0).slice(1), line([R, T]))],
  V: [open(line([L, T], [50, B], [R, T]))],
  W: [open(line([15, T], [32, B], [50, 35], [68, B], [85, T]))],
  X: [open(line([L, T], [R, B])), open(line([R, T], [L, B]))],
  Y: [open(line([L, T], [50, 50], [R, T])), open(line([50, 50], [50, B]))],
  Z: [open(line([L, T], [R, T], [L, B], [R, B]))],
  '0': [oval(50, 50, 30, 40)],
  '1': [open(line([35, 25], [52, T], [52, B])), open(line([35, B], [70, B]))],
  '2': [open(arc(50, 32, 30, 22, -190, 30), line([L, B], [R, B]))],
  '3': [open(arc(50, 30, 26, 20, -150, 90), arc(50, 70, 30, 20, -90, 150).slice(1))],
  '4': [open(line([65, T], [18, 62], [85, 62])), open(line([65, T], [65, B]))],
  '5': [open(line([R, T], [28, T], [26, 46]), arc(50, 68, 30, 24, -125, 150).slice(1))],
  '6': [open(line([72, 12], [40, 28], [24, 60])), oval(50, 68, 28, 22)],
  '7': [open(line([L, T], [R, T], [40, B]))],
  '8': [oval(50, 30, 24, 20), oval(50, 70, 28, 22)],
  '9': [oval(50, 32, 28, 22), open(line([78, 34], [72, 62], [40, B]))],
}

// Umlauts: the letter squeezed into the lower part, two single dots on top (far enough apart for the biggest dots).
const squeeze = (s: Stroke): Stroke => ({ ...s, pts: s.pts.map((q) => p(q.x, 26 + ((q.y - T) * 64) / (B - T))) })
const dot = (x: number): Stroke => open(line([x, 8], [x, 8]))
const umlaut = (base: Stroke[]): Stroke[] => [...base.map(squeeze), dot(36), dot(64)]
SKELETONS['Ä'] = umlaut(SKELETONS.A)
SKELETONS['Ö'] = umlaut(SKELETONS.O)
SKELETONS['Ü'] = umlaut(SKELETONS.U)

/** A clock face with both hands (a closed rim and two hands from the middle). */
export function clockStrokes(h: number, m: number): Stroke[] {
  const hand = (deg: number, len: number) => open(line([50, 50], [50 + len * Math.sin((deg * Math.PI) / 180), 50 - len * Math.cos((deg * Math.PI) / 180)]))
  return [closed(arc(50, 50, 42, 42, -90, 270).slice(0, -1)), hand(m * 6, 30), hand(((h % 12) + m / 60) * 30, 20)]
}

const KEYCAP = (d: string) => `003${d}-FE0F-20E3`

/** The extra motifs: letters (the picture is the first example word of the letter), digits and clock times. */
export function glyphMotifs(): Record<string, Motif> {
  const out: Record<string, Motif> = {}
  for (const [ch, strokes] of Object.entries(SKELETONS)) {
    const digit = /\d/.test(ch)
    out[digit ? `digit-${ch}` : `letter-${ch}`] = { strokes, emoji: digit ? KEYCAP(ch) : () => getLetter(ch).examples[0].image }
  }
  for (let h = 1; h <= 12; h++) {
    out[`clock-${h}-0`] = { strokes: clockStrokes(h, 0), emoji: (0x1f550 + h - 1).toString(16).toUpperCase() }
    out[`clock-${h}-30`] = { strokes: clockStrokes(h, 30), emoji: (0x1f55c + h - 1).toString(16).toUpperCase() }
  }
  return out
}
