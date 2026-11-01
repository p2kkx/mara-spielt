/**
 * Anonymous usage numbers: how often each game and level is started and finished.
 *
 * Off unless the site is built with `VITE_STATS_URL` (a cookieless counter such as GoatCounter,
 * e.g. `https://<code>.goatcounter.com/count`). Only the game id and level are sent: no profile
 * name, no stars, no cookie or stored id. The counter derives daily unique visitors on its side.
 * Parents can switch it off; a browser's "Do Not Track" also switches it off.
 */

export type StatsEvent = { kind: 'start' | 'done'; game: string; level: number }

/** The counter URL for one event (GoatCounter `count` API: path `p`, title `t`, `e` marks events). */
export function statsUrl(endpoint: string, ev: StatsEvent): string {
  const u = new URL(endpoint)
  u.searchParams.set('p', ev.kind === 'start' ? `/game/${ev.game}/${ev.level}` : `done/${ev.game}/${ev.level}`)
  u.searchParams.set('t', `${ev.game} ${ev.level}`)
  if (ev.kind === 'done') u.searchParams.set('e', 'true')
  u.searchParams.set('rnd', Math.random().toString(36).slice(2, 8)) // keeps caches from swallowing repeats
  return u.toString()
}

export interface StatsDeps {
  endpoint: string | undefined
  /** Parent setting; undefined counts as on. */
  allowed: () => boolean | undefined
  doNotTrack: () => boolean
  send: (url: string) => void
}

export const statsAvailable = (endpoint: string | undefined): endpoint is string => !!endpoint && /^https:\/\//.test(endpoint)

export function createStats(deps: StatsDeps) {
  return {
    track(ev: StatsEvent): void {
      if (!statsAvailable(deps.endpoint) || deps.allowed() === false || deps.doNotTrack()) return
      try {
        deps.send(statsUrl(deps.endpoint, ev))
      } catch {
        /* counting must never disturb the game */
      }
    },
  }
}

/** Browser wiring: fire-and-forget GET without credentials. */
export const browserSend = (url: string): void => {
  void fetch(url, { mode: 'no-cors', credentials: 'omit', keepalive: true, referrerPolicy: 'no-referrer' }).catch(() => {})
}
export const browserDoNotTrack = (): boolean => typeof navigator !== 'undefined' && (navigator as Navigator & { doNotTrack?: string }).doNotTrack === '1'
