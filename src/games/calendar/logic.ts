export type Kind = 'number' | 'today' | 'weekday'
export interface LevelSpec { kind: Kind }

export const LEVELS: LevelSpec[] = [{ kind: 'number' }, { kind: 'today' }, { kind: 'weekday' }]
export const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
export const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']

export interface Today { year: number; month: number; day: number } // month 0..11

/** `?today=2026-11-01` fixes the date (tests); otherwise the clock of the device. */
export function parseToday(param: string | null, now: Date = new Date()): Today {
  const m = param?.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (m) return { year: +m[1], month: +m[2] - 1, day: +m[3] }
  return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() }
}

export const daysInMonth = (year: number, month: number): number => new Date(year, month + 1, 0).getDate()

/** Weekday column of a day, Monday = 0. */
export const columnOf = (year: number, month: number, day: number): number => (new Date(year, month, day).getDay() + 6) % 7

/** Rows of 7 cells (Monday first); null is an empty cell. */
export function monthGrid(year: number, month: number): (number | null)[][] {
  const cells: (number | null)[] = Array(columnOf(year, month, 1)).fill(null)
  for (let d = 1; d <= daysInMonth(year, month); d++) cells.push(d)
  while (cells.length % 7 !== 0) cells.push(null)
  return Array.from({ length: cells.length / 7 }, (_, r) => cells.slice(r * 7, r * 7 + 7))
}

export const daysInColumn = (year: number, month: number, col: number): number[] =>
  Array.from({ length: daysInMonth(year, month) }, (_, i) => i + 1).filter((d) => columnOf(year, month, d) === col)

/** A day to find, never the previous one. */
export function pickDay(year: number, month: number, rng: () => number, previous?: number): number {
  const all = Array.from({ length: daysInMonth(year, month) }, (_, i) => i + 1).filter((d) => d !== previous)
  return all[Math.floor(rng() * all.length)]
}

export function pickColumn(rng: () => number, previous?: number): number {
  const all = [0, 1, 2, 3, 4, 5, 6].filter((c) => c !== previous)
  return all[Math.floor(rng() * all.length)]
}

export const askSpeech = (kind: Kind, value: number): string[] =>
  kind === 'number' ? [`calask.${value}`] : kind === 'today' ? ['calendar.today'] : [`calendar.weekday.${value}`]
export const hintSpeech = (kind: Kind): string[] => ['hint.not_quite', kind === 'weekday' ? 'calendar.hint.column' : 'calendar.hint.find']
export const winSpeech = (rng: () => number): string[] => [`praise.${Math.floor(rng() * 6) + 1}`]
