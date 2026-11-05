import { describe, expect, it, vi } from 'vitest'
import { createBufferCache } from './bufferCache'

describe('createBufferCache', () => {
  it('loads a clip once and reuses it', async () => {
    const load = vi.fn(async (url: string) => `buffer:${url}`)
    const get = createBufferCache(load)
    expect(await get('a')).toBe('buffer:a')
    expect(await get('a')).toBe('buffer:a')
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('shares one load between callers that ask at the same time', async () => {
    const load = vi.fn(async () => 'x')
    const get = createBufferCache(load)
    await Promise.all([get('a'), get('a'), get('a')])
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('does not remember a failure: a network blip must not silence the clip for the whole session', async () => {
    let calls = 0
    const get = createBufferCache(async () => (++calls === 1 ? null : 'ok'))
    expect(await get('a')).toBeNull()
    expect(await get('a')).toBe('ok')
    expect(calls).toBe(2)
  })

  it('treats a throwing loader like a failure', async () => {
    let calls = 0
    const get = createBufferCache(async () => {
      if (++calls === 1) throw new Error('offline')
      return 'ok'
    })
    expect(await get('a')).toBeNull()
    expect(await get('a')).toBe('ok')
  })
})
