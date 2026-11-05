/**
 * Parental consent for saving data in the browser. The consent flag itself is the only
 * thing stored before consent, and only after the parent has agreed. A refusal is not stored.
 */
const CONSENT_KEY = 'mara-spielt.consent'

function backendOrNull(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function hasConsent(backend: Storage | null = backendOrNull()): boolean {
  try {
    return backend?.getItem(CONSENT_KEY) === 'granted'
  } catch {
    return false
  }
}

export function grantConsent(backend: Storage | null = backendOrNull()): void {
  try {
    backend?.setItem(CONSENT_KEY, 'granted')
  } catch {
    /* storage unavailable: consent only lasts for this session */
  }
}

export function revokeConsent(backend: Storage | null = backendOrNull()): void {
  try {
    backend?.removeItem(CONSENT_KEY)
  } catch {
    /* nothing to remove */
  }
}
