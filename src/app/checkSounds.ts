export interface Clip {
  id: string
  /** Path relative to the site base, e.g. `audio/de/letter.A.name.ogg`. */
  url: string
  text: string
}
export type Rating = 'j' | 'n'

import { LETTERS } from '../content/letters'

const LETTER_FAMILIES = ['ask', 'ask_small', 'hint', 'balloon']
const WORD_FAMILIES = ['intro', 'win']
const family = (key: string) => key.split('.')[0]

/** Sort bucket: 0..3 letter-keyed sentence families, 4..5 word-keyed families, 6 everything else. */
function bucket(key: string): number {
  const f = family(key)
  const li = LETTER_FAMILIES.indexOf(f)
  if (li >= 0) return li
  const wi = WORD_FAMILIES.indexOf(f)
  return wi >= 0 ? LETTER_FAMILIES.length + wi : LETTER_FAMILIES.length + WORD_FAMILIES.length
}

/** Review order: sentences per letter first (alphabet, Ä Ö Ü last), then per example word, then the rest. */
export function orderKeys(keys: string[]): string[] {
  return [...keys].sort((a, b) => {
    const d = bucket(a) - bucket(b)
    if (d !== 0) return d
    if (bucket(a) < LETTER_FAMILIES.length) return LETTERS.indexOf(a.split('.')[1]) - LETTERS.indexOf(b.split('.')[1])
    return a.localeCompare(b, 'de')
  })
}

/** Keep only clips whose id equals or starts with one of the comma-separated tokens (`?only=hint.,ask.M`). */
export function filterClips(clips: Clip[], only: string | null): Clip[] {
  const tokens = (only ?? '').split(',').map((t) => t.trim()).filter(Boolean)
  if (!tokens.length) return clips
  return clips.filter((c) => tokens.some((t) => c.id === t || c.id.startsWith(t)))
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
