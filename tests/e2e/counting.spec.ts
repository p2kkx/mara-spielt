import { expect, test, type Page } from '@playwright/test'
import { dragTo, expectInsideStage, leaveQuietly, openGame, stars } from './gamekit'

const main = (page: Page) => page.getByTestId('counting')
const answer = async (page: Page) => (await main(page).getAttribute('data-answer'))!
const open = (page: Page, level: number) => openGame(page, 'counting', level)

/** Solves the current round of any level. */
async function solve(page: Page) {
  const kind = await main(page).getAttribute('data-kind')
  const a = await answer(page)
  if (kind === 'count') await page.getByTestId(`pad-${a}`).click()
  else if (kind === 'compare') await page.getByTestId(`panel-${a}`).click()
  else if (kind === 'gap') for (const g of a.split(',')) await page.getByTestId(`pad-${g}`).click()
  else {
    const cards = a.split(',').map(Number)
    const sorted = [...cards].sort((x, y) => x - y)
    for (let k = 0; k < sorted.length; k++) await dragTo(page, page.getByTestId(`item-${sorted[k]}`), page.getByTestId(`slot-${k}`))
  }
}

test('level 1 asks how many and shows the caption', async ({ page }) => {
  await open(page, 1)
  await expect(page.getByTestId('caption')).toContainText('Wie viele')
  await expect(page.locator('[data-testid^="obj-"]')).toHaveCount(Number(await answer(page)))
})

test('tapping objects counts them one by one', async ({ page }) => {
  await open(page, 1)
  await page.getByTestId('obj-0').click()
  await expect(page.getByTestId('caption')).toHaveText('1!')
  await expect(page.getByTestId('obj-0').locator('.badge')).toHaveText('1')
})

test('the right number gives exactly one star', async ({ page }) => {
  await open(page, 1)
  await solve(page)
  await expect.poll(() => stars(page)).toBe(1)
})

test('a wrong number gives no star and glows the right tile', async ({ page }) => {
  await open(page, 1)
  const a = Number(await answer(page))
  await page.getByTestId(`pad-${a === 5 ? 4 : 5}`).click()
  await expect(page.getByTestId(`pad-${a}`)).toHaveClass(/glow/)
  expect(await stars(page)).toBe(0)
  await page.getByTestId(`pad-${a}`).click({ force: true })
  await expect.poll(() => stars(page)).toBe(1)
})

test('a digit key answers too', async ({ page }) => {
  await open(page, 1)
  await page.keyboard.press(await answer(page))
  await expect.poll(() => stars(page)).toBe(1)
})

for (const level of [2, 3, 4, 5]) {
  test(`level ${level}: a solved round gives a star`, async ({ page }) => {
    await open(page, level)
    await solve(page)
    await expect.poll(() => stars(page)).toBe(1)
  })
}

test('more or less: a wrong panel shows the pairing lines and glows the right panel', async ({ page }) => {
  await open(page, 3)
  const a = await answer(page)
  await page.getByTestId(`panel-${a === '0' ? 1 : 0}`).click()
  await expect(page.getByTestId(`panel-${a}`)).toHaveClass(/glow/)
  await expect(page.locator('svg.lines line').first()).toBeVisible()
  expect(await stars(page)).toBe(0)
})

test('ordering: a card on the wrong slot flies back and the right slot glows', async ({ page }) => {
  await open(page, 5)
  const cards = (await answer(page)).split(',').map(Number)
  const sorted = [...cards].sort((x, y) => x - y)
  await dragTo(page, page.getByTestId(`item-${sorted[0]}`), page.getByTestId('slot-2'))
  await expect(page.getByTestId(`item-${sorted[0]}`)).toHaveAttribute('data-placed', 'false')
  await expect(page.getByTestId('slot-0')).toHaveClass(/glow/)
  expect(await stars(page)).toBe(0)
})

for (const level of [1, 2, 3, 4, 5]) {
  test(`level ${level}: leaving mid-round causes no error`, async ({ page }) => leaveQuietly(page, 'counting', level))
  for (const [w, h] of [[1280, 720], [1920, 1080]]) {
    test(`level ${level}: everything is inside the stage at ${w}x${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h })
      await open(page, level)
      await page.waitForTimeout(400)
      await expectInsideStage(page, 'main button, main [data-testid^="item-"], main [data-testid^="slot-"], main [data-testid^="cell-"]')
    })
  }
}
