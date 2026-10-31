import { describe, expect, it, vi } from 'vitest'
import { createAudio, type AudioDeps } from './audio'

function deferred() {
  let resolve!: () => void
  const promise = new Promise<void>((r) => (resolve = r))
  return { promise, resolve }
}

function makeDeps(over: Partial<AudioDeps> = {}) {
  const played: string[] = []
  const deps: AudioDeps = {
    baseUrl: '/base/',
    locale: 'de',
    play: async (url) => {
      played.push(url)
      return 'ok'
    },
    synth: () => {},
    ...over,
  }
  return { deps, played }
}

describe('audio', () => {
  it('plays clips in order', async () => {
    const { deps, played } = makeDeps()
    await createAudio(deps).speak(['a', 'b'])
    expect(played).toEqual(['/base/audio/de/a.ogg', '/base/audio/de/b.ogg'])
  })

  it('speak cancels previous sequence', async () => {
    const gate = deferred()
    const played: string[] = []
    const { deps } = makeDeps({
      play: async (url) => {
        played.push(url)
        if (url.endsWith('/a.ogg')) await gate.promise
        return 'ok'
      },
    })
    const audio = createAudio(deps)
    const first = audio.speak(['a', 'b'])
    await Promise.resolve()
    const second = audio.speak(['c'])
    gate.resolve()
    await Promise.all([first, second])
    expect(played.some((u) => u.endsWith('/b.ogg'))).toBe(false)
    expect(played.some((u) => u.endsWith('/c.ogg'))).toBe(true)
  })

  it('stop aborts the running sequence', async () => {
    const gate = deferred()
    const played: string[] = []
    const { deps } = makeDeps({
      play: async (url) => {
        played.push(url)
        await gate.promise
        return 'ok'
      },
    })
    const audio = createAudio(deps)
    const p = audio.speak(['a', 'b'])
    await Promise.resolve()
    audio.stop()
    await p
    gate.resolve()
    expect(played).toHaveLength(1)
  })

  it('skips a missing or blocked clip silently and still plays the next one', async () => {
    const played: string[] = []
    const { deps } = makeDeps({
      play: async (url) => {
        played.push(url)
        return url.endsWith('/a.ogg') ? 'missing' : 'ok'
      },
    })
    await expect(createAudio(deps).speak(['a', 'b'])).resolves.toBeUndefined()
    expect(played).toEqual(['/base/audio/de/a.ogg', '/base/audio/de/b.ogg'])
  })

  it('never produces a second voice: only clip playback is used', async () => {
    const speech = vi.fn()
    ;(globalThis as any).speechSynthesis = { speak: speech, getVoices: () => [{ lang: 'de-DE' }] }
    const { deps } = makeDeps({ play: async () => 'missing' })
    await createAudio(deps).speak(['a'])
    expect(speech).not.toHaveBeenCalled()
    delete (globalThis as any).speechSynthesis
  })

  it('does nothing when muted', async () => {
    const synth = vi.fn()
    const { deps, played } = makeDeps({ synth })
    const audio = createAudio(deps)
    audio.setMuted(true)
    await audio.speak(['a'])
    audio.jingle('success')
    expect(played).toHaveLength(0)
    expect(synth).not.toHaveBeenCalled()
  })

  it('plays jingles through synth', () => {
    const synth = vi.fn()
    createAudio(makeDeps({ synth }).deps).jingle('pop')
    expect(synth).toHaveBeenCalledWith('pop')
  })
})
