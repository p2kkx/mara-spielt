import { expect, test, type Page } from '@playwright/test'
import { createProfile, toAllGames } from './helpers'

const route = (page: Page) => page.evaluate(() => location.hash)

test('page 1 has the random Play button; a heart puts a game among the favourites', async ({ page }) => {
  await createProfile(page, 'Mia')
  await expect(page.getByTestId('favorites')).toHaveCount(0)
  await toAllGames(page)
  await page.getByTestId('game-memory').click()
  await expect(page.getByTestId('favorite')).toHaveAttribute('aria-pressed', 'false')
  await page.getByTestId('favorite').click()
  await expect(page.getByTestId('favorite')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('caption')).toContainText('Lieblingsspiel')
  await page.getByRole('button', { name: 'Zurück' }).click()
  await page.getByTestId('page-prev').click()
  await expect(page.getByTestId('fav-memory')).toBeVisible()
  await page.getByTestId('fav-memory').click()
  await page.getByTestId('favorite').click()
  await page.getByRole('button', { name: 'Zurück' }).click()
  await page.goto('#/home')
  await expect(page.getByTestId('play-random')).toBeVisible()
  await expect(page.getByTestId('fav-memory')).toHaveCount(0)
})

test('random play opens a game, and the forward arrow opens another one', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.getByTestId('play-random').click({ force: true })
  await expect.poll(() => route(page)).toMatch(/^#\/game\/[a-z-]+\/1$/)
  const first = await route(page)
  await page.getByTestId('forward').click()
  await expect.poll(() => route(page)).not.toBe(first)
  expect((await route(page)).split('/')[2]).not.toBe(first.split('/')[2])
})

test('Play in a game starts at level 1 and goes up after two won rounds, without asking', async ({ page }) => {
  test.setTimeout(60_000)
  await createProfile(page, 'Mia')
  await page.goto('?seed=1#/game/sixnine')
  await page.getByTestId('play').click({ force: true })
  await expect.poll(() => route(page)).toBe('#/game/sixnine/1')
  for (let i = 0; i < 2; i++) {
    const w = (await page.getByTestId('sixnine').getAttribute('data-want'))!
    await page.locator(`[data-digit="${w}"]`).click()
    await page.waitForTimeout(2300)
  }
  await expect.poll(() => route(page), { timeout: 5000 }).toBe('#/game/sixnine/2')
  await expect(page.getByTestId('offer')).toHaveCount(0)
})

test('the forward arrow goes one level up when a level was picked by hand, and is gone on the last level', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('#/game/sixnine/2')
  await page.getByTestId('forward').click()
  await expect.poll(() => route(page)).toBe('#/game/sixnine/3')
  await expect(page.getByTestId('forward')).toHaveCount(0)
})

test('Play on a game with a discovery level leaves it by itself after three tries', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1#/game/letter-hunt')
  await page.getByTestId('play').click({ force: true })
  await expect.poll(() => route(page)).toBe('#/game/letter-hunt/1')
  for (const k of ['a', 'b', 'c']) { await page.keyboard.press(k); await page.waitForTimeout(300) }
  await expect.poll(() => route(page), { timeout: 6000 }).toBe('#/game/letter-hunt/2')
})
