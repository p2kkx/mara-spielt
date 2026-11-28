import { describe, expect, it, vi } from 'vitest'
import { enableAutoFullscreen } from './autoFullscreen'

describe('auto fullscreen', () => {
  it('requests fullscreen on the first gesture, once', async () => {
    const requestFullscreen = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(document.documentElement, 'requestFullscreen', { value: requestFullscreen, configurable: true })
    Object.defineProperty(navigator, 'webdriver', { value: false, configurable: true })
    enableAutoFullscreen()
    window.dispatchEvent(new Event('pointerdown'))
    await Promise.resolve()
    await Promise.resolve()
    window.dispatchEvent(new Event('keydown'))
    expect(requestFullscreen).toHaveBeenCalledTimes(1)
  })
})
