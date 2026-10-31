export type Locale = 'de'

type Dict = Record<string, string>

const files = import.meta.glob('../../locales/*/*.json', { eager: true, import: 'default' }) as Record<string, unknown>

let locale: Locale = 'de'
let strings: Dict = {}
let speech: Dict = {}
let wordData: unknown = {}
const warned = new Set<string>()

function file<T>(loc: Locale, name: string, fallback: T): T {
  return (files[`../../locales/${loc}/${name}.json`] as T | undefined) ?? fallback
}

export async function loadLocale(next: Locale): Promise<void> {
  locale = next
  strings = file<Dict>(next, 'strings', {})
  speech = file<Dict>(next, 'speech', {})
  wordData = file<unknown>(next, 'words', {})
}

export function currentLocale(): Locale {
  return locale
}

export function t(key: string, params?: Record<string, string>): string {
  const raw = strings[key]
  if (raw === undefined) {
    if (!warned.has(key)) {
      warned.add(key)
      console.warn(`[i18n] missing key: ${key}`)
    }
    return key
  }
  return params ? raw.replace(/\{(\w+)\}/g, (m, k: string) => params[k] ?? m) : raw
}

type WordEntry = { name: string; sound: string | null; examples: { word: string }[] }

/** Spoken text for a key: hand-written phrases plus letter names/sounds and example words. */
export function spokenText(key: string): string | undefined {
  if (speech[key] !== undefined) return speech[key]
  const words = wordData as Record<string, WordEntry>
  const m = /^letter\.(.+)\.(name|sound)$/.exec(key)
  if (m) return words[m[1]]?.[m[2] as 'name' | 'sound'] ?? undefined
  if (key.startsWith('word.')) {
    const w = key.slice(5)
    return Object.values(words).some((e) => e.examples.some((x) => x.word === w)) ? w : undefined
  }
  return undefined
}

/** Raw per-locale word data (see content/letters.ts for the typed view). */
export function wordsData(): unknown {
  return wordData
}
