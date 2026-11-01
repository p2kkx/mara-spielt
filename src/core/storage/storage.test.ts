import { describe, expect, it } from 'vitest'
import { activeProfile, addProfile, createStore, removeProfile } from './storage'

function fakeBackend(init: Record<string, string> = {}): Storage {
  const m = new Map(Object.entries(init))
  return {
    get length() { return m.size },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, v),
  }
}

const KEY = 'mara-spielt.save'

describe('storage', () => {
  it('starts with the default save', () => {
    const s = createStore(fakeBackend()).get()
    expect(s.version).toBe(1)
    expect(s.settings).toEqual({ theme: 'pink', muted: false, locale: 'de' })
    expect(s.profiles).toEqual([])
    expect(s.activeProfileId).toBeNull()
  })

  it('persists updates and a new store on the same backend reads them back', () => {
    const backend = fakeBackend()
    createStore(backend).update((s) => { s.settings.theme = 'blue' })
    expect(createStore(backend).get().settings.theme).toBe('blue')
  })

  it('notifies subscribers and supports unsubscribe', () => {
    const store = createStore(fakeBackend())
    let n = 0
    const off = store.subscribe(() => n++)
    store.update((s) => { s.settings.muted = true })
    off()
    store.update((s) => { s.settings.muted = false })
    expect(n).toBe(1)
  })

  it('falls back to the default save on corrupt JSON', () => {
    const store = createStore(fakeBackend({ [KEY]: '{not json' }))
    expect(store.get().profiles).toEqual([])
  })

  it('works in memory when the backend throws', () => {
    const throwing = {
      getItem: () => { throw new Error('denied') },
      setItem: () => { throw new Error('denied') },
    } as unknown as Storage
    const store = createStore(throwing)
    store.update((s) => { s.settings.theme = 'blue' })
    expect(store.get().settings.theme).toBe('blue')
  })

  it('swallows quota errors on write and keeps in-memory state', () => {
    const backend = fakeBackend()
    backend.setItem = () => { throw new DOMException('full', 'QuotaExceededError') }
    const store = createStore(backend)
    store.update((s) => { s.settings.muted = true })
    expect(store.get().settings.muted).toBe(true)
  })

  it('round-trips export and import', () => {
    const a = createStore(fakeBackend())
    addProfile(a, 'Mia', '1F984')
    const json = a.exportJson()
    const b = createStore(fakeBackend())
    expect(b.importJson(json)).toEqual({ ok: true })
    expect(b.get()).toEqual(a.get())
  })

  it('rejects garbage imports and leaves the save untouched', () => {
    const store = createStore(fakeBackend())
    addProfile(store, 'Mia', '1F984')
    const before = store.exportJson()
    for (const bad of ['{"foo":1}', 'not json', '{"version":1,"profiles":', '[]', 'null', '{"version":1}']) {
      expect(store.importJson(bad)).toEqual({ ok: false, reason: 'invalid' })
    }
    expect(store.exportJson()).toBe(before)
  })

  it('rejects a newer schema version', () => {
    const store = createStore(fakeBackend())
    expect(store.importJson('{"version":99}')).toEqual({ ok: false, reason: 'newer-version' })
  })

  it('adds, activates and removes profiles', () => {
    const store = createStore(fakeBackend())
    const p = addProfile(store, 'Mia', '1F984')
    expect(p).toMatchObject({ name: 'Mia', avatar: '1F984', stars: 0, games: {} })
    expect(activeProfile(store)?.id).toBe(p.id)
    removeProfile(store, p.id)
    expect(store.get().profiles).toEqual([])
    expect(activeProfile(store)).toBeNull()
  })
})

describe('persistence switch (consent)', () => {
  it('neither reads nor writes while not persistent', () => {
    const backend = fakeBackend()
    createStore(backend).update((s) => { s.settings.theme = 'blue' })
    const saved = backend.getItem(KEY)
    const store = createStore(backend, false)
    expect(store.get().settings.theme).toBe('pink')
    store.update((s) => { s.settings.muted = true })
    expect(backend.getItem(KEY)).toBe(saved)
  })

  it('setPersistent(true) writes the current in-memory state', () => {
    const backend = fakeBackend()
    const store = createStore(backend, false)
    addProfile(store, 'Mia', '1F984')
    store.setPersistent(true)
    expect(createStore(backend).get().profiles[0].name).toBe('Mia')
  })

  it('setPersistent(false) deletes saved data but keeps the session state', () => {
    const backend = fakeBackend()
    const store = createStore(backend)
    addProfile(store, 'Mia', '1F984')
    store.setPersistent(false)
    expect(backend.getItem(KEY)).toBeNull()
    expect(store.get().profiles).toHaveLength(1)
  })
})


describe('saved game state', () => {
  it('survives later updates even when a game stored a Proxy (like a Svelte $state array)', () => {
    const store = createStore(fakeBackend())
    const p = addProfile(store, 'Mia', '1F984')
    const board = new Proxy([[1, 2], [3, 4]], {})
    store.update((s) => { s.profiles[0].games.beads = { highestLevel: 1, successes: {}, state: { board } } })
    expect(() => store.update((s) => { s.profiles[0].stars += 1 })).not.toThrow()
    expect(store.get().profiles.find((x) => x.id === p.id)!.stars).toBe(1)
    expect(JSON.parse(store.exportJson()).profiles[0].games.beads.state.board).toEqual([[1, 2], [3, 4]])
  })
})
