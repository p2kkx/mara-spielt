import type { JingleName } from './audio'
import { getContext } from './context'

type Note = { f: number; t: number; d: number; gain?: number }

const C5 = 523.25, E5 = 659.25, G5 = 783.99, C6 = 1046.5, E6 = 1318.5, G6 = 1568, C7 = 2093

const MELODIES: Record<Exclude<JingleName, 'pop'>, Note[]> = {
  success: [C5, E5, G5, C6].map((f, i) => ({ f, t: i * 0.12, d: 0.14 })),
  levelUp: [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5].map((f, i) => ({ f, t: i * 0.09, d: 0.12 })),
  // a short, bright sparkle (three quick rising bell tones) for "that was right", quieter and shorter than the success jingle
  match: [E6, G6, C7].map((f, i) => ({ f, t: i * 0.08, d: 0.1 + i * 0.05, gain: 0.13 })),
  gentle: [{ f: 440, t: 0, d: 0.18, gain: 0.08 }, { f: 349.23, t: 0.2, d: 0.25, gain: 0.08 }],
}

/** Web Audio synth for short jingles, on the shared context. */
export function createSynth(): { play: (n: JingleName) => void; unlock: () => Promise<void> } {
  const get = getContext

  function tone(c: AudioContext, n: Note, start: number): void {
    const osc = c.createOscillator()
    const g = c.createGain()
    osc.type = 'sine'
    osc.frequency.value = n.f
    const peak = n.gain ?? 0.2
    const at = start + n.t
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(peak, at + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, at + n.d + 0.1)
    osc.connect(g).connect(c.destination)
    osc.start(at)
    osc.stop(at + n.d + 0.12)
  }

  return {
    unlock: async () => {
      try {
        const c = get()
        if (c.state === 'suspended') await c.resume()
      } catch {
        /* no Web Audio: the site works without sound */
      }
    },
    play(name) {
      try {
        const c = get()
        if (name === 'pop') {
          const len = Math.floor(c.sampleRate * 0.04)
          const buf = c.createBuffer(1, len, c.sampleRate)
          const data = buf.getChannelData(0)
          for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len)
          const src = c.createBufferSource()
          const g = c.createGain()
          g.gain.value = 0.25
          src.buffer = buf
          src.connect(g).connect(c.destination)
          src.start()
          return
        }
        for (const n of MELODIES[name]) tone(c, n, c.currentTime)
      } catch {
        /* audio unavailable: stay silent */
      }
    },
  }
}
