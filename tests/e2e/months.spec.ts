import { expect, test, type Page } from '@playwright/test'
import { dragTo, expectInsideStage, leaveQuietly, openGame, stars } from './gamekit'

const main = (page: Page) => page.getByTestId('months')
const open = (page: Page, level: number) => openGame(page, 'months', level, '&today=2026-11-01')
const answer = async (page: Page) => (await main(page).getAttribute('data-answer'))!
const items = (page: Page) => page.locator('[data-testid^="item-"]')
const ids = (page: Page) => items(page).evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!.slice(5)))

async function solve(page: Page, level: number) {
  if (level === 2 || level === 3) await page.getByTestId(`month-${await answer(page)}`).click()
  else if (level === 4) for (const m of await ids(page)) await dragTo(page, page.getByTestId(`item-${m}`), page.getByTestId(`slot-${m}`))
  else for (const m of await ids(page)) await dragTo(page, page.getByTestId(`item-${m}`), page.getByTestId(`box-${await page.getByTestId(`item-${m}`).getAttribute('data-season')}`))
}

test('level 1: tapping a month tells its season, the current month is marked', async ({ page }) => {
  await open(page, 1)
  await expect(page.getByTestId('now-text')).toHaveText('Jetzt ist November.')
  await expect(page.getByTestId('month-10')).toHaveClass(/now/)
  await page.getByTestId('month-4').click()
  await expect(page.getByTestId('caption')).toHaveText('Der Mai. Im Mai ist Frühling.')
  expect(await stars(page)).toBe(0)
})

test('level 1 is free play, never gives a star', async ({ page }) => {
  await open(page, 1)
  for (const m of [0, 5, 9]) await page.getByTestId(`month-${m}`).click()
  expect(await stars(page)).toBe(0)
})

for (const level of [2, 3, 4, 5]) {
  test(`level ${level}: a finished round gives exactly one star`, async ({ page }) => {
    await open(page, level)
    await solve(page, level)
    await expect.poll(() => stars(page)).toBe(1)
    await page.waitForTimeout(400)
    expect(await stars(page)).toBe(1)
  })
}
for (const level of [1, 2, 3, 4, 5]) {
  test(`level ${level}: leaving mid-round causes no error`, async ({ page }) => leaveQuietly(page, 'months', level, '&today=2026-11-01'))
  for (const [w, h] of [[1280, 720], [1920, 1080]]) {
    test(`level ${level}: inside the stage at ${w}x${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h })
      await open(page, level)
      await page.waitForTimeout(500)
      await expectInsideStage(page, 'main button, main [data-testid^="item-"], main [data-testid^="slot-"], main [data-testid^="box-"]')
    })
  }
}

test('level 2: a wrong month gives no star and glows the right one', async ({ page }) => {
  await open(page, 2)
  const t = Number(await answer(page))
  await page.getByTestId(`month-${(t + 1) % 12}`).click()
  await expect(page.getByTestId(`month-${t}`)).toHaveClass(/glow/)
  expect(await stars(page)).toBe(0)
})

test('level 3: the asked month is shown and the neighbour is the answer', async ({ page }) => {
  await open(page, 3)
  await expect(page.getByTestId('focus-name')).toBeVisible()
  const t = Number(await answer(page))
  await page.getByTestId(`month-${(t + 5) % 12}`).click()
  await expect(page.getByTestId(`month-${t}`)).toHaveClass(/glow/)
  expect(await stars(page)).toBe(0)
})

test('level 4: a month card on the wrong place flies back, the right place glows', async ({ page }) => {
  await open(page, 4)
  const [a, b] = await ids(page)
  await dragTo(page, page.getByTestId(`item-${a}`), page.getByTestId(`slot-${b}`))
  await expect(page.getByTestId(`item-${a}`)).toHaveAttribute('data-placed', 'false')
  await expect(page.getByTestId(`slot-${a}`)).toHaveClass(/glow/)
  expect(await stars(page)).toBe(0)
})

test('level 5: a month in the wrong season box goes back and the right box glows', async ({ page }) => {
  await open(page, 5)
  const m = (await ids(page))[0]
  const season = (await page.getByTestId(`item-${m}`).getAttribute('data-season'))!
  const other = ['winter', 'spring', 'summer', 'autumn'].find((s) => s !== season)!
  await dragTo(page, page.getByTestId(`item-${m}`), page.getByTestId(`box-${other}`))
  await expect(page.getByTestId(`item-${m}`)).toHaveAttribute('data-placed', 'false')
  await expect(page.getByTestId(`box-${season}`)).toHaveClass(/glow/)
  expect(await stars(page)).toBe(0)
})
