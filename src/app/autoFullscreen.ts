/**
 * Goes fullscreen on the first click, tap or key press (browsers only allow it after a user gesture).
 * It tries once per page load: if the player (or a parent) leaves fullscreen later, it is not forced again.
 * Not in automated browsers (tests) and not when the page cannot do it.
 */
export function enableAutoFullscreen(doc: Document = document, win: Window = window): void {
  if (navigator.webdriver || !doc.documentElement.requestFullscreen) return
  const types = ['pointerdown', 'pointerup', 'keydown'] as const
  const stop = () => types.forEach((t) => win.removeEventListener(t, go, { capture: true }))
  function go() {
    if (doc.fullscreenElement) return stop()
    // A rejected request (no valid gesture, blocked by the browser) keeps the listeners, so the next gesture tries again.
    doc.documentElement.requestFullscreen().then(stop, () => {})
  }
  types.forEach((t) => win.addEventListener(t, go, { capture: true }))
}
