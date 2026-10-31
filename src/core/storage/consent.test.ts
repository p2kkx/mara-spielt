import { describe, expect, it } from 'vitest'
import { grantConsent, hasConsent, revokeConsent } from './consent'

function fakeBackend(): Storage {
  const m = new Map<string, string>()
  return {
    get length() { return m.size },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, v),
  }
}

describe('consent', () => {
  it('is not given by default', () => {
    expect(hasConsent(fakeBackend())).toBe(false)
  })

  it('is remembered once granted and gone after revoking', () => {
    const b = fakeBackend()
    grantConsent(b)
    expect(hasConsent(b)).toBe(true)
    revokeConsent(b)
    expect(hasConsent(b)).toBe(false)
  })

  it('counts as not given when storage throws', () => {
    const throwing = { getItem: () => { throw new Error('x') }, setItem: () => { throw new Error('x') }, removeItem: () => { throw new Error('x') } } as unknown as Storage
    expect(hasConsent(throwing)).toBe(false)
    expect(() => grantConsent(throwing)).not.toThrow()
    expect(() => revokeConsent(throwing)).not.toThrow()
  })
})
