import { getContext } from '../../core/audio/context'

export type Instrument = 'bell' | 'flute' | 'xylophone'
export const INSTRUMENTS: Instrument[] = ['bell', 'flute', 'xylophone']

/** German note names: the seventh note is H, not B. */
export const NOTE_NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'H'] as const
/** One fixed colour per pitch class, shared by the melody maker and note reading. */
export const NOTE_COLORS: Record<string, string> = {
  C: '#e53935', D: '#fb8c00', E: '#fdd835', F: '#43a047', G: '#1ec8c8', A: '#1e88e5', H: '#8e24aa',
}
const SEMITONES = [0, 2, 4, 5, 7, 9, 11]

/** Scale degree 0 is C4, 7 is C5, 11 is G5 (C major, white keys only). */
export const scaleMidi = (degree: number): number => 60 + 12 * Math.floor(degree / 7) + SEMITONES[degree % 7]
export const noteName = (degree: number): string => NOTE_NAMES[degree % 7]
export const midiFreq = (midi: number): number => 440 * 2 ** ((midi - 69) / 12)
/** The degree of a typed key (C D E F G A H, any case), or null. Plays within the octave of C4. */
export const degreeOfKey = (key: string): number | null => {
  const i = NOTE_NAMES.indexOf(key.toUpperCase() as (typeof NOTE_NAMES)[number])
  return key.length === 1 && i >= 0 ? i : null
}

/** Set by the app when the parent area mutes the sound. */
export const musicState = { muted: false }

export interface NoteOptions { instrument?: Instrument; at?: number; dur?: number }

/** Plays one note on the shared Web Audio context. Silent without Web Audio or when muted. */
export function playNote(midi: number, { instrument = 'bell', at, dur = 0.5 }: NoteOptions = {}): void {
  if (musicState.muted) return
  try {
    const c = getContext()
    if (c.state === 'suspended') void c.resume()
    const t0 = at ?? c.currentTime
    const f = midiFreq(midi)
    const g = c.createGain()
    g.connect(c.destination)
    const osc = (type: OscillatorType, freq: number, out: AudioNode) => {
      const o = c.createOscillator()
      o.type = type
      o.frequency.value = freq
      o.connect(out)
      return o
    }
    let stop = t0 + dur
    if (instrument === 'bell') {
      g.gain.setValueAtTime(0.0001, t0)
      g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.005)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.2)
      const a = osc('sine', f, g), b = osc('sine', f * 2.76, g)
      stop = t0 + 1.25
      a.start(t0); b.start(t0); a.stop(stop); b.stop(stop)
    } else if (instrument === 'flute') {
      g.gain.setValueAtTime(0.0001, t0)
      g.gain.linearRampToValueAtTime(0.28, t0 + 0.06)
      g.gain.setValueAtTime(0.28, t0 + Math.max(0.07, dur - 0.1))
      g.gain.linearRampToValueAtTime(0.0001, t0 + dur + 0.08)
      const o = osc('triangle', f, g)
      stop = t0 + dur + 0.1
      o.start(t0); o.stop(stop)
    } else {
      const lp = c.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 1800
      lp.connect(g)
      g.gain.setValueAtTime(0.0001, t0)
      g.gain.exponentialRampToValueAtTime(0.3, t0 + 0.004)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28)
      const o = osc('square', f, lp)
      stop = t0 + 0.3
      o.start(t0); o.stop(stop)
    }
  } catch {
    /* no Web Audio: the game still works without sound */
  }
}
