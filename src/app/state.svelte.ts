import { browserAudioDeps, createAudio } from '../core/audio/audio'
import { enableAutoFullscreen } from './autoFullscreen'
import { grantConsent, hasConsent, revokeConsent } from '../core/storage/consent'
import { activeProfile, createStore } from '../core/storage/storage'
import bundledTexts from '../locales/de/texts.json'
import { musicState } from '../games/shared/music'
import { browserDoNotTrack, browserSend, createStats } from '../core/stats'
import { createCaptionController } from './captions'
import { setIconDir } from '../core/img'
import { href, parseRoute, type Route } from './router'

const consented = hasConsent()
export const store = createStore(undefined, consented)
export const audio = createAudio({ ...browserAudioDeps(), baseUrl: import.meta.env.BASE_URL, locale: 'de' })

/** Reactive mirror of the save file and the current route. */
export type ConsentState = 'undecided' | 'granted' | 'denied'
export const app = $state({
  save: store.get(),
  route: parseRoute(location.hash),
  consent: (consented ? 'granted' : 'undecided') as ConsentState,
})

/** Anonymous usage numbers (off unless built with VITE_STATS_URL; parents can switch it off). */
export const stats = createStats({
  endpoint: import.meta.env.VITE_STATS_URL,
  allowed: () => app.save.settings.stats,
  doNotTrack: browserDoNotTrack,
  send: browserSend,
})

/** Entering the parent area from the player menu: holding a player already was the lock, and Back returns to the menu. */
let parentEntry: { opened: boolean; back: Route } = { opened: false, back: { name: 'home' } }
export const enterParentFromProfiles = (): void => { parentEntry = { opened: true, back: { name: 'profiles' } }; go({ name: 'parent' }) }
export function takeParentEntry(): { opened: boolean; back: Route } {
  const e = parentEntry
  parentEntry = { opened: false, back: { name: 'home' } }
  return e
}

/** Which page of game tiles the home screen shows (kept while a game is open). */
export const homeNav = $state({ page: 0 })

/** Parent agrees to saving data in the browser. Remembered, so they are not asked again. */
export function acceptConsent(): void {
  grantConsent()
  store.setPersistent(true)
  app.consent = 'granted'
}

/** Parent refuses: play works, nothing is saved, and we ask again next visit. */
export function declineConsent(): void {
  app.consent = 'denied'
}

/** Withdraw consent: delete everything saved on this device. The session keeps working in memory. */
export function revokeConsentAndDelete(): void {
  revokeConsent()
  store.setPersistent(false)
  app.consent = 'denied'
}

audio.setMuted(app.save.settings.muted)
musicState.muted = app.save.settings.muted
store.subscribe((s) => {
  app.save = s
  audio.setMuted(s.settings.muted)
  musicState.muted = s.settings.muted
})
window.addEventListener('hashchange', () => {
  app.route = parseRoute(location.hash)
})

/** The text being read aloud, shown on screen by <Captions />. */
/** `idle`: shown in the caption band while nothing is read aloud (e.g. the game's name on its level page). */
export const captionState = $state({ text: '', idle: '' })
// The texts are bundled into the app (generated next to the clips), so captions never depend on a fetch.
const captionTexts: Record<string, string> = bundledTexts
const captions = createCaptionController((t) => { captionState.text = t }, () => captionTexts)

/** All speech goes through here so the spoken text is always shown on screen too. */
let speaking: { id: string; done: Promise<void> } | null = null
export const speech = {
  speak(keys: string[]): Promise<void> {
    const done = audio.speak(keys)
    captions.show(keys, done)
    speaking = { id: keys.join('|'), done }
    void done.then(() => { if (speaking?.done === done) speaking = null })
    return done
  },
  /** True while exactly these keys are being read aloud. */
  isSpeaking(keys: string[]): boolean {
    return speaking?.id === keys.join('|')
  },
  stop(): void {
    captions.hide()
    audio.stop()
  },
}

// Browsers only allow sound after a user gesture: unlock audio on the first click or key press.
for (const type of ['pointerdown', 'keydown'] as const) {
  window.addEventListener(type, () => void audio.unlock(), { capture: true })
}

enableAutoFullscreen(() => app.route.name === 'start')

export function go(route: Route): void {
  location.hash = href(route)
}

export const currentProfile = () => activeProfile(store)

/** Colour and picture set: the active player's own choice, else the setting of the whole app. */
const activeLook = () => app.save.profiles.find((p) => p.id === app.save.activeProfileId)
export const effectiveTheme = () => activeLook()?.theme ?? app.save.settings.theme
export const effectiveIconSet = () => activeLook()?.iconSet ?? app.save.settings.iconSet ?? 'new'

export { icon, img } from '../core/img'
// New icons unless the parents switched to the old set; read inside templates, so a change redraws every picture.
setIconDir(() => (effectiveIconSet() === 'old' ? 'icons' : 'icons-new'))

export const AVATARS = ['1F984', '1F431', '1F436', '1F98A', '1F981', '1F989', '1F69C', 'MARA', 'BABY', 'MAN', 'WOMAN', 'CAT']
