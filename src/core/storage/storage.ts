import { CURRENT_VERSION, defaultSave, migrate, type IconSet, type Profile, type SaveV1, type Theme } from './schema'

export type { Profile, SaveV1, Theme } from './schema'

const KEY = 'mara-spielt.save'
const BACKUP_KEY = 'mara-spielt.save.backup'

export interface Store {
  get(): SaveV1
  update(fn: (s: SaveV1) => void): void
  subscribe(fn: (s: SaveV1) => void): () => void
  /** Turn saving on or off (consent). Off deletes saved data but keeps the session state. */
  setPersistent(on: boolean): void
  exportJson(): string
  importJson(json: string): { ok: true } | { ok: false; reason: 'invalid' | 'newer-version' }
}

function defaultBackend(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function createStore(backend: Storage | null = defaultBackend(), persistent = true): Store {
  const listeners = new Set<(s: SaveV1) => void>()

  /** A save that could not be read or failed validation: kept under a backup key before it is overwritten. */
  let unreadable: string | null = null

  function read(): SaveV1 {
    if (!persistent) return defaultSave()
    let raw: string | null | undefined
    try {
      raw = backend?.getItem(KEY)
      if (raw) {
        const migrated = migrate(JSON.parse(raw))
        if (migrated) return migrated
        unreadable = raw
      }
    } catch {
      /* unreadable storage or corrupt JSON: start fresh */
      if (raw) unreadable = raw
    }
    return defaultSave()
  }

  function persist(): void {
    if (!persistent) return
    try {
      if (unreadable !== null) {
        backend?.setItem(BACKUP_KEY, unreadable)
        unreadable = null
      }
      backend?.setItem(KEY, JSON.stringify(state))
    } catch {
      /* quota or denied: keep in-memory state */
    }
  }

  let state = read()
  const notify = () => listeners.forEach((fn) => fn(state))

  return {
    get: () => state,
    setPersistent(on) {
      persistent = on
      if (on) return persist()
      try {
        backend?.removeItem(KEY)
        backend?.removeItem(BACKUP_KEY)
      } catch {
        /* nothing to remove */
      }
    },
    update(fn) {
      // JSON round trip (not structuredClone): games may have stored reactive proxies, and the save is JSON anyway.
      const next = JSON.parse(JSON.stringify(state)) as SaveV1
      fn(next)
      state = next
      persist()
      notify()
    },
    subscribe(fn) {
      listeners.add(fn)
      return () => void listeners.delete(fn)
    },
    exportJson: () => JSON.stringify(state, null, 2),
    importJson(json) {
      let raw: unknown
      try {
        raw = JSON.parse(json)
      } catch {
        return { ok: false, reason: 'invalid' }
      }
      const version = (raw as { version?: unknown } | null)?.version
      if (typeof version === 'number' && version > CURRENT_VERSION) return { ok: false, reason: 'newer-version' }
      const migrated = migrate(raw)
      if (!migrated) return { ok: false, reason: 'invalid' }
      state = migrated
      persist()
      notify()
      return { ok: true }
    },
  }
}

/** A random id. `crypto.randomUUID` only exists in secure contexts (https or localhost), not when the game is opened by a LAN address; `getRandomValues` works everywhere. */
export function newId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

export function addProfile(store: Store, name: string, avatar: string, look: { theme?: Theme; iconSet?: IconSet } = {}): Profile {
  const profile: Profile = { id: newId(), name, avatar, stars: 0, games: {}, ...look }
  store.update((s) => {
    s.profiles.push(profile)
    s.activeProfileId = profile.id
  })
  return profile
}

export function removeProfile(store: Store, id: string): void {
  store.update((s) => {
    s.profiles = s.profiles.filter((p) => p.id !== id)
    if (s.activeProfileId === id) s.activeProfileId = null
  })
}

export function activeProfile(store: Store): Profile | null {
  const s = store.get()
  return s.profiles.find((p) => p.id === s.activeProfileId) ?? null
}
