/**
 * Caches loaded audio by URL. Loads in flight are shared; only successes are remembered, so a
 * clip that failed once (network blip) is tried again the next time it is needed.
 */
export function createBufferCache<T>(loadOne: (url: string) => Promise<T | null>): (url: string) => Promise<T | null> {
  const done = new Map<string, T>()
  const inFlight = new Map<string, Promise<T | null>>()
  return (url) => {
    const hit = done.get(url)
    if (hit !== undefined) return Promise.resolve(hit)
    let pending = inFlight.get(url)
    if (!pending) {
      pending = loadOne(url)
        .catch(() => null)
        .then((value) => {
          inFlight.delete(url)
          if (value !== null) done.set(url, value)
          return value
        })
      inFlight.set(url, pending)
    }
    return pending
  }
}
