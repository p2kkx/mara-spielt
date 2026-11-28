const KEY = 'mara-spielt.autoFullscreen'
/** A parent setting of this device (default on). */
export function autoFullscreenOn(): boolean {
  try { return localStorage.getItem(KEY) !== 'off' } catch { return true }
}
export function setAutoFullscreen(on: boolean): void {
  try { if (on) localStorage.removeItem(KEY); else localStorage.setItem(KEY, 'off') } catch { /* private mode */ }
}

/**
 * Goes fullscreen on the first click, tap or key press on the start screen (browsers only allow it after a user gesture).
 * It tries once per page load: if the player (or a parent) leaves fullscreen later, it is not forced again.
 * Not in automated browsers (tests) and not when the page cannot do it.
 */
export function enableAutoFullscreen(onStart: () => boolean, doc: Document = document, win: Window = window): void {
  if (navigator.webdriver || !doc.documentElement.requestFullscreen) return
  const types = ['pointerdown', 'pointerup', 'keydown'] as const
  const stop = () => types.forEach((t) => win.removeEventListener(t, go, { capture: true }))
  function go() {
    // Only the very first gesture on the start screen counts; once the game is past it, later menus never ask again.
    if (!onStart()) return stop()
    if (!autoFullscreenOn()) return
    if (doc.fullscreenElement) return stop()
    // A rejected request (no valid gesture, blocked by the browser) keeps the listeners, so the next gesture tries again.
    doc.documentElement.requestFullscreen().then(stop, () => {})
  }
  types.forEach((t) => win.addEventListener(t, go, { capture: true }))
}
