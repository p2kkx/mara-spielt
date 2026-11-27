import categoryList from '../../content/coloring.json'
import { isOn } from '../../content/gallery'

/** A category of colouring pages. `pictures` are page ids; `urls[i]` is the image of `pictures[i]`. */
export interface Category { id: string; icon: string; pictures: string[]; urls: string[] }
/** A colouring page that comes with the game: `src/content/coloring-pages/<level>-<name>/<category>/<file>`. */
export interface Page { id: string; level: number; category: string; file: string; url: string }
/** An added colouring page: `id` is `own/<filename>`. */
export interface OwnPicture { id: string; url: string }

const files = import.meta.glob('../../content/coloring-own/*.{svg,png}', { query: '?url', import: 'default', eager: true }) as Record<string, string>
export const OWN: OwnPicture[] = Object.entries(files)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, url]) => ({ id: `own/${path.split('/').pop()}`, url }))

const pageFiles = import.meta.glob('../../content/coloring-pages/*/*/*.{svg,png}', { query: '?url', import: 'default', eager: true }) as Record<string, string>
/** All built-in pages. The level is the leading number of the level folder (`1-easy` is level 1). */
export const PAGES: Page[] = Object.entries(pageFiles)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, url]) => {
    const [level, category, file] = path.split('/').slice(-3)
    return { id: `${level}/${category}/${file}`, level: parseInt(level, 10), category, file, url }
  })

/** The pictures shown to children in one level: the switched-on pages per category, plus the added ones as category `own`. */
export function buildCategories(base: Array<{ id: string; icon: string }>, pages: Page[], own: OwnPicture[], on: (id: string) => boolean): Category[] {
  const all: Category[] = [
    ...base.map((c) => {
      const mine = pages.filter((p) => p.category === c.id)
      return { ...c, pictures: mine.map((p) => p.id), urls: mine.map((p) => p.url) }
    }),
    { id: 'own', icon: '1F3A8', pictures: own.map((p) => p.id), urls: own.map((p) => p.url) },
  ]
  const shown = (keep: (id: string) => boolean) => all
    .map((c) => {
      const kept = c.pictures.map((id, i) => ({ id, url: c.urls[i] })).filter(({ id }) => keep(id))
      return { ...c, pictures: kept.map((k) => k.id), urls: kept.map((k) => k.url) }
    })
    .filter((c) => c.pictures.length > 0)
  const result = shown(on)
  return result.length > 0 ? result : shown(() => true) // never empty: with everything off, all pictures of the level are used
}

/** The categories (with their pictures) of a level. Categories without a picture in that level are left out. */
export const categoriesFor = (level: number): Category[] =>
  buildCategories(categoryList, PAGES.filter((p) => p.level === level), OWN, (id) => isOn('coloring', id))
