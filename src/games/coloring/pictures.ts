import builtIn from '../../content/coloring.json'
import { isOn } from '../../content/gallery'

export interface Category { id: string; icon: string; pictures: string[] }
/** An added colouring page: `id` is `own/<filename>`. */
export interface OwnPicture { id: string; url: string }

const files = import.meta.glob('../../content/coloring-own/*.{svg,png}', { query: '?url', import: 'default', eager: true }) as Record<string, string>
export const OWN: OwnPicture[] = Object.entries(files)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, url]) => ({ id: `own/${path.split('/').pop()}`, url }))

/** The pictures shown to children: the switched-on pictures per category, plus the added ones as category `own`. */
export function buildCategories(base: Category[], own: OwnPicture[], on: (id: string) => boolean): Category[] {
  const shown = [...base, { id: 'own', icon: '1F3A8', pictures: own.map((p) => p.id) }]
    .map((c) => ({ ...c, pictures: c.pictures.filter(on) }))
    .filter((c) => c.pictures.length > 0)
  return shown.length > 0 ? shown : base // never empty: with everything off, the built-in pictures are used
}

export const CATEGORIES: Category[] = buildCategories(builtIn, OWN, (id) => isOn('coloring', id))

/** The file of an added page by its id, if it is one. */
export const ownUrl = (id: string): string | undefined => OWN.find((p) => p.id === id)?.url
