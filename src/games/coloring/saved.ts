/** Saved colouring pictures are PNG data URLs made by this page. Anything else (e.g. from an imported file) is ignored. */
export function isPngDataUrl(value: unknown): value is string {
  return typeof value === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(value)
}
