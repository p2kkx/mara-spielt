import { describe, expect, it } from 'vitest'
import { browserAudioDeps, createAudio } from './audio'

/** jsdom has no Web Audio, like a browser where it is disabled or missing. */
describe('without Web Audio', () => {
  it('unlock never throws, so the start button always works', async () => {
    await expect(browserAudioDeps().unlock!()).resolves.toBeUndefined()
  })

  it('a clip settles as missing instead of hanging', async () => {
    const clip = browserAudioDeps().play('/x.ogg')
    const result = await Promise.race([clip.finished, new Promise((r) => setTimeout(() => r('hung'), 500))])
    expect(result).toBe('missing')
  })

  it('speak() still resolves, so games waiting for the speech never get stuck', async () => {
    const audio = createAudio({ ...browserAudioDeps(), baseUrl: '/', locale: 'de' })
    const result = await Promise.race([audio.speak(['a', 'b']).then(() => 'done'), new Promise((r) => setTimeout(() => r('hung'), 1000))])
    expect(result).toBe('done')
  })

  it('jingles stay silent without throwing', () => {
    expect(() => browserAudioDeps().synth('success')).not.toThrow()
  })
})
