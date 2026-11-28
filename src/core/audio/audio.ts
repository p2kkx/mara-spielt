import type { Locale } from '../i18n/i18n'
import { createBufferCache } from './bufferCache'
import { getContext } from './context'
import { createSynth } from './jingles'
import { sleep } from '../sleep'

export type JingleName = 'success' | 'levelUp' | 'gentle' | 'pop' | 'match'

export interface AudioService {
  unlock(): Promise<void>
  speak(keys: string[]): Promise<void>
  stop(): void
  jingle(name: JingleName): void
  setMuted(muted: boolean): void
}

/** A playing clip. `stop()` silences it immediately and settles `finished` with 'ok'. */
export interface ClipHandle {
  finished: Promise<'ok' | 'missing'>
  stop(): void
}

export interface AudioDeps {
  baseUrl: string
  locale: Locale
  play: (url: string) => ClipHandle
  preload?: (urls: string[]) => void
  synth: (name: JingleName) => void
  unlock?: () => Promise<void>
}

/*
 * One voice at a time, by construction.
 *
 * The speaker state is module-level, so every AudioService on the page (even a second one
 * created by hot reload) shares it. Every clip starts through `startClip`, which first stops
 * whatever is sounding, and `generation` invalidates all older speech sequences so that a
 * stale sequence can never start another clip.
 */
let generation = 0
let activeVoice: ClipHandle | null = null
/** The speech sequence that is sounding right now: asking for the very same one again must not restart it. */
let current: { id: string; done: Promise<void> } | null = null

function silence(): void {
  generation++
  current = null
  activeVoice?.stop()
  activeVoice = null
}

function startClip(deps: AudioDeps, url: string): ClipHandle {
  activeVoice?.stop()
  const handle = deps.play(url)
  activeVoice = handle
  void handle.finished.then(() => {
    if (activeVoice === handle) activeVoice = null
  })
  return handle
}

export function createAudio(deps: AudioDeps): AudioService {
  let muted = false
  const clipUrl = (key: string) => `${deps.baseUrl}audio/${deps.locale}/${key}.ogg`

  return {
    unlock: async () => deps.unlock?.(),
    stop: silence,
    setMuted(m) {
      muted = m
      if (m) silence()
    },
    jingle(name) {
      if (!muted) deps.synth(name)
    },
    speak(keys) {
      const id = keys.join('|')
      if (!muted && current?.id === id) return current.done
      silence()
      if (muted) return Promise.resolve()
      const mine = generation
      deps.preload?.(keys.map(clipUrl))
      const done = (async () => {
        for (const key of keys) {
          if (mine !== generation) return
          const result = await startClip(deps, clipUrl(key)).finished
          if (mine !== generation) return
          // A missing or blocked clip is skipped silently: never a second (browser) voice.
          if (result === 'missing') console.warn(`[audio] clip missing or blocked: ${key}`)
        }
      })()
      current = { id, done }
      void done.then(() => { if (current?.done === done) current = null })
      return done
    },
  }
}

const load = createBufferCache<AudioBuffer>((url) =>
  fetch(url)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then((data) => getContext().decodeAudioData(data)),
)


/** Real browser implementation: clips are decoded once and played through Web Audio. */
export function browserAudioDeps(): Omit<AudioDeps, 'baseUrl' | 'locale'> {
  const synth = createSynth()
  return {
    synth: synth.play,
    unlock: synth.unlock,
    preload: (urls) => urls.forEach((u) => void load(u)),
    play(url) {
      let stopped = false
      let source: AudioBufferSourceNode | null = null
      let settle: (r: 'ok' | 'missing') => void = () => {}
      const finished = new Promise<'ok' | 'missing'>((resolve) => (settle = resolve))

      void (async () => {
        try {
          const ctx = getContext()
          // Without a user gesture the context stays suspended and the clip is skipped; after a gesture it can still take a moment to wake up (the
          // sound card), so wait for it a little longer than a blink: a clip that is dropped there is the "it only works on the second click".
          if (ctx.state === 'suspended') await Promise.race([ctx.resume().catch(() => {}), sleep(1500)])
          if (stopped) return settle('ok')
          if (ctx.state !== 'running') return settle('missing')
          const buffer = await load(url)
          if (stopped) return settle('ok')
          if (!buffer) return settle('missing')
          source = ctx.createBufferSource()
          source.buffer = buffer
          source.connect(ctx.destination)
          source.onended = () => settle('ok')
          source.start()
        } catch {
          // No Web Audio (disabled, missing, or failing): the clip is skipped, the game goes on silently.
          settle('missing')
        }
      })()

      return {
        finished,
        stop() {
          stopped = true
          try { source?.stop() } catch { /* already stopped */ }
          settle('ok')
        },
      }
    },
  }
}
