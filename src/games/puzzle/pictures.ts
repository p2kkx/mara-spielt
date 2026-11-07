import { LETTERS, getLetter } from '../../content/letters'
import { filterOn } from '../../content/gallery'
import { img } from '../../core/img'

/** `id` is an OpenMoji code (built-in example) or `own/<filename>` (an added picture). `word` is only known for examples. */
export interface PuzzlePicture { id: string; url: string; word?: string }

const files = import.meta.glob('../../content/puzzle/*.{jpg,jpeg,png,webp}', { query: '?url', import: 'default', eager: true }) as Record<string, string>
export const OWN: PuzzlePicture[] = Object.entries(files)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, url]) => ({ id: `own/${path.split('/').pop()}`, url }))

/** Every example picture of the letter word lists (needs the locale to be loaded), without duplicates. */
export function builtInPictures(): PuzzlePicture[] {
  const seen = new Map<string, PuzzlePicture>()
  for (const letter of LETTERS) {
    for (const e of getLetter(letter).examples) if (!seen.has(e.image)) seen.set(e.image, { id: e.image, url: img(e.image), word: e.word })
  }
  return [...seen.values()]
}

export const allPictures = (): PuzzlePicture[] => [...builtInPictures(), ...OWN]

/** The picture for `?picture=`: an OpenMoji code or `own/<filename>`. */
export const findPicture = (id: string): PuzzlePicture | undefined => allPictures().find((p) => p.id === id)

/** A random switched-on picture; avoids `avoid` when there is a choice. */
export function pickPicture(rng: () => number, avoid?: string): PuzzlePicture {
  const pool = filterOn('puzzle', allPictures(), (p) => p.id)
  const choices = pool.length > 1 ? pool.filter((p) => p.id !== avoid) : pool
  return choices[Math.floor(rng() * choices.length)]
}
