import { expect, test, type Page } from '@playwright/test'
import { createProfile, toAllGames } from './helpers'

/**
 * Records every speech clip (Web Audio buffer source longer than 0.1 s) on the audio timeline,
 * truncated when stopped, so we can measure how long two clips really sound at the same time.
 */
async function instrument(page: Page) {
  await page.addInitScript(() => {
    const w = window as any
    w.__clips = [] as Array<{ node: object; t0: number; end: number }>
    const start = AudioBufferSourceNode.prototype.start
    const stop = AudioBufferSourceNode.prototype.stop
    AudioBufferSourceNode.prototype.start = function (...a: any[]) {
      if (this.buffer && this.buffer.duration > 0.1) {
        const now = this.context.currentTime
        w.__clips.push({ node: this, t0: now, end: now + this.buffer.duration })
      }
      return start.apply(this, a as any)
    }
    AudioBufferSourceNode.prototype.stop = function (...a: any[]) {
      const rec = w.__clips.find((c: any) => c.node === this)
      if (rec) rec.end = Math.min(rec.end, this.context.currentTime)
      return stop.apply(this, a as any)
    }
  })
}

/** Longest time (seconds) that any two clips sounded together, and the number of clips played. */
const overlap = (page: Page) =>
  page.evaluate(() => {
    const clips = (window as any).__clips as Array<{ t0: number; end: number }>
    let worst = 0
    for (let i = 0; i < clips.length; i++)
      for (let j = i + 1; j < clips.length; j++)
        worst = Math.max(worst, Math.min(clips[i].end, clips[j].end) - Math.max(clips[i].t0, clips[j].t0))
    return { worst, started: clips.length }
  })

test('level 5: mashing keys never makes two voices sound at once', async ({ page }) => {
  test.setTimeout(60_000)
  await instrument(page)
  await createProfile(page, 'Mia')
  await page.goto('?seed=1#/game/letter-hunt/5')
  const target = (await page.getByTestId('letter-hunt').getAttribute('data-target'))!
  const wrong = (t: string) => (t === 'Q' ? 'w' : 'q')
  for (let i = 0; i < 6; i++) { await page.keyboard.press(wrong(target)); await page.waitForTimeout(80) }
  await page.keyboard.press(target)
  await page.waitForTimeout(900)
  for (let i = 0; i < 4; i++) { await page.keyboard.press('x'); await page.waitForTimeout(60) }
  await page.waitForTimeout(1500)
  const v = await overlap(page)
  expect(v.started).toBeGreaterThan(3)
  expect(v.worst).toBeLessThan(0.03)
})

test('navigating back and forth quickly never overlaps labels', async ({ page }) => {
  await instrument(page)
  await createProfile(page, 'Mia')
  await toAllGames(page)
  for (let i = 0; i < 3; i++) {
    const tile = page.getByTestId('game-letter-hunt')
    await tile.hover(); await page.mouse.move(10, 10); await tile.hover()
    await tile.click()
    const back = page.getByRole('button', { name: 'Zurück' })
    await back.hover(); await page.mouse.move(400, 400); await back.hover()
    await back.click()
  }
  await page.waitForTimeout(800)
  const v = await overlap(page)
  expect(v.started).toBeGreaterThan(0)
  expect(v.worst).toBeLessThan(0.03)
})
