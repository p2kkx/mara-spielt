import { expect, test, type Page } from '@playwright/test'
import { createProfile } from './helpers'

const stars = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).profiles[0].stars as number)

/** `level`: the 6-or-9 level 1 to 3. */
async function open(page: Page, level: number) {
  await createProfile(page, 'Mia')
  await page.goto(`?seed=1#/game/numbers/${level + 4}`) // Zahlen levels 5 to 7
  await expect(page.getByTestId('sixnine')).toBeVisible()
}
const want = async (page: Page) => (await page.getByTestId('sixnine').getAttribute('data-want'))!

test('level 1: tapping the asked digit gives a star', async ({ page }) => {
  await open(page, 1)
  const w = await want(page)
  await expect(page.getByTestId('caption')).toContainText(w === '6' ? 'Sechs' : 'Neun')
  await page.locator(`[data-digit="${w}"]`).click()
  await expect.poll(() => stars(page)).toBe(1)
})

test('a wrong digit explains with the rhyme and lights its circle', async ({ page }) => {
  await open(page, 1)
  const w = await want(page)
  const wrong = page.locator(`[data-digit="${w === '6' ? 9 : 6}"]`)
  await wrong.click()
  await expect(page.getByTestId('caption')).toContainText(w === '9' ? 'Kreis oben' : 'Kreis unten')
  await expect(wrong.locator('circle.glow')).toHaveCount(1)
  expect(await stars(page)).toBe(0)
})

for (const level of [2, 3]) {
  test(`level ${level}: the round is won when all asked digits are found`, async ({ page }) => {
    await open(page, level)
    const w = await want(page)
    const cards = page.locator(`[data-digit="${w}"]`)
    const n = await cards.count()
    for (let i = 0; i < n; i++) {
      if (i < n - 1) expect(await stars(page)).toBe(0)
      await cards.nth(i).click()
    }
    await expect.poll(() => stars(page)).toBe(1)
  })
}

test('inside the stage at 1280x720 (level 2)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await open(page, 2)
  const vp = page.viewportSize()!
  for (const b of await page.locator('[data-testid^="card-"]').all()) {
    const box = (await b.boundingBox())!
    expect(box.y + box.height).toBeLessThanOrEqual(vp.height)
  }
  await page.screenshot({ path: 'tmp/sixnine-2.png' })
})
