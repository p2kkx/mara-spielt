/** The paint colours of a level: the easy and the medium levels have 12, the two difficult ones many more (finely drawn pages have many small areas). The harder levels get smaller swatches so that the picture stays big. */
const BASE = ['#ff5fa2', '#5ec8f2', '#ff4d4d', '#ff9f43', '#ffd84a', '#5fd068', '#2fa84f', '#a66bff', '#a86a3d', '#333333', '#ffffff', '#ffcba4']
/** 12 hues, each in a light, a normal and a dark tone: 36 colours. */
const HUES = [0, 20, 40, 55, 85, 130, 165, 190, 215, 255, 285, 325]
const hsl = (h: number, s: number, l: number): string => {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100)
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    const c = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(255 * c).toString(16).padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`
}
const LIGHT = HUES.map((h) => hsl(h, 85, 82))
/** the loud ones: fully saturated */
const NORMAL = HUES.map((h) => hsl(h, 100, 50))
const DARK = HUES.map((h) => hsl(h, 80, 32))
/** 12 (easy, medium), 36 (hard) and 48 (very hard) colours. */
export const PALETTES: string[][] = [BASE, BASE, [...BASE, ...NORMAL, ...LIGHT], [...BASE, ...NORMAL, ...LIGHT, ...DARK]]

/** The colours for a level (1-based). */
export const paletteFor = (level: number): string[] => PALETTES[Math.min(level, PALETTES.length) - 1]
