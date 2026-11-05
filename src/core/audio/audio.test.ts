import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRng } from '../random'
import { createAudio, type AudioDeps, type ClipHandle } from './audio'

/** Fake clip player that counts how many clips sound at the same time. */
function fakeClips(mode: 'auto' | 'manual' = 'auto', missing: (url: string) => boolean = () => false) {
  const started: string[] = []
  const pending: Array<{ end: () => void; over: () => boolean }> = []
  let active = 0
  let max = 0
  const play = (url: string): ClipHandle => {
    started.push(url)
    if (missing(url)) return { finished: Promise.resolve('missing'), stop() {} }
    active++
    max = Math.max(max, active)
    let over = false
    let settle!: (r: 'ok') => void
    const finished = new Promise<'ok'>((r) => (settle = r))
    const end = () => { if (!over) { over = true; active--; settle('ok') } }
    if (mode === 'auto') setTimeout(end, 0)
    else pending.push({ end, over: () => over })
    return { finished, stop: end }
  }
  return {
    play,
    started,
    /** Finish the oldest clip that is still sounding. */
    finishOne: () => pending.find((c) => !c.over())?.end(),
    get active() { return active },
    get max() { return max },
  }
}

function make(clips = fakeClips(), over: Partial<AudioDeps> = {}) {
  const deps: AudioDeps = { baseUrl: '/b/', locale: 'de', play: clips.play, synth: () => {}, ...over }
  return { clips, audio: createAudio(deps) }
}

const tick = () => new Promise((r) => setTimeout(r, 5))
afterEach(() => createAudio({ baseUrl: '', locale: 'de', play: () => ({ finished: Promise.resolve('ok'), stop() {} }), synth: () => {} }).stop())

describe('speech sequencing', () => {
  it('plays clips in order', async () => {
    const { clips, audio } = make()
    await audio.speak(['a', 'b'])
    expect(clips.started).toEqual(['/b/audio/de/a.ogg', '/b/audio/de/b.ogg'])
  })

  it('a new speak stops the running clip and drops the rest of the old sequence', async () => {
    const { clips, audio } = make(fakeClips('manual'))
    const first = audio.speak(['a', 'b'])
    await tick()
    const second = audio.speak(['c'])
    await tick()
    clips.finishOne()
    await Promise.all([first, second])
    expect(clips.started.some((u) => u.endsWith('/b.ogg'))).toBe(false)
    expect(clips.started.some((u) => u.endsWith('/c.ogg'))).toBe(true)
    expect(clips.max).toBe(1)
  })

  it('stop() silences the running clip immediately', async () => {
    const { clips, audio } = make(fakeClips('manual'))
    const p = audio.speak(['a', 'b'])
    await tick()
    audio.stop()
    await p
    expect(clips.active).toBe(0)
    expect(clips.started).toHaveLength(1)
  })

  it('skips a missing or blocked clip silently and plays the next one', async () => {
    const { clips, audio } = make(fakeClips('auto', (u) => u.endsWith('/a.ogg')))
    await expect(audio.speak(['a', 'b'])).resolves.toBeUndefined()
    expect(clips.started).toEqual(['/b/audio/de/a.ogg', '/b/audio/de/b.ogg'])
  })

  it('never uses the browser speech synthesis', async () => {
    const speak = vi.fn()
    ;(globalThis as any).speechSynthesis = { speak, getVoices: () => [{ lang: 'de-DE' }] }
    const { audio } = make(fakeClips('auto', () => true))
    await audio.speak(['a'])
    expect(speak).not.toHaveBeenCalled()
    delete (globalThis as any).speechSynthesis
  })

  it('does nothing when muted, and muting silences a running clip', async () => {
    const { clips, audio } = make(fakeClips('manual'))
    const p = audio.speak(['a'])
    await tick()
    audio.setMuted(true)
    await p
    expect(clips.active).toBe(0)
    await audio.speak(['b'])
    expect(clips.started).toHaveLength(1)
  })

  it('preloads all clips of a sequence before playing', async () => {
    const preload = vi.fn()
    const { audio } = make(fakeClips(), { preload })
    await audio.speak(['a', 'b'])
    expect(preload).toHaveBeenCalledWith(['/b/audio/de/a.ogg', '/b/audio/de/b.ogg'])
  })

  it('plays jingles through synth', () => {
    const synth = vi.fn()
    make(fakeClips(), { synth }).audio.jingle('pop')
    expect(synth).toHaveBeenCalledWith('pop')
  })
})

describe('one voice at a time, by construction', () => {
  it('two audio instances share a single voice', async () => {
    const clips = fakeClips('manual')
    const a = make(clips).audio
    const b = make(clips).audio
    const pa = a.speak(['a1', 'a2'])
    await tick()
    const pb = b.speak(['b1'])
    await tick()
    expect(clips.active).toBe(1)
    clips.finishOne()
    await Promise.all([pa, pb])
    expect(clips.max).toBe(1)
    expect(clips.started.some((u) => u.endsWith('/a2.ogg'))).toBe(false)
  })

  it('random speak/stop/finish interleavings across two instances never overlap', async () => {
    const rng = createRng(12345)
    const clips = fakeClips('manual')
    const players = [make(clips).audio, make(clips).audio]
    const running: Promise<void>[] = []
    for (let i = 0; i < 400; i++) {
      const r = rng()
      const who = players[Math.floor(rng() * 2)]
      if (r < 0.5) {
        const n = 1 + Math.floor(rng() * 4)
        running.push(who.speak(Array.from({ length: n }, (_, k) => `k${i}_${k}`)))
      } else if (r < 0.65) who.stop()
      else clips.finishOne()
      if (rng() < 0.5) await tick()
      expect(clips.active).toBeLessThanOrEqual(1)
    }
    players[0].stop()
    await Promise.all(running)
    expect(clips.max).toBe(1)
    expect(clips.active).toBe(0)
  })
})

describe('asking for the clip that is already playing', () => {
  it('does not restart it', async () => {
    const { clips, audio } = make(fakeClips('manual'))
    void audio.speak(['ui.back'])
    await tick()
    void audio.speak(['ui.back'])
    await tick()
    expect(clips.started).toEqual(['/b/audio/de/ui.back.ogg'])
    expect(clips.active).toBe(1)
  })

  it('still switches to a different clip, and can replay once it has finished', async () => {
    const { clips, audio } = make(fakeClips('manual'))
    void audio.speak(['ui.back'])
    await tick()
    void audio.speak(['ui.next'])
    await tick()
    expect(clips.started).toHaveLength(2)
    clips.finishOne()
    await tick()
    void audio.speak(['ui.next'])
    await tick()
    expect(clips.started).toHaveLength(3)
  })
})

