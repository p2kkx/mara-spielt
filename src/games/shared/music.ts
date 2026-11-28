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

/** `hold`: the note is cut off after `dur` (bell and xylophone otherwise ring out by themselves), so that its length can be heard. */
export interface NoteOptions { instrument?: Instrument; at?: number; dur?: number; hold?: boolean }

/**
 * A shared output for all notes: a soft limiter (many notes at once never clip) and a little room
 * echo (a generated reverb), so the notes do not sound dry and electronic.
 */
let bus: { ctx: BaseAudioContext; input: AudioNode } | null = null
function output(c: BaseAudioContext): AudioNode {
  if (bus?.ctx === c) return bus.input
  const input = c.createGain()
  const limiter = c.createDynamicsCompressor()
  limiter.threshold.value = -14
  limiter.ratio.value = 6
  input.connect(limiter)
  limiter.connect(c.destination)
  // Room: decaying noise as impulse response, mixed in quietly.
  const len = Math.floor(c.sampleRate * 1.3)
  const ir = c.createBuffer(2, len, c.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3
  }
  const room = c.createConvolver()
  room.buffer = ir
  const wet = c.createGain()
  wet.gain.value = 0.22
  input.connect(room)
  room.connect(wet)
  wet.connect(limiter)
  bus = { ctx: c, input }
  return input
}

/** Plays one note on the shared Web Audio context. Silent without Web Audio or when muted. */
export function playNote(midi: number, { instrument = 'bell', at, dur = 0.5, hold = false }: NoteOptions = {}): void {
  if (musicState.muted) return
  try {
    const c = getContext()
    if (c.state === 'suspended') void c.resume()
    const t0 = at ?? c.currentTime
    const f = midiFreq(midi)
    let out = output(c)
    if (hold) {
      const gate = c.createGain()
      gate.gain.setValueAtTime(1, t0)
      gate.gain.setValueAtTime(1, t0 + dur)
      gate.gain.linearRampToValueAtTime(0.0001, t0 + dur + 0.06)
      gate.connect(out)
      out = gate
    }
    /** One sine partial with its own loudness and decay: real instruments lose their high partials first. */
    const partial = (freq: number, peak: number, decay: number, attack = 0.004, dest: AudioNode = out) => {
      const g = c.createGain()
      g.gain.setValueAtTime(0.0001, t0)
      g.gain.exponentialRampToValueAtTime(peak, t0 + attack)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay)
      g.connect(dest)
      const o = c.createOscillator()
      o.type = 'sine'
      o.frequency.value = freq
      o.connect(g)
      o.start(t0)
      o.stop(t0 + attack + decay + 0.05)
      return o
    }
    if (instrument === 'bell') {
      // Music box / glockenspiel: clear fundamental, octave and a soft bright tine that fades fast.
      partial(f, 0.24, 1.6)
      partial(f * 2, 0.07, 0.8)
      partial(f * 3, 0.03, 0.35)
      partial(f * 5.4, 0.012, 0.12)
    } else if (instrument === 'flute') {
      // Soft recorder: sine with a little second partial, gentle swell, vibrato that comes in late, airy noise at the start.
      const g = c.createGain()
      const end = t0 + Math.max(0.12, dur)
      g.gain.setValueAtTime(0.0001, t0)
      g.gain.linearRampToValueAtTime(0.2, t0 + 0.07)
      g.gain.setValueAtTime(0.2, Math.max(t0 + 0.08, end - 0.08))
      g.gain.linearRampToValueAtTime(0.0001, end + 0.06)
      g.connect(out)
      const vib = c.createOscillator()
      const depth = c.createGain()
      vib.frequency.value = 5.2
      depth.gain.setValueAtTime(0, t0)
      depth.gain.linearRampToValueAtTime(f * 0.006, t0 + 0.35)
      vib.connect(depth)
      for (const [mult, level] of [[1, 1], [2, 0.12], [3, 0.04]] as const) {
        const o = c.createOscillator()
        o.type = 'sine'
        o.frequency.value = f * mult
        depth.connect(o.frequency)
        const lg = c.createGain()
        lg.gain.value = level
        o.connect(lg)
        lg.connect(g)
        o.start(t0)
        o.stop(end + 0.1)
      }
      vib.start(t0)
      vib.stop(end + 0.1)
      const noise = c.createBuffer(1, Math.floor(c.sampleRate * 0.08), c.sampleRate)
      const nd = noise.getChannelData(0)
      for (let i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * (1 - i / nd.length)
      const n = c.createBufferSource()
      n.buffer = noise
      const bp = c.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = f * 2
      const ng = c.createGain()
      ng.gain.value = 0.05
      n.connect(bp)
      bp.connect(ng)
      ng.connect(out)
      n.start(t0)
    } else {
      // Wooden xylophone / marimba: warm fundamental, the 4th partial (typical for tuned bars) dies away quickly.
      partial(f, 0.3, 0.45, 0.003)
      partial(f * 4, 0.06, 0.07, 0.002)
      partial(f * 10, 0.015, 0.025, 0.001)
    }
  } catch (e) {
    console.warn('[music] note not played', e) // no Web Audio: the game still works without sound
  }
}

/** The text colour that reads best on a note colour (or any other colour): dark on the light ones (yellow, orange, cyan, green), white on the dark ones. */
export function textOn(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return (l + 0.05) / 0.05 > 1.05 / (l + 0.05) ? '#1f1530' : '#ffffff'
}
