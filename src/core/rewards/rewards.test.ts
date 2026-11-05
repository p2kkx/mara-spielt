import { describe, expect, it } from 'vitest'
import { addProfile, createStore } from '../storage/storage'
import { NEXT_LEVEL_THRESHOLD, recordSuccess } from './rewards'

function setup() {
  const backend = { getItem: () => null, setItem: () => {} } as unknown as Storage
  const store = createStore(backend)
  const p = addProfile(store, 'Mia', '1F984')
  return { store, id: p.id }
}

describe('rewards', () => {
  it('adds one star per success', () => {
    const { store, id } = setup()
    expect(recordSuccess(store, id, 'g', 1, 4).stars).toBe(1)
    expect(recordSuccess(store, id, 'g', 1, 4).stars).toBe(2)
    expect(store.get().profiles[0].stars).toBe(2)
  })

  it('offers the next level exactly when the threshold is reached on the highest level', () => {
    const { store, id } = setup()
    const offers: boolean[] = []
    for (let i = 0; i < NEXT_LEVEL_THRESHOLD + 1; i++) offers.push(recordSuccess(store, id, 'g', 1, 4).offerNextLevel)
    expect(offers.indexOf(true)).toBe(NEXT_LEVEL_THRESHOLD - 1)
    expect(offers.filter(Boolean)).toHaveLength(1)
    expect(store.get().profiles[0].games.g.highestLevel).toBe(2)
  })

  it('never offers beyond the last level', () => {
    const { store, id } = setup()
    for (let i = 0; i < NEXT_LEVEL_THRESHOLD * 2; i++) {
      expect(recordSuccess(store, id, 'g', 1, 1).offerNextLevel).toBe(false)
    }
    expect(store.get().profiles[0].games.g.highestLevel).toBe(1)
  })

  it('does not offer when replaying a level below the highest', () => {
    const { store, id } = setup()
    for (let i = 0; i < NEXT_LEVEL_THRESHOLD; i++) recordSuccess(store, id, 'g', 1, 4)
    for (let i = 0; i < NEXT_LEVEL_THRESHOLD; i++) expect(recordSuccess(store, id, 'g', 1, 4).offerNextLevel).toBe(false)
  })

  it('ignores an unknown profile without throwing', () => {
    const { store } = setup()
    expect(recordSuccess(store, 'nope', 'g', 1, 4)).toEqual({ stars: 0, offerNextLevel: false })
  })
})
