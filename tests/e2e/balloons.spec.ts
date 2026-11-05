import { expect, test, type Page } from '@playwright/test'
import { createProfile } from './helpers'

const stars = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).profiles[0].stars as number)

/** `speed=0` freezes the balloons on a grid so that they can be clicked reliably. */
async function openBalloons(page: Page, level: number) {
  await createProfile(page, 'Mia')
  await page.goto(`?seed=1&speed=0#/game/balloons/${level}`)
  await expect(page.getByTestId('balloons')).toBeVisible()
}

const balloons = (page: Page) => page.locator('[data-testid^="balloon-"]')

async function pop(page: Page, locator: ReturnType<Page['locator']>) {
  const b = (await locator.boundingBox())!
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2)
}

test('level 1: balloons appear, each click pops one, eight pops give a star', async ({ page }) => {
  await openBalloons(page, 1)
  await expect(page.getByTestId('caption')).toContainText('Ballons')
  await expect(balloons(page).nth(2)).toBeVisible({ timeout: 6000 })
  const first = balloons(page).first()
  const id = await first.getAttribute('data-testid')
  const label = (await first.getAttribute('data-label'))!
  await pop(page, first)
  await expect(page.getByTestId(id!)).toHaveCount(0)
  await expect(page.getByTestId('caption')).toHaveText(`${label}!`) // the popped letter is said
  for (let i = 0; i < 7; i++) {
    await expect(balloons(page).first()).toBeVisible({ timeout: 6000 })
    await pop(page, balloons(page).first())
    await page.waitForTimeout(60)
  }
  await expect.poll(() => stars(page)).toBe(1)
})

test('level 2: only the balloon with the asked letter pops, five of them give a star', async ({ page }) => {
  await openBalloons(page, 2)
  await expect(page.getByTestId('caption')).toContainText('Finde')
  const target = (await page.getByTestId('balloons').getAttribute('data-target'))!
  const hit = () => page.locator(`[data-testid^="balloon-"][data-label="${target}"]`)
  const miss = () => page.locator(`[data-testid^="balloon-"]:not([data-label="${target}"])`)

  await expect(miss().first()).toBeVisible({ timeout: 8000 })
  const wrongId = await miss().first().getAttribute('data-testid')
  await pop(page, miss().first())
  await expect(page.getByTestId(wrongId!)).toHaveCount(1) // a wrong balloon stays
  expect(await stars(page)).toBe(0)

  for (let i = 0; i < 5; i++) {
    await expect(hit().first()).toBeVisible({ timeout: 8000 })
    const current = (await page.getByTestId('balloons').getAttribute('data-target'))!
    await pop(page, page.locator(`[data-testid^="balloon-"][data-label="${current}"]`).first())
    await page.waitForTimeout(80)
  }
  await expect.poll(() => stars(page)).toBe(1)
})

test('balloons that rise out of the sky cost nothing', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1&speed=4000#/game/balloons/2')
  await expect(page.getByTestId('balloons')).toBeVisible()
  await page.waitForTimeout(3000)
  expect(await stars(page)).toBe(0)
})

for (const [w, h] of [[1280, 720], [1920, 1080]]) {
  test(`balloons stay inside the stage width at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await openBalloons(page, 1)
    await expect(balloons(page).nth(2)).toBeVisible({ timeout: 6000 })
    const stage = (await page.locator('.stage').boundingBox())!
    for (const loc of await balloons(page).all()) {
      const b = (await loc.boundingBox())!
      expect(b.x).toBeGreaterThanOrEqual(stage.x - 1)
      expect(b.x + b.width).toBeLessThanOrEqual(stage.x + stage.width + 1)
    }
  })
}
