import { expect, test } from '@playwright/test'
import { accept, createProfile, toAllGames } from './helpers'

test('start button leads to the profile screen', async ({ page }) => {
  await page.goto('')
  await accept(page)
  await page.getByRole('button', { name: 'Spielen' }).click()
  await expect(page.getByTestId('new-profile')).toBeVisible()
})

test('create a profile, open a game and navigate back out', async ({ page }) => {
  await createProfile(page, 'Mia')
  await toAllGames(page)
  await page.getByTestId('game-letter-hunt').click()
  await page.getByTestId('level-1').click()
  await expect(page.getByTestId('letter-hunt')).toBeVisible()
  await page.getByRole('button', { name: 'Zurück' }).click()
  await expect(page.getByTestId('level-1')).toBeVisible()
  await page.getByRole('button', { name: 'Zurück' }).click()
  await expect(page.getByTestId('game-letter-hunt')).toBeVisible()
})

test('the profile is remembered after a reload, but the player choice always comes first', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('')
  await page.getByRole('button', { name: 'Spielen' }).click()
  await expect(page.getByTestId('profile-Mia')).toBeVisible()
  await expect(page.getByTestId('game-letter-hunt')).toHaveCount(0)
  await page.getByTestId('profile-Mia').click()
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
    await toAllGames(page)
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

test('bead levels: the two free-play levels come last, all levels in one row at the bottom', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1000 })
  await createProfile(page, 'Mia')
  await page.goto('#/game/beads')
  await page.mouse.move(2, 2) // no hover enlargement on a tile
  const tiles = page.locator('[data-testid^="level-"]')
  await expect(tiles).toHaveCount(6)
  const labels = await tiles.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))
  expect(labels.slice(-2)).toEqual(['Frei Gestalten', 'Frei Gestalten Groß'])
  const ys = await tiles.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().y)))
  expect(ys.every((y) => Math.abs(y - ys[0]) < 4)).toBe(true)
  expect(ys[0]).toBeGreaterThan(700) // along the bottom edge, below the Play button
  await expect(tiles.nth(4)).toContainText('5')
})

test('the right-click menu is off, except in text fields', async ({ page }) => {
  await page.goto('')
  const blocked = (sel: string) => page.evaluate((s) => {
    const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    document.querySelector(s)!.dispatchEvent(ev)
    return ev.defaultPrevented
  }, sel)
  expect(await blocked('body')).toBe(true)
  await page.evaluate(() => document.body.appendChild(document.createElement('input')))
  expect(await blocked('input')).toBe(false)
})
