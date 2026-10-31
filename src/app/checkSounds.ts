export interface Clip {
  id: string
  /** Path relative to the site base, e.g. `audio/de/letter.A.name.ogg`. */
  url: string
  text: string
}
export type Rating = 'j' | 'n'

import { LETTERS } from '../content/letters'

const group = (key: string): number => (key.startsWith('letter.') ? 0 : key.startsWith('word.') ? 2 : 1)

/** Position of a letter clip: alphabet order (Ä Ö Ü last), name before sound. */
function letterRank(key: string): number {
  const [, letter, kind] = key.split('.')
  return LETTERS.indexOf(letter) * 2 + (kind === 'sound' ? 1 : 0)
}

/** Review order: letter names/sounds first, then phrases, then example words. */
export function orderKeys(keys: string[]): string[] {
  return [...keys].sort((a, b) => {
    const g = group(a) - group(b)
    if (g !== 0) return g
    if (group(a) === 0) return letterRank(a) - letterRank(b)
    return a.localeCompare(b, 'de')
  })
}

/** Plain-text report to paste back to the developer: bad clips with text, then good, then unrated. */
export function buildReport(set: string, clips: Clip[], ratings: Record<string, Rating>): string {
  const bad = clips.filter((c) => ratings[c.id] === 'n')
  const good = clips.filter((c) => ratings[c.id] === 'j')
  const unrated = clips.filter((c) => !ratings[c.id])
  return [
    `# sound report (set: ${set}, ${clips.length} clips, ${bad.length + good.length} rated)`,
    `BAD ${bad.length}`,
    ...bad.map((c) => `${c.id} | ${c.text}`),
    `GOOD ${good.length}`,
    good.map((c) => c.id).join(', '),
    `UNRATED ${unrated.length}`,
    unrated.map((c) => c.id).join(', '),
  ].join('\n')
}
