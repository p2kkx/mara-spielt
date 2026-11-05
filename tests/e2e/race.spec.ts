import { expect, test, type Page } from '@playwright/test'
import { createProfile } from './helpers'

const stars = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).profiles[0].stars as number)
const NAMES = ['c', 'd', 'e', 'f', 'g', 'a', 'h', 'c']

test('the note race: silent, the next note comes at once, a time and a record at the end', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1#/game/notes/5')
  const race = page.getByTestId('race')
  await expect(race).toBeVisible()
  await page.waitForTimeout(800)
  await expect(page.getByTestId('caption')).toHaveCount(0) // no voice
  await expect(page.getByTestId('clock')).toHaveText('0,0 s')
  // a wrong key does not move on
  const first = Number(await race.getAttribute('data-next'))
  await page.keyboard.press(NAMES[(first + 1) % 7])
  await expect(race).toHaveAttribute('data-progress', '0')
  for (let i = 0; i < 40; i++) {
    if ((await race.getAttribute('data-finished')) === 'true') break
    await page.keyboard.press(NAMES[Number(await race.getAttribute('data-next'))])
  }
  await expect(page.getByTestId('result')).toBeVisible()
  await expect(page.getByTestId('result')).toHaveClass(/record/) // the first run of a tune is a record
  await expect(page.getByTestId('caption')).toHaveCount(0)
  await expect.poll(() => stars(page)).toBe(1)
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).profiles[0].games.notes.state)
  expect(Object.values(saved)[0]).toBeGreaterThan(0)
})
