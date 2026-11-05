import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { captionDuration, createCaptionController, joinCaption } from './captions'

describe('joinCaption', () => {
  const texts = { 'praise.1': 'Super!', 'intro.Maus': 'Emm wie Maus.' }

  it('joins the texts of the spoken keys in order', () => {
    expect(joinCaption(['praise.1', 'intro.Maus'], texts)).toBe('Super! Emm wie Maus.')
  })

  it('skips keys without text', () => {
    expect(joinCaption(['nope', 'praise.1'], texts)).toBe('Super!')
    expect(joinCaption(['nope'], texts)).toBe('')
  })

  it('shows the written letter name, not a phonetic respelling, via the text map', () => {
    expect(joinCaption(['ask.M'], { 'ask.M': 'Finde das Emm.' })).toBe('Finde das Emm.')
  })
})

describe('captionDuration', () => {
  it('is long enough to read but never absurd', () => {
    expect(captionDuration('Zurück')).toBeGreaterThanOrEqual(1500)
    expect(captionDuration('x'.repeat(500))).toBeLessThanOrEqual(6000)
    expect(captionDuration('Nicht ganz. Such das Ha. Schau, es leuchtet!')).toBeGreaterThan(captionDuration('Zurück'))
  })
})

describe('createCaptionController', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  const texts = { a: 'Eins', b: 'Zwei' }
  function setup() {
    const shown: string[] = []
    const c = createCaptionController((t) => shown.push(t), () => texts)
    return { shown, c }
  }

  it('shows the text immediately and clears it after the speech and the minimum reading time', async () => {
    const { shown, c } = setup()
    let done!: () => void
    c.show(['a'], new Promise<void>((r) => (done = r)))
    expect(shown.at(-1)).toBe('Eins')
    done()
    await vi.advanceTimersByTimeAsync(captionDuration('Eins') - 1)
    expect(shown.at(-1)).toBe('Eins')
    await vi.advanceTimersByTimeAsync(5)
    expect(shown.at(-1)).toBe('')
  })

  it('stays visible when the clip is missing and speech ends at once', async () => {
    const { shown, c } = setup()
    c.show(['a'], Promise.resolve())
    await vi.advanceTimersByTimeAsync(500)
    expect(shown.at(-1)).toBe('Eins')
  })

  it('a newer caption replaces the older one and the older timer cannot clear it', async () => {
    const { shown, c } = setup()
    c.show(['a'], Promise.resolve())
    await vi.advanceTimersByTimeAsync(100)
    c.show(['b'], new Promise<void>(() => {}))
    await vi.advanceTimersByTimeAsync(10_000)
    expect(shown.at(-1)).toBe('Zwei')
  })

  it('hide() clears at once', () => {
    const { shown, c } = setup()
    c.show(['a'], new Promise<void>(() => {}))
    c.hide()
    expect(shown.at(-1)).toBe('')
  })
})
