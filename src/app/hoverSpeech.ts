export interface HoverDeps {
  speak: (keys: string[]) => void
  stop: () => void
}

let keyboardModality = false
let modalityInstalled = false

function trackModality(): void {
  if (modalityInstalled) return
  modalityInstalled = true
  window.addEventListener('keydown', () => (keyboardModality = true), true)
  window.addEventListener('pointerdown', () => (keyboardModality = false), true)
}

/**
 * Speaks an element's label when the pointer really moves over it, or on keyboard focus.
 * - A pointer that merely appears under a stationary mouse (new screen, same spot) stays silent.
 * - Focus caused by a mouse click does not speak again.
 * - A click stops the label, so it never talks over the next screen.
 */
export function attachHoverSpeech(node: HTMLElement, keys: string[], deps: HoverDeps): { destroy(): void } {
  trackModality()
  let armed = false
  const on = {
    pointerenter: () => { armed = true },
    pointermove: () => {
      if (!armed) return
      armed = false
      deps.speak(keys)
    },
    pointerleave: () => { armed = false },
    focus: () => { if (keyboardModality) deps.speak(keys) },
    click: () => deps.stop(),
  }
  for (const [type, fn] of Object.entries(on)) node.addEventListener(type, fn)
  return {
    destroy() {
      for (const [type, fn] of Object.entries(on)) node.removeEventListener(type, fn)
    },
  }
}
