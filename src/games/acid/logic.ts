
export const STEPS = 16
export const ROWS = 8
/** The note grid (a little shorter than the melody maker's: the knobs and the switches of the steps sit below it). */
export const GRID = { x: 200, y: 150, w: 1200, h: 340 }
export const CELL = { w: GRID.w / STEPS, h: GRID.h / ROWS }

/** One step of the pattern: `row` is the pitch (null = rest), `accent` makes it louder and snappier, `slide` glides on to the next note. */
export interface Step { row: number | null; accent: boolean; slide: boolean; len: number }
export const emptyPattern = (): Step[] => Array.from({ length: STEPS }, () => ({ row: null, accent: false, slide: false, len: 1 }))
/** Patterns saved before notes had a length. */
export const normalizePattern = (p: Step[]): Step[] => p.map((s) => ({ ...s, len: s.len ?? 1 }))

/** A minor pentatonic over two octaves, from A1: the notes of every acid line, nothing sounds wrong. */
export const ROW_MIDI = [33, 36, 38, 40, 43, 45, 48, 50]
export const ROW_NAMES = ['A', 'C', 'D', 'E', 'G', 'A', 'C', 'D']
export const ROW_COLORS = ['#8e24aa', '#e53935', '#fb8c00', '#fdd835', '#43a047', '#8e24aa', '#e53935', '#fb8c00']

export type Wave = 'saw' | 'square'

/** The four knobs, all 0 to 1. */
export interface Knobs { cutoff: number; resonance: number; envmod: number; decay: number }
export const DEFAULT_KNOBS: Knobs = { cutoff: 0.35, resonance: 0.55, envmod: 0.6, decay: 0.4 }
export const KNOB_IDS = ['cutoff', 'resonance', 'envmod', 'decay'] as const
export type KnobId = (typeof KNOB_IDS)[number]

const lerpExp = (a: number, b: number, v: number): number => a * (b / a) ** v
/** Base cutoff of the filter in Hz, 90 to 2400. */
export const cutoffHz = (v: number): number => lerpExp(90, 2400, v)
/** How far the envelope opens the filter above the base, in Hz. */
export const envModHz = (v: number): number => v * 5000
/** Filter resonance (Q): from mellow to the squelchy 303 scream. */
export const resonanceQ = (v: number): number => 1 + v * 17
/** Filter envelope decay in seconds, 0.08 to 0.9. */
export const decaySec = (v: number): number => lerpExp(0.08, 0.9, v)

/** The speeds of the tempo buttons. The bass and the beat share one clock, so they always fit. */
export const BPM = { slow: 90, normal: 125, fast: 150 }
export const bpmFor = (speed: number): number => (speed > 1 ? BPM.slow : speed < 1 ? BPM.fast : BPM.normal)
/** Seconds per step (a sixteenth). */
export const stepSeconds = (bpm: number): number => 60 / bpm / 4

export type Drum = 'kick' | 'snare' | 'clap' | 'hat' | 'open'
/** A beat: which drums hit on which of the 16 steps (strings of 16 characters, x = hit). */
export interface Beat { id: string; pattern: Record<Drum, string> }
export const BEATS: Beat[] = [
  { id: 'techno', pattern: { kick: 'x...x...x...x...', snare: '', clap: '....x.......x...', hat: '..x...x...x...x.', open: '..x...x...x...x.' } },
  { id: 'electro', pattern: { kick: 'x.....x...x..x..', snare: '....x.......x..x', clap: '', hat: 'x.x.x.x.x.x.x.x.', open: '......x.......x.' } },
  { id: 'break', pattern: { kick: 'x.........x.....', snare: '....x..x.x..x...', clap: '', hat: 'x.x.x.x.x.x.x.xx', open: '' } },
  { id: 'minimal', pattern: { kick: 'x...x...x...x...', snare: '', clap: '', hat: '.x.x.x.x.x.x.x.x', open: '' } },
]
export const hits = (beat: Beat, drum: Drum, step: number): boolean => beat.pattern[drum][step] === 'x'
// `open` shares its pattern with `hat` in the first beat on purpose (hat on the off-beat); an open hat replaces the closed one on that step.

export const countNotes = (p: Step[]): number => p.filter((s) => s.row !== null).length
export const signature = (p: Step[], k: Knobs, wave: Wave): string =>
  p.map((s) => `${s.row ?? '-'}${s.len > 1 ? 'x' + s.len : ''}${s.accent ? 'a' : ''}${s.slide ? 's' : ''}`).join(',') + `|${wave}|${KNOB_IDS.map((id) => k[id].toFixed(1)).join(',')}`

/** A new pattern with at least 4 notes earns a star after its first loop, at most once per `gapMs`. */
export function shouldReward(p: Step[], lastSig: string | null, sig: string, lastAt: number, now: number, gapMs: number): boolean {
  return countNotes(p) >= 4 && sig !== lastSig && now - lastAt >= gapMs
}

/** The pitch (Hz) of a row. */
export const rowHz = (row: number): number => 440 * 2 ** ((ROW_MIDI[row] - 69) / 12)

/**
 * Puts a note of `len` steps into column `col` (one voice: only one note sounds at a time). A note that reaches into the
 * column is cut short, notes that start inside the new one are replaced.
 */
export function placeNote(p: Step[], col: number, row: number, len = 1): Step[] {
  const next = p.map((s) => ({ ...s }))
  for (let i = 0; i < col; i++) if (next[i].row !== null && i + next[i].len > col) next[i].len = col - i
  const end = Math.min(col + Math.max(1, len), STEPS)
  for (let j = col; j < end; j++) next[j] = { row: null, accent: false, slide: false, len: 1 }
  next[col] = { row, accent: false, slide: false, len: end - col }
  return next
}

/** The column where the note starts that covers (col, row), or null. */
export function noteAt(p: Step[], col: number, row: number): number | null {
  for (let i = 0; i <= col; i++) if (p[i].row === row && i + p[i].len > col) return i
  return null
}

export function removeNote(p: Step[], start: number): Step[] {
  const next = p.map((s) => ({ ...s }))
  next[start] = { row: null, accent: false, slide: false, len: 1 }
  return next
}

export const askSpeech = (): string[] => ['acid.ask.1']
