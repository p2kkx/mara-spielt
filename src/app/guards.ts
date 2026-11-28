/**
 * Best-effort protection against a child leaving the page by accident.
 * OS-level shortcuts (Alt+F4, Ctrl+W) can't be blocked by a web page; progress is saved
 * after every action, so little is lost.
 */
export function installGuards(hasProfile: () => boolean): void {
  window.addEventListener('beforeunload', (e) => {
    if (hasProfile()) e.preventDefault()
  })
  window.addEventListener('keydown', (e) => {
    const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement
    if (e.key === 'Backspace' && !typing) e.preventDefault()
    if (e.key === 'F5' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'r')) e.preventDefault()
  })
  // Pictures cannot be picked up and dragged around (games that need dragging use pointer events, not the browser's drag and drop).
  window.addEventListener('dragstart', (e) => e.preventDefault())
  // No right-click menu (it leads to "Back", "Reload", "Save as"); text fields keep it for pasting.
  window.addEventListener('contextmenu', (e) => {
    if (!(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) e.preventDefault()
  })
}
