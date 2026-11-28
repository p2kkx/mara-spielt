import { hasConsent } from '../core/storage/consent'

/**
 * The parents' PIN. Only a salted hash is kept, in this browser (and only when saving is allowed, else just for this visit).
 * It is a lock against small children, not a security measure: the hash is a simple one on purpose.
 */
const KEY = 'mara-spielt.pin'

function digest(text: string): string {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    h1 = Math.imul(h1 ^ c, 2654435761)
    h2 = Math.imul(h2 ^ c, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16)
}

const read = (): string | null => { try { return localStorage.getItem(KEY) } catch { return null } }
export const pin = $state<{ stored: string | null }>({ stored: read() })

/** True while a PIN is set. */
export const hasPin = (): boolean => pin.stored !== null

export function setPin(code: string): void {
  const salt = Math.random().toString(36).slice(2, 10)
  pin.stored = `${salt}:${digest(salt + code)}`
  try { if (hasConsent()) localStorage.setItem(KEY, pin.stored) } catch { /* the PIN then only lasts for this visit */ }
}

export function checkPin(code: string): boolean {
  if (!pin.stored) return true
  const [salt, hash] = pin.stored.split(':')
  return digest(salt + code) === hash
}

export function clearPin(): void {
  pin.stored = null
  try { localStorage.removeItem(KEY) } catch { /* nothing stored */ }
}
