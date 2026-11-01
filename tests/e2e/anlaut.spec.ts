import { expect, test, type Page } from '@playwright/test'
import { createProfile } from './helpers'

const stars = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).profiles[0].stars as number)

async function openAnlaut(page: Page, level: number) {
  await createProfile(page, 'Mia')
  await page.goto(`?seed=1#/game/anlaut/${level}`)
  await expect(page.getByTestId('anlaut')).toBeVisible()
}

const options = (page: Page) => page.locator('[data-testid^="option-"]')

test('level 1: two pictures with their words, one starts with the shown letter', async ({ page }) => {
  await openAnlaut(page, 1)
  await expect(options(page)).toHaveCount(2)
  await expect(page.getByTestId('caption')).toContainText('Was fängt mit')
  const letter = (await page.getByTestId('anlaut').getAttribute('data-letter'))!
  await expect(page.getByTestId('big-letter')).toHaveText(letter)
  for (const o of await options(page).all()) await expect(o.locator('.word')).not.toHaveText('')
  await expect(page.locator('[data-correct="true"]')).toHaveCount(1)
  const word = (await page.locator('[data-correct="true"]').getAttribute('data-word'))!
  expect(word[0].toUpperCase()).toBe(letter)
})

test('the right picture gives a star and a new question', async ({ page }) => {
  await openAnlaut(page, 1)
  const letter = await page.getByTestId('anlaut').getAttribute('data-letter')
  await page.locator('[data-correct="true"]').click()
  await expect.poll(() => stars(page)).toBe(1)
  await expect(page.getByTestId('anlaut')).not.toHaveAttribute('data-letter', letter!, { timeout: 6000 })
})

test('a wrong picture costs nothing, gives a hint and the right one still works', async ({ page }) => {
  await openAnlaut(page, 1)
  await page.locator('[data-correct="false"]').first().click()
  expect(await stars(page)).toBe(0)
  await expect(page.getByTestId('caption')).toContainText('Nicht ganz')
  await expect(options(page)).toHaveCount(2)
  await page.locator('[data-correct="true"]').click()
  await expect.poll(() => stars(page)).toBe(1)
})

for (const [w, h] of [[1280, 720], [1920, 1080]]) {
  test(`level 3 offers four pictures inside the stage at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await openAnlaut(page, 3)
    await expect(options(page)).toHaveCount(4)
    const stage = (await page.locator('.stage').boundingBox())!
    for (const o of await options(page).all()) {
      const b = (await o.boundingBox())!
      expect(b.x).toBeGreaterThanOrEqual(stage.x - 1)
      expect(b.x + b.width).toBeLessThanOrEqual(stage.x + stage.width + 1)
      expect(b.y + b.height).toBeLessThanOrEqual(stage.y + stage.height + 1)
    }
  })
}

test('hovering the big letter asks the question again', async ({ page }) => {
  await openAnlaut(page, 1)
  const letter = (await page.getByTestId('anlaut').getAttribute('data-letter'))!
  // let the first question finish and clear the caption by hovering a picture first
  const option = options(page).first()
  await option.hover()
  const ob = (await option.boundingBox())!
  await page.mouse.move(ob.x + ob.width / 2 + 6, ob.y + ob.height / 2 + 6)
  await expect(page.getByTestId('caption')).not.toContainText('Was fängt')
  const big = page.getByTestId('big-letter')
  await big.hover()
  const b = (await big.boundingBox())!
  await page.mouse.move(b.x + b.width / 2 + 6, b.y + b.height / 2 + 6)
  await expect(page.getByTestId('caption')).toContainText(`Was fängt mit ${letter} an`)
})
