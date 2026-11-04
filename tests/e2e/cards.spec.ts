import { expect, test, type Page } from '@playwright/test'
import { expectInsideStage, leaveQuietly, openGame, stars } from './gamekit'

const main = (page: Page) => page.getByTestId('cards')
const num = async (page: Page, attr: string) => Number(await main(page).getAttribute(attr))

test('snap: a bell press without a pair changes nothing and gives only a friendly word', async ({ page }) => {
  await openGame(page, 'cards', 1, '&snapMs=400&foxMs=2500')
  await page.getByTestId('bell').click()
  await expect(page.getByTestId('caption')).toContainText('noch keine zwei gleichen')
  expect(await num(page, 'data-child')).toBe(0)
  expect(await num(page, 'data-fox')).toBe(0)
  expect(await stars(page)).toBe(0)
})

test('snap: the child snaps an open pair before the fox and scores it', async ({ page }) => {
  await openGame(page, 'cards', 1, '&snapMs=250&foxMs=4000')
  await expect(main(page)).toHaveAttribute('data-open', 'true', { timeout: 30000 })
  await page.keyboard.press('Space')
  await expect(main(page)).toHaveAttribute('data-child', '1')
  expect(await num(page, 'data-fox')).toBe(0)
})

test('snap: the fox snaps when the child waits too long', async ({ page }) => {
  await openGame(page, 'cards', 1, '&snapMs=250&foxMs=400')
  await expect.poll(() => num(page, 'data-fox'), { timeout: 30000 }).toBeGreaterThanOrEqual(1)
  expect(await num(page, 'data-child')).toBe(0)
})

test('snap: a game ends after 20 cards with exactly one star, even if the child never snapped', async ({ page }) => {
  test.setTimeout(90000)
  await openGame(page, 'cards', 1, '&snapMs=60&foxMs=120')
  await expect.poll(() => stars(page), { timeout: 60000 }).toBe(1)
  expect(await num(page, 'data-flipped')).toBe(20)
})

test('colours: nothing glows at the start', async ({ page }) => {
  await openGame(page, 'cards', 2, '&foxMs=100')
  await page.waitForTimeout(500)
  await expect(page.locator('[data-testid^="hand-"] .glow')).toHaveCount(0)
  await expect(page.getByTestId('draw').locator('.glow')).toHaveCount(0)
})

test('colours: a card that does not fit is not played, no star; the playable ones glow from the third try', async ({ page }) => {
  let found = false
  for (let seed = 1; seed < 30 && !found; seed++) {
    await openGame(page, 'cards', 2, `&foxMs=100`)
    await page.goto(`?seed=${seed}&foxMs=100#/game/cards/2`)
    await expect(main(page)).toBeVisible()
    const playable = (await main(page).getAttribute('data-playable'))!.split(',').filter(Boolean).map(Number)
    const count = await num(page, 'data-child-count')
    const bad = Array.from({ length: count }, (_, i) => i).find((i) => !playable.includes(i))
    if (bad === undefined || playable.length === 0) continue
    found = true
    for (let k = 0; k < 2; k++) {
      await page.getByTestId(`hand-${bad}`).click()
      await expect(page.getByTestId('caption')).toContainText('Farbe oder die Zahl')
      await expect(page.getByTestId(`hand-${playable[0]}`).locator('.glow')).toHaveCount(0)
    }
    await page.getByTestId(`hand-${bad}`).click()
    expect(await num(page, 'data-child-count')).toBe(count)
    expect(await stars(page)).toBe(0)
    await expect(page.getByTestId(`hand-${playable[0]}`).locator('.glow')).toBeVisible()
  }
  expect(found).toBe(true)
})

test('colours: a whole game ends with a winner and exactly one star for the child', async ({ page }) => {
  test.setTimeout(120000)
  await openGame(page, 'cards', 2, '&foxMs=60')
  for (let i = 0; i < 300; i++) {
    if ((await main(page).getAttribute('data-winner')) !== '') break
    if ((await main(page).getAttribute('data-turn')) === 'child') {
      const playable = (await main(page).getAttribute('data-playable'))!
      if (playable !== '') await page.getByTestId(`hand-${playable.split(',')[0]}`).click({ timeout: 1500 }).catch(() => undefined)
      else await page.getByTestId('draw').click({ timeout: 1500 }).catch(() => undefined)
    }
    await page.waitForTimeout(250)
  }
  expect(await main(page).getAttribute('data-winner')).not.toBe('')
  await expect.poll(() => stars(page)).toBe(1)
})

for (const level of [1, 2]) {
  test(`level ${level}: leaving mid-game causes no error`, async ({ page }) => leaveQuietly(page, 'cards', level, '&snapMs=200&foxMs=200'))
  for (const [w, h] of [[1280, 720], [1920, 1080]]) {
    test(`level ${level}: inside the stage at ${w}x${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h })
      await openGame(page, 'cards', level)
      await expectInsideStage(page, 'main button, main [data-testid^="pile"], main [data-testid="fox"]')
    })
  }
}
