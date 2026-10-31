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

/** Spoken text of a hand-written phrase (UI labels etc.). Sentence clips are listed in audio/<locale>/texts.json. */
export function spokenText(key: string): string | undefined {
  return speech[key]
}

/** Raw per-locale word data (see content/letters.ts for the typed view). */
export function wordsData(): unknown {
  return wordData
}
