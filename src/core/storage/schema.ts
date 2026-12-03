import type { Locale } from '../i18n/i18n'

export type Theme = 'pink' | 'blue'

export interface GameProgress {
  highestLevel: number
  successes: Record<number, number>
  state?: unknown
}

export interface Profile {
  id: string
  name: string
  /** OpenMoji hex code of the avatar picture. */
  avatar: string
  stars: number
  games: Record<string, GameProgress>
  /** Game ids marked with the heart, in the order they were marked. */
  favorites?: string[]
  /** The player's own colour and picture set, chosen when the player is created; missing = the setting of the whole app. */
  theme?: Theme
  iconSet?: IconSet
}

export type DarkMode = 'off' | 'on' | 'system'
export type IconSet = 'new' | 'old'

export interface SaveV1 {
  version: 1
  settings: { theme: Theme; muted: boolean; locale: Locale; /** Play timer in minutes, 0 or missing = off. */ playMinutes?: number; /** Pause after the play time in minutes, 0 or missing = none. */ pauseMinutes?: number; /** Dark colours: off (default), on, or follow the device. */ dark?: DarkMode; /** Anonymous usage numbers (only when the site is built with a counter); missing = on. */ stats?: boolean; /** The pictures: the new avatar-style icons (default) or the old flat ones. */ iconSet?: IconSet }
  profiles: Profile[]
  activeProfileId: string | null
  /** While a pause runs: when it ends (ms since epoch). */
  pauseUntil?: number
  /** The play time is up and no pause is set: stays locked until a parent unlocks, also after a reload. */
  timeUp?: boolean
}

export const CURRENT_VERSION = 1

export function defaultSave(): SaveV1 {
  return {
    version: 1,
    settings: { theme: 'pink', muted: false, locale: 'de' },
    profiles: [],
    activeProfileId: null,
  }
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function isProgress(g: unknown): boolean {
  return isObj(g) && typeof g.highestLevel === 'number' && isObj(g.successes)
}

function isProfile(p: unknown): p is Profile {
  return (
    isObj(p) &&
    typeof p.id === 'string' &&
    typeof p.name === 'string' &&
    typeof p.avatar === 'string' &&
    typeof p.stars === 'number' &&
    isObj(p.games) &&
    Object.values(p.games).every(isProgress) &&
    (p.theme === undefined || p.theme === 'pink' || p.theme === 'blue') &&
    (p.iconSet === undefined || p.iconSet === 'new' || p.iconSet === 'old') &&
    (p.favorites === undefined || (Array.isArray(p.favorites) && p.favorites.every((f) => typeof f === 'string')))
  )
}

function isSaveV1(v: unknown): v is SaveV1 {
  if (!isObj(v) || v.version !== 1) return false
  const s = v.settings
  return (
    isObj(s) &&
    (s.theme === 'pink' || s.theme === 'blue') &&
    typeof s.muted === 'boolean' &&
    s.locale === 'de' &&
    (s.playMinutes === undefined || typeof s.playMinutes === 'number') &&
    (s.pauseMinutes === undefined || typeof s.pauseMinutes === 'number') &&
    (s.dark === undefined || s.dark === 'off' || s.dark === 'on' || s.dark === 'system') &&
    (s.stats === undefined || typeof s.stats === 'boolean') &&
    (s.iconSet === undefined || s.iconSet === 'new' || s.iconSet === 'old') &&
    Array.isArray(v.profiles) &&
    v.profiles.every(isProfile) &&
    (v.activeProfileId === null || typeof v.activeProfileId === 'string') &&
    (v.pauseUntil === undefined || typeof v.pauseUntil === 'number') &&
    (v.timeUp === undefined || typeof v.timeUp === 'boolean')
  )
}

/** Migration table: raw data of any known version → current schema, or null if invalid. */
export function migrate(raw: unknown): SaveV1 | null {
  if (!isObj(raw)) return null
  switch (raw.version) {
    case 1:
      // The removed unicorn theme may still be present in a saved preference.
      // Fall back to pink while keeping the rest of the save intact.
      if (isObj(raw.settings) && raw.settings.theme === 'unicorn') {
        const migrated = { ...raw, settings: { ...raw.settings, theme: 'pink' } }
        return isSaveV1(migrated) ? migrated : null
      }
      return isSaveV1(raw) ? raw : null
    default:
      return null
  }
}
