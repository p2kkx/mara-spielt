import { TUNES, type Tune } from '../melody/logic'

/** Best time per tune (ms), kept with the game's saved state. */
export type Records = Record<string, number>

/** A tune other than the previous one. */
export function nextRaceTune(rng: () => number, previous?: string): Tune {
  const choices = TUNES.filter((t) => t.id !== previous)
  return choices[Math.floor(rng() * choices.length)]
}

/** "12,3 s" */
export const formatTime = (ms: number): string => `${(Math.floor(ms / 100) / 10).toFixed(1).replace('.', ',')} s`

/** The records after a finished run, and whether it is a new record (the first run of a tune is one too). */
export function recordRun(records: Records, tuneId: string, ms: number): { records: Records; isRecord: boolean } {
  const old = records[tuneId]
  return old !== undefined && old <= ms ? { records, isRecord: false } : { records: { ...records, [tuneId]: ms }, isRecord: true }
}

/** Saved state is only used when it is a plain map of numbers. */
export const isRecords = (v: unknown): v is Records =>
  typeof v === 'object' && v !== null && !Array.isArray(v) && Object.values(v).every((n) => typeof n === 'number' && Number.isFinite(n) && n > 0)
