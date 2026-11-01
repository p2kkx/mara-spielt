import { expect, test } from '@playwright/test'
import { accept, createProfile } from './helpers'

test('start button leads to the profile screen', async ({ page }) => {
  await page.goto('')
  await accept(page)
  await page.getByRole('button', { name: 'Spielen' }).click()
  await expect(page.getByTestId('new-profile')).toBeVisible()
})

test('create a profile, open a game and navigate back out', async ({ page }) => {
  await createProfile(page, 'Mia')
  await expect(page.getByTestId('game-letter-hunt')).toBeVisible()
  await page.getByTestId('game-letter-hunt').click()
  await page.getByTestId('level-1').click()
  await expect(page.getByTestId('letter-hunt')).toBeVisible()
  await page.getByRole('button', { name: 'Zurück' }).click()
  await expect(page.getByTestId('level-1')).toBeVisible()
  await page.getByRole('button', { name: 'Zurück' }).click()
  await expect(page.getByTestId('game-letter-hunt')).toBeVisible()
})

test('the profile is remembered after a reload', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('')
  await page.getByRole('button', { name: 'Spielen' }).click()
  await expect(page.getByTestId('game-letter-hunt')).toBeVisible()
})

test('profile tile shows the entered name', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.getByRole('button', { name: 'Zurück' }).click()
  await expect(page.getByTestId('profile-Mia')).toContainText('Mia')
})

for (const [w, h] of [[1280, 720], [1920, 1080], [1000, 1000]]) {
  test(`the stage fills the window without leaving it at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await createProfile(page, 'Mia')
    const stage = (await page.locator('.stage').boundingBox())!
    // inside the window ...
    expect(stage.x).toBeGreaterThanOrEqual(-1)
    expect(stage.y).toBeGreaterThanOrEqual(-1)
    expect(stage.x + stage.width).toBeLessThanOrEqual(w + 1)
    expect(stage.y + stage.height).toBeLessThanOrEqual(h + 1)
    // ... and as large as possible: it touches the window on at least one axis, keeping the 16:10 shape
    expect(Math.abs(stage.width - w) <= 2 || Math.abs(stage.height - h) <= 2).toBe(true)
    expect(stage.width / stage.height).toBeCloseTo(1.6, 1)
    // nothing makes the page itself scroll
    const scrolls = await page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight + 1 || document.documentElement.scrollWidth > window.innerWidth + 1)
    expect(scrolls).toBe(false)
  })
}

for (const [w, h] of [[1280, 720], [1920, 1080]]) {
  test(`all game tiles on the home screen lie inside the stage at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await createProfile(page, 'Mia')
    const stage = (await page.locator('.stage').boundingBox())!
    const tiles = page.locator('[data-testid^="game-"]')
    expect(await tiles.count()).toBeGreaterThanOrEqual(11)
    for (const t of await tiles.all()) {
      const b = (await t.boundingBox())!
      expect(b.x).toBeGreaterThanOrEqual(stage.x - 1)
      expect(b.y).toBeGreaterThanOrEqual(stage.y - 1)
      expect(b.x + b.width).toBeLessThanOrEqual(stage.x + stage.width + 1)
      expect(b.y + b.height).toBeLessThanOrEqual(stage.y + stage.height + 1)
    }
  })
}
