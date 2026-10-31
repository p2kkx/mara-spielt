import { browserAudioDeps, createAudio } from '../core/audio/audio'
import { activeProfile, createStore } from '../core/storage/storage'
import { href, parseRoute, type Route } from './router'

export const store = createStore()
export const audio = createAudio({ ...browserAudioDeps(), baseUrl: import.meta.env.BASE_URL, locale: 'de' })

/** Reactive mirror of the save file and the current route. */
export const app = $state({ save: store.get(), route: parseRoute(location.hash) })

audio.setMuted(app.save.settings.muted)
store.subscribe((s) => {
  app.save = s
  audio.setMuted(s.settings.muted)
})
window.addEventListener('hashchange', () => {
  app.route = parseRoute(location.hash)
})

export function go(route: Route): void {
  location.hash = href(route)
}

export const currentProfile = () => activeProfile(store)

/** Pictures and icons are OpenMoji SVGs named by hex code. */
export const img = (hex: string): string => `${import.meta.env.BASE_URL}images/openmoji/${hex}.svg`

export const AVATARS = ['1F984', '1F431', '1F436', '1F98A', '1F981', '1F989', '1F69C', '1F478']
