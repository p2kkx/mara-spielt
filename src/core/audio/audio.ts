import type { Locale } from '../i18n/i18n'
import { createSynth } from './jingles'

export type JingleName = 'success' | 'levelUp' | 'gentle' | 'pop'

export interface AudioService {
  unlock(): Promise<void>
  speak(keys: string[]): Promise<void>
  stop(): void
  jingle(name: JingleName): void
  setMuted(muted: boolean): void
}

export interface AudioDeps {
  baseUrl: string
  locale: Locale
  play: (url: string, signal: AbortSignal) => Promise<'ok' | 'missing'>
  synth: (name: JingleName) => void
  unlock?: () => Promise<void>
}

function abortable<T>(p: Promise<T>, signal: AbortSignal): Promise<T | 'aborted'> {
  if (signal.aborted) return Promise.resolve('aborted')
  return Promise.race([
    p,
    new Promise<'aborted'>((res) => signal.addEventListener('abort', () => res('aborted'), { once: true })),
  ])
}

export function createAudio(deps: AudioDeps): AudioService {
  let muted = false
  let current: AbortController | null = null

  function stop(): void {
    current?.abort()
    current = null
  }

  return {
    unlock: async () => deps.unlock?.(),
    stop,
    setMuted(m) {
      muted = m
      if (m) stop()
    },
    jingle(name) {
      if (!muted) deps.synth(name)
    },
    async speak(keys) {
      stop()
      if (muted) return
      const ctl = new AbortController()
      current = ctl
      for (const key of keys) {
        if (ctl.signal.aborted) return
        const url = `${deps.baseUrl}audio/${deps.locale}/${key}.ogg`
        const res = await abortable(deps.play(url, ctl.signal).catch(() => 'missing' as const), ctl.signal)
        if (res === 'aborted') return
        // A missing or blocked clip is skipped silently: never a second (browser) voice.
        if (res === 'missing') console.warn(`[audio] clip missing or blocked: ${key}`)
      }
      if (current === ctl) current = null
    },
  }
}

/** Real browser implementations. */
export function browserAudioDeps(): Omit<AudioDeps, 'baseUrl' | 'locale'> {
  const synth = createSynth()
  return {
    synth: synth.play,
    unlock: synth.unlock,
    play: (url, signal) =>
      new Promise((resolve) => {
        const el = new Audio(url)
        const done = (r: 'ok' | 'missing') => {
          el.removeAttribute('src')
          resolve(r)
        }
        el.addEventListener('ended', () => done('ok'), { once: true })
        el.addEventListener('error', () => done('missing'), { once: true })
        signal.addEventListener('abort', () => { el.pause(); done('ok') }, { once: true })
        el.play().catch(() => done('missing'))
      }),
  }
}
