import { expect, test, type Page } from '@playwright/test'
import { createProfile } from './helpers'

const stars = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).profiles[0].stars as number)

async function openPricking(page: Page, level: number) {
  await createProfile(page, 'Mia')
  await page.goto(`?seed=1&motif=star#/game/pricking/${level}`)
  await expect(page.getByTestId('pricking')).toBeVisible()
}

const dots = (page: Page) => page.locator('[data-testid^="dot-"]')
const punched = (page: Page) => page.locator('[data-testid^="dot-"][data-state="punched"]')

test('level 1: ten large dots along an outline, announced as a caption', async ({ page }) => {
  await openPricking(page, 1)
  await expect(dots(page)).toHaveCount(10)
  await expect(page.getByTestId('outline')).toBeVisible()
  await expect(page.getByTestId('caption')).toContainText('Punkte')
})

test('clicking a dot pricks it once, clicking it again changes nothing', async ({ page }) => {
  await openPricking(page, 1)
  await page.getByTestId('dot-3').click()
  await expect(page.getByTestId('dot-3')).toHaveAttribute('data-state', 'punched')
  await page.getByTestId('dot-3').click()
  await expect(punched(page)).toHaveCount(1)
})

test('pricking all dots brings the picture to life: a star and a new motif', async ({ page }) => {
  await openPricking(page, 1)
  const motif = await page.getByTestId('pricking').getAttribute('data-motif')
  // the next dot pulses, so click without waiting for it to hold still
  for (let i = 0; i < 10; i++) await page.getByTestId(`dot-${i}`).click({ force: true })
  await expect(page.getByTestId('alive')).toBeVisible()
  await expect.poll(() => stars(page)).toBe(1)
  await expect(page.getByTestId('pricking')).not.toHaveAttribute('data-motif', motif!, { timeout: 9000 })
  await expect(punched(page)).toHaveCount(0)
  expect(await stars(page)).toBe(1)
})

test('level 2 has twelve smaller dots', async ({ page }) => {
  await openPricking(page, 2)
  await expect(dots(page)).toHaveCount(12)
  const w2 = (await dots(page).first().boundingBox())!.width
  await page.goto('?seed=1&motif=star#/game/pricking/1')
  await expect(dots(page)).toHaveCount(10)
  const w1 = (await dots(page).first().boundingBox())!.width
  expect(w2).toBeLessThan(w1)
})

for (const [w, h] of [[1280, 720], [1920, 1080]]) {
  test(`all dots lie inside the stage at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await openPricking(page, 2)
    const stage = (await page.locator('.stage').boundingBox())!
    for (const loc of await dots(page).all()) {
      const b = (await loc.boundingBox())!
      expect(b.x).toBeGreaterThanOrEqual(stage.x - 1)
      expect(b.y).toBeGreaterThanOrEqual(stage.y - 1)
      expect(b.x + b.width).toBeLessThanOrEqual(stage.x + stage.width + 1)
      expect(b.y + b.height).toBeLessThanOrEqual(stage.y + stage.height + 1)
    }
  })
}

test('levels 3 and 4 have many dots', async ({ page }) => {
  await createProfile(page, 'Mia')
  for (const [level, min] of [[3, 12], [4, 16]]) {
    await page.goto(`?seed=1&motif=star#/game/pricking/${level}`)
    await expect(page.getByTestId('pricking')).toBeVisible()
    expect(await page.locator('[data-testid^="dot-"]').count()).toBeGreaterThanOrEqual(min)
  }
})

test('a letter can be pricked dot by dot and then shows its picture', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1&motif=letter-T#/game/pricking/1')
  await expect(page.getByTestId('pricking')).toHaveAttribute('data-motif', 'letter-T')
  const n = await dots(page).count()
  expect(n).toBeGreaterThanOrEqual(5)
  for (let i = 0; i < n; i++) await page.getByTestId(`dot-${i}`).click({ force: true })
  await expect(page.getByTestId('alive')).toBeVisible()
  await expect.poll(() => stars(page)).toBe(1)
})

test('a clock time can be pricked', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1&motif=clock-3-0#/game/pricking/2')
  const n = await dots(page).count()
  for (let i = 0; i < n; i++) await page.getByTestId(`dot-${i}`).click({ force: true })
  await expect(page.getByTestId('alive')).toBeVisible()
})
