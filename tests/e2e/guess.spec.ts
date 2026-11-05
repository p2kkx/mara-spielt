import { expect, test, type Page } from '@playwright/test'
import { createProfile } from './helpers'

const stars = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).profiles[0].stars as number)

async function openGuess(page: Page, level: number) {
  await createProfile(page, 'Mia')
  await page.goto(`?seed=1#/game/guess/${level}`)
  await expect(page.getByTestId('guess')).toBeVisible()
}

const fields = (page: Page) => page.locator('[data-testid^="field-"]')

test('a picture and three fields without writing; the task shows as a caption', async ({ page }) => {
  await openGuess(page, 1)
  await expect(page.getByTestId('picture')).toBeVisible()
  await expect(fields(page)).toHaveCount(3)
  await expect(page.getByTestId('caption')).toContainText('Was ist das')
  for (const f of await fields(page).all()) await expect(f).not.toContainText(/[A-Za-z]/) // fields show no word
  await expect(page.locator('[data-correct="true"]')).toHaveCount(1)
})

test('hovering a field reads its word (shown as caption)', async ({ page }) => {
  await openGuess(page, 1)
  const field = fields(page).nth(1)
  const word = (await field.getAttribute('data-word'))!
  const b = (await field.boundingBox())!
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await page.mouse.move(b.x + b.width / 2 + 6, b.y + b.height / 2 + 6)
  await expect(page.getByTestId('caption')).toContainText(word)
})

test('the right field gives a star and a new picture', async ({ page }) => {
  await openGuess(page, 1)
  const word = await page.getByTestId('guess').getAttribute('data-word')
  await page.locator('[data-correct="true"]').click()
  await expect.poll(() => stars(page)).toBe(1)
  await expect(page.getByTestId('guess')).not.toHaveAttribute('data-word', word!, { timeout: 6000 })
})

test('a wrong field costs nothing and gives a hint', async ({ page }) => {
  await openGuess(page, 1)
  await page.locator('[data-correct="false"]').first().click()
  expect(await stars(page)).toBe(0)
  await expect(page.getByTestId('caption')).toContainText('Nicht ganz')
  await expect(fields(page)).toHaveCount(3)
})

test('levels 2 and 3 offer things of the same kind', async ({ page }) => {
  await openGuess(page, 3)
  await expect(fields(page)).toHaveCount(4)
  const kind = await page.getByTestId('guess').getAttribute('data-kind')
  for (const f of await fields(page).all()) await expect(f).toHaveAttribute('data-kind', kind!)
})

for (const [w, h] of [[1280, 720], [1920, 1080]]) {
  test(`picture and fields lie inside the stage at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await openGuess(page, 3)
    const stage = (await page.locator('.stage').boundingBox())!
    for (const loc of [page.getByTestId('picture'), ...(await fields(page).all())]) {
      const b = (await loc.boundingBox())!
      expect(b.x).toBeGreaterThanOrEqual(stage.x - 1)
      expect(b.x + b.width).toBeLessThanOrEqual(stage.x + stage.width + 1)
      expect(b.y + b.height).toBeLessThanOrEqual(stage.y + stage.height + 1)
    }
  })
}
