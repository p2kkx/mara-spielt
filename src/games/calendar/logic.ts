import { praiseKey } from '../shared/praise'
/** One merged game, three levels of difficulty: each round asks a different kind of question. */
export type Kind =
  | 'number' | 'today' | 'column' | 'nth' | 'last' | 'yesterday' | 'tomorrow' | 'after' | 'before' | 'weekdayOf'
  | 'dayAfter' | 'dayBefore' | 'weekAfter' | 'weekBefore' | 'weekAfterDay' | 'weekBeforeDay'
  | 'weekend' | 'row' | 'lastWeekday' | 'between' | 'range' | 'wdFixed'
export interface LevelSpec { kinds: Kind[] }

export const LEVELS: LevelSpec[] = [
  { kinds: ['number', 'today', 'column', 'yesterday', 'tomorrow', 'weekend'] },
  { kinds: ['number', 'column', 'nth', 'last', 'yesterday', 'tomorrow', 'dayAfter', 'dayBefore', 'weekAfter', 'weekBefore', 'row', 'lastWeekday', 'wdFixed', 'range', 'weekend'] },
  { kinds: ['nth', 'lastWeekday', 'after', 'before', 'between', 'weekdayOf', 'weekAfterDay', 'weekBeforeDay', 'range', 'wdFixed', 'dayAfter', 'dayBefore', 'weekAfter', 'weekBefore', 'row', 'column'] },
]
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



export interface Question {
  kind: Kind
  /** Same id = same question; used to avoid asking the same thing twice in a row. */
  id: string
  ask: string[]
  /** Days that must be tapped, or (when `header`) the weekday column to tap. */
  wanted: number[]
  header: boolean
  /** A day to point out in the grid (the question is about it). */
  focus: number | null
  hint: string
}

const pickOf = <T>(xs: T[], rng: () => number): T => xs[Math.floor(rng() * xs.length)]

/** A random question of the level's kinds for this month, never equal to `previous`. */
export function makeQuestion(level: number, today: Today, rng: () => number, previous?: string): Question {
  const kinds = LEVELS[level - 1].kinds
  for (let tries = 0; tries < 200; tries++) {
    const q = build(pickOf(kinds, rng), today, rng)
    if (q && (q.id !== previous || tries > 100)) return q
  }
  return build('number', today, rng)!
}

/** Null when the question does not fit this month or date (e.g. "tomorrow" on the last day). */
function build(kind: Kind, today: Today, rng: () => number): Question | null {
  const { year, month, day: todayDay } = today
  const dim = daysInMonth(year, month)
  const day = (lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1))
  const inMonth = (d: number) => d >= 1 && d <= dim
  const days = (id: string, ask: string, wanted: number[], hint = 'calendar.hint.find'): Question | null =>
    wanted.every(inMonth) ? { kind, id, ask: [ask], wanted, header: false, focus: null, hint } : null
  const one = (id: string, ask: string, d: number) => days(id, ask, [d])
  const header = (id: string, ask: string, d: number): Question | null =>
    inMonth(d) ? { kind, id, ask: [ask], wanted: [columnOf(year, month, d)], header: true, focus: d, hint: 'calendar.hint.header' } : null
  switch (kind) {
    case 'number': { const d = day(1, dim); return one(`number.${d}`, `calask.${d}`, d) }
    case 'today': return one('today', 'calendar.today', todayDay)
    case 'last': return one('last', 'calendar.last', dim)
    case 'yesterday': return one('yesterday', 'calendar.yesterday', todayDay - 1)
    case 'tomorrow': return one('tomorrow', 'calendar.tomorrow', todayDay + 1)
    case 'dayAfter': return one('dayAfter', 'calendar.dayafter', todayDay + 2)
    case 'dayBefore': return one('dayBefore', 'calendar.daybefore', todayDay - 2)
    case 'weekAfter': return one('weekAfter', 'calendar.weekafter', todayDay + 7)
    case 'weekBefore': return one('weekBefore', 'calendar.weekbefore', todayDay - 7)
    case 'weekAfterDay': { const d = day(1, dim); return one(`weekAfterDay.${d}`, `calweek.${d}`, d + 7) }
    case 'weekBeforeDay': { const d = day(1, dim); return one(`weekBeforeDay.${d}`, `calweekbefore.${d}`, d - 7) }
    case 'after': { const d = day(1, dim - 1); return one(`after.${d}`, `calafter.${d}`, d + 1) }
    case 'before': { const d = day(2, dim); return one(`before.${d}`, `calbefore.${d}`, d - 1) }
    case 'between': { const d = day(1, dim - 2); return one(`between.${d}`, `calbetween.${d}`, d + 1) }
    case 'range': { const d = day(1, dim - 2); return days(`range.${d}`, `calrange.${d}`, [d, d + 1, d + 2]) }
    case 'weekend': return days('weekend', 'calendar.weekend', Array.from({ length: dim }, (_, i) => i + 1).filter((d) => columnOf(year, month, d) >= 5))
    case 'row': {
      const rows = monthGrid(year, month)
      const r = day(0, rows.length - 1)
      const ask = r === rows.length - 1 ? 'calrow.last' : `calrow.${r + 1}`
      return days(`row.${r}`, ask, rows[r].filter((d): d is number => d !== null))
    }
    case 'lastWeekday': {
      const col = day(0, 6)
      return one(`lastWeekday.${col}`, `callast.${col}`, daysInColumn(year, month, col).at(-1)!)
    }
    case 'nth': {
      const col = day(0, 6)
      const n = day(1, 4)
      return one(`nth.${n}.${col}`, `calnth.${n}.${col}`, daysInColumn(year, month, col)[n - 1])
    }
    case 'weekdayOf': { const d = day(1, dim); return header(`weekdayOf.${d}`, `calwd.${d}`, d) }
    case 'wdFixed': {
      const which = ['today', 'tomorrow', 'yesterday', 'first', 'last'][day(0, 4)]
      const d = which === 'today' ? todayDay : which === 'tomorrow' ? todayDay + 1 : which === 'yesterday' ? todayDay - 1 : which === 'first' ? 1 : dim
      return header(`wd.${which}`, `calendar.wd.${which}`, d)
    }
    default: {
      const col = day(0, 6)
      return { kind, id: `column.${col}`, ask: [`calendar.weekday.${col}`], wanted: daysInColumn(year, month, col), header: false, focus: null, hint: 'calendar.hint.column' }
    }
  }
}

export const hintSpeech = (q: Question): string[] => ['hint.not_quite', q.hint]
export const winSpeech = (rng: () => number): string[] => [praiseKey(rng)]
