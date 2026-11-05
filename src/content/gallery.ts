import gallery from './gallery.json'

/** Games whose pictures can be switched on and off in the local content gallery (`gallery.html`). */
export type GalleryGame = 'coloring' | 'puzzle' | 'beads' | 'pricking'

const disabled: Record<string, string[]> = gallery.disabled

/** Whether the item is switched on; everything is on unless listed in `gallery.json`. */
export const isOn = (game: GalleryGame, id: string): boolean => !disabled[game]?.includes(id)

/** The items that are switched on. Never empty: if all are off, the whole pool is used. */
export function filterOn<T>(game: GalleryGame, items: T[], idOf: (item: T) => string): T[] {
  const on = items.filter((item) => isOn(game, idOf(item)))
  return on.length > 0 ? on : items
}
