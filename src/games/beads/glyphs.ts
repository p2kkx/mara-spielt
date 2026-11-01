import type { Template } from './logic'

/** Classic 5×7 pixel font, one string of 7 rows per glyph ('#' = bead). */
const FONT: Record<string, string> = {
  A: '.###.#...##...#######...##...##...#',
  B: '####.#...##...#####.#...##...#####.',
  C: '.###.#...##....#....#....#...#.###.',
  D: '####.#...##...##...##...##...#####.',
  E: '######....#....####.#....#....#####',
  F: '######....#....####.#....#....#....',
  G: '.###.#...##....#.####...##...#.###.',
  H: '#...##...##...#######...##...##...#',
  I: '.###...#....#....#....#....#...###.',
  J: '..###...#....#....#....#.#..#..##..',
  K: '#...##..#.#.#..##...#.#..#..#.#...#',
  L: '#....#....#....#....#....#....#####',
  M: '#...###.###.#.##.#.##...##...##...#',
  N: '#...###..##.#.##..###...##...##...#',
  O: '.###.#...##...##...##...##...#.###.',
  P: '####.#...##...#####.#....#....#....',
  Q: '.###.#...##...##...##.#.##..#..##.#',
  R: '####.#...##...#####.#.#..#..#.#...#',
  S: '.#####....#.....###.....#....#####.',
  T: '#####..#....#....#....#....#....#..',
  U: '#...##...##...##...##...##...#.###.',
  V: '#...##...##...##...##...#.#.#...#..',
  W: '#...##...##...##.#.##.#.###.###...#',
  X: '#...##...#.#.#...#...#.#.#...##...#',
  Y: '#...##...#.#.#...#....#....#....#..',
  Z: '#####....#...#...#...#...#....#####',
  // umlauts: two dots on top, the letter one row lower and shorter
  Ä: '.#.#.' + '.....' + '.###.' + '#...#' + '#####' + '#...#' + '#...#',
  Ö: '.#.#.' + '.....' + '.###.' + '#...#' + '#...#' + '#...#' + '.###.',
  Ü: '.#.#.' + '.....' + '#...#' + '#...#' + '#...#' + '#...#' + '.###.',
  '0': '.###.#...##..###.#.###..##...#.###.',
  '1': '..#...##....#....#....#....#...###.',
  '2': '.###.#...#....#...#...#...#...#####',
  '3': '.###.#...#....#..##.....##...#.###.',
  '4': '...#...##..#.#.#..#.#####...#....#.',
  '5': '######....####.....#....##...#.###.',
  '6': '.###.#....#....####.#...##...#.###.',
  '7': '#####....#...#...#...#....#....#...',
  '8': '.###.#...##...#.###.#...##...#.###.',
  '9': '.###.#...##...#.####....#....#.###.',
}

/** Small 3×5 digits for digital times. */
const SMALL: Record<string, string> = {
  '0': '###' + '#.#' + '#.#' + '#.#' + '###',
  '1': '.#.' + '##.' + '.#.' + '.#.' + '###',
  '2': '###' + '..#' + '###' + '#..' + '###',
  '3': '###' + '..#' + '###' + '..#' + '###',
  '4': '#.#' + '#.#' + '###' + '..#' + '..#',
  '5': '###' + '#..' + '###' + '..#' + '###',
  '6': '###' + '#..' + '###' + '#.#' + '###',
  '7': '###' + '..#' + '..#' + '..#' + '..#',
  '8': '###' + '#.#' + '###' + '#.#' + '###',
  '9': '###' + '#.#' + '###' + '..#' + '###',
  ':': '.' + '#' + '.' + '#' + '.',
}

const COLOURS = ['P', 'B', 'R', 'O', 'Y', 'G', 'V']
export const GLYPHS = Object.keys(FONT)

const blank = (size: number): string[][] => Array.from({ length: size }, () => Array<string>(size).fill('.'))
const toRows = (g: string[][]): string[] => g.map((r) => r.join(''))

/** A letter or digit, as big as fits on the board (whole multiples of the 5×7 font), centred. */
export function glyphTemplate(char: string, size: number): Template {
  const bits = FONT[char]
  const scale = Math.max(1, Math.floor(Math.min(size / 7, size / 5)))
  const w = 5 * scale
  const h = 7 * scale
  const ox = Math.floor((size - w) / 2)
  const oy = Math.floor((size - h) / 2)
  const colour = COLOURS[char.charCodeAt(0) % COLOURS.length]
  const g = blank(size)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) if (bits[Math.floor(y / scale) * 5 + Math.floor(x / scale)] === '#') g[oy + y][ox + x] = colour
  return { name: `glyph-${char}`, kind: 'glyph', rows: toRows(g) }
}

/** An analog clock: blue rim, dark marks at 12/3/6/9, short red hour hand, long violet minute hand. */
export function clockTemplate(size: number, h: number, m: number): Template {
  const c = (size - 1) / 2
  const r = size / 2 - 0.6
  const g = blank(size)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) if (Math.abs(Math.hypot(x - c, y - c) - r) < 0.65) g[y][x] = 'B'
  for (const a of [0, 90, 180, 270]) {
    const cell = (len: number) => [Math.round(c + len * Math.sin((a * Math.PI) / 180)), Math.round(c - len * Math.cos((a * Math.PI) / 180))]
    const [x, y] = cell(r)
    g[y][x] = 'K'
  }
  const hand = (deg: number, len: number, colour: string) => {
    for (let t = 0; t <= len; t += 0.25) {
      const x = Math.round(c + t * Math.sin((deg * Math.PI) / 180))
      const y = Math.round(c - t * Math.cos((deg * Math.PI) / 180))
      g[y][x] = colour
    }
  }
  hand(m * 6, r * 0.78, 'V')
  hand(((h % 12) + m / 60) * 30, r * 0.5, 'R')
  g[Math.round(c)][Math.round(c)] = 'K'
  return { name: `clock-${h}-${m}`, kind: 'time', rows: toRows(g) }
}

/** A digital time such as 3:30 in the small font (needs a board of at least 17 pegs). */
export function digitalTemplate(text: string, size: number): Template {
  const g = blank(size)
  const width = [...text].reduce((n, ch) => n + (ch === ':' ? 1 : 3) + 1, -1)
  let x0 = Math.floor((size - width) / 2)
  const y0 = Math.floor((size - 5) / 2)
  for (const ch of text) {
    const bits = SMALL[ch]
    const w = ch === ':' ? 1 : 3
    for (let y = 0; y < 5; y++) for (let x = 0; x < w; x++) if (bits[y * w + x] === '#') g[y0 + y][x0 + x] = ch === ':' ? 'R' : 'B'
    x0 += w + 1
  }
  return { name: `digital-${text}`, kind: 'time', rows: toRows(g) }
}

export const glyphTemplates = (size: number): Template[] => GLYPHS.map((ch) => glyphTemplate(ch, size))

/** All 12 full hours; with `halves` also the half hours. */
export function clockTemplates(size: number, halves: boolean): Template[] {
  const out: Template[] = []
  for (let h = 1; h <= 12; h++) {
    out.push(clockTemplate(size, h, 0))
    if (halves) out.push(clockTemplate(size, h, 30))
  }
  return out
}

export const DIGITAL_TIMES = ['3:00', '7:30', '9:15', '12:00', '4:45', '10:30', '1:00', '6:15']
