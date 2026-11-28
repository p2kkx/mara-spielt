import { describe, expect, it, vi } from 'vitest'
import { enableAutoFullscreen } from './autoFullscreen'

describe('auto fullscreen', () => {
  it('requests fullscreen on the first gesture, once', async () => {
    const requestFullscreen = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(document.documentElement, 'requestFullscreen', { value: requestFullscreen, configurable: true })
    Object.defineProperty(navigator, 'webdriver', { value: false, configurable: true })
    enableAutoFullscreen(() => true)
    window.dispatchEvent(new Event('pointerdown'))
    await Promise.resolve()
    await Promise.resolve()
    window.dispatchEvent(new Event('keydown'))
    expect(requestFullscreen).toHaveBeenCalledTimes(1)
  })

  it('does nothing once the start screen is left, and stops listening', () => {
    const requestFullscreen = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(document.documentElement, 'requestFullscreen', { value: requestFullscreen, configurable: true })
    Object.defineProperty(navigator, 'webdriver', { value: false, configurable: true })
    let onStart = false
    enableAutoFullscreen(() => onStart)
    window.dispatchEvent(new Event('pointerdown'))
    onStart = true
    window.dispatchEvent(new Event('pointerdown'))
    expect(requestFullscreen).not.toHaveBeenCalled()
  })
})
