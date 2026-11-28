import { getContext } from '../../core/audio/context'
import { musicState } from '../shared/music'
import { cutoffHz, decaySec, envModHz, resonanceQ, rowHz, type Drum, type Knobs, type Wave } from './logic'

/**
 * A small acid bass voice in the spirit of the TB-303: one oscillator (saw or square) through a resonant low-pass
 * whose cutoff is opened by a decaying envelope, an accent that hits harder and snappier, and a slide that glides on to
 * the next note without a new attack. Plus a few drum sounds for the beats. Everything is scheduled on the audio clock.
 */
export interface Voice303 {
  note(at: number, row: number, o: { accent: boolean; slide: boolean; next: boolean; len: number; stepSec: number; knobs: Knobs; wave: Wave }): void
  /** The volume of the drums, 0 to 1. */
  beatVolume(v: number): void
  drum(at: number, d: Drum): void
  stop(): void
}

export function createVoice(): Voice303 {
  const c = getContext()
  if (c.state === 'suspended') void c.resume()
  const master = c.createGain()
  master.gain.value = musicState.muted ? 0 : 0.8
  const comp = c.createDynamicsCompressor()
  comp.threshold.value = -12
  comp.ratio.value = 5
  master.connect(comp)
  comp.connect(c.destination)

  // The drums have their own gain and limiter, so that they can be turned up far beyond the bass without squashing it.
  const drums = c.createGain()
  drums.gain.value = 2
  const drumLimit = c.createDynamicsCompressor()
  drumLimit.threshold.value = -4
  drumLimit.ratio.value = 12
  drums.connect(drumLimit)
  drumLimit.connect(c.destination)

  // Voice: osc -> filter1 -> filter2 (24 dB per octave like the original) -> soft clip -> amp
  const osc = c.createOscillator()
  osc.type = 'sawtooth'
  const f1 = c.createBiquadFilter()
  const f2 = c.createBiquadFilter()
  f1.type = f2.type = 'lowpass'
  const shaper = c.createWaveShaper()
  const curve = new Float32Array(1024)
  for (let i = 0; i < curve.length; i++) { const x = (i / (curve.length - 1)) * 2 - 1; curve[i] = Math.tanh(x * 2.2) }
  shaper.curve = curve
  const amp = c.createGain()
  amp.gain.value = 0
  osc.connect(f1)
  f1.connect(f2)
  f2.connect(shaper)
  shaper.connect(amp)
  amp.connect(master)
  osc.start()
  let gateOpen = false // a slide keeps the gate open into the next note

  const noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate)
  const nd = noiseBuf.getChannelData(0)
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1

  return {
    beatVolume(v) { drums.gain.value = v * v * 8 },
    note(at, row, { accent, slide, next, len, stepSec, knobs, wave }) {
      if (musicState.muted) return
      const f = rowHz(row)
      osc.type = wave === 'saw' ? 'sawtooth' : 'square'
      const base = cutoffHz(knobs.cutoff)
      const top = Math.min(base + envModHz(knobs.envmod) * (accent ? 1.5 : 1), 9000)
      const q = Math.min(resonanceQ(knobs.resonance) + (accent ? 3 : 0), 24)
      const dec = decaySec(knobs.decay) * (accent ? 0.6 : 1)
      const peak = accent ? 0.9 : 0.55
      // pitch: glide when the previous note slid into this one, otherwise jump
      if (gateOpen) { osc.frequency.cancelScheduledValues(at); osc.frequency.setValueAtTime(osc.frequency.value, at); osc.frequency.exponentialRampToValueAtTime(f, at + 0.06) }
      else osc.frequency.setValueAtTime(f, at)
      f1.Q.setValueAtTime(q, at)
      f2.Q.setValueAtTime(q * 0.4, at)
      if (!gateOpen) {
        // a fresh note: the envelope opens the filter and closes it again by itself
        for (const f of [f1, f2]) {
          f.frequency.cancelScheduledValues(at)
          f.frequency.setValueAtTime(top, at)
          f.frequency.exponentialRampToValueAtTime(Math.max(base, 40), at + dec)
        }
        amp.gain.cancelScheduledValues(at)
        amp.gain.setValueAtTime(0.0001, at)
        amp.gain.linearRampToValueAtTime(peak, at + 0.004)
      } else {
        amp.gain.setValueAtTime(peak, at)
      }
      if (slide && next) {
        gateOpen = true // stays open until the next note arrives (a little past the step end)
      } else {
        gateOpen = false
        const end = at + stepSec * (len - 0.2)
        amp.gain.setValueAtTime(peak, end)
        amp.gain.exponentialRampToValueAtTime(0.0001, end + 0.05)
      }
    },
    drum(at, d) {
      if (musicState.muted) return
      const g = c.createGain()
      g.connect(drums)
      if (d === 'kick') {
        const o = c.createOscillator()
        o.frequency.setValueAtTime(160, at)
        o.frequency.exponentialRampToValueAtTime(42, at + 0.12)
        g.gain.setValueAtTime(0.0001, at)
        g.gain.exponentialRampToValueAtTime(1, at + 0.004)
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.3)
        o.connect(g)
        o.start(at)
        o.stop(at + 0.35)
        return
      }
      const n = c.createBufferSource()
      n.buffer = noiseBuf
      const filt = c.createBiquadFilter()
      let dur = 0.1
      let vol = 0.4
      if (d === 'hat' || d === 'open') {
        filt.type = 'highpass'
        filt.frequency.value = 7000
        dur = d === 'hat' ? 0.05 : 0.22
        vol = d === 'hat' ? 0.22 : 0.2
      } else {
        filt.type = 'bandpass'
        filt.frequency.value = d === 'snare' ? 1800 : 1100
        filt.Q.value = 0.8
        dur = d === 'snare' ? 0.16 : 0.2
        vol = 0.5
      }
      g.gain.setValueAtTime(vol, at)
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
      n.connect(filt)
      filt.connect(g)
      n.start(at)
      n.stop(at + dur + 0.05)
    },
    stop() {
      const now = c.currentTime
      amp.gain.cancelScheduledValues(now)
      amp.gain.setValueAtTime(0.0001, now)
      gateOpen = false
      try { osc.stop(now + 0.05) } catch { /* already stopped */ }
      master.disconnect()
      drums.disconnect()
    },
  }
}
