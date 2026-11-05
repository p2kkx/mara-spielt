import { expect, test, type Page } from '@playwright/test'
import { expectInsideStage, leaveQuietly, openGame, stars } from './gamekit'

const main = (page: Page) => page.getByTestId('maths')
const answer = async (page: Page) => Number(await main(page).getAttribute('data-answer'))
const open = (page: Page, level: number) => openGame(page, 'maths', level)

test('level 1 shows the sum as digits and asks in words', async ({ page }) => {
  await open(page, 1)
  await expect(page.getByTestId('sum')).toHaveText(/^\d \+ \d = \?$/)
  await expect(page.getByTestId('caption')).toHaveText(/Wie viele sind es jetzt\? \d \+ \d sind wie viele\?/, { timeout: 8000 })
})

test('level 2: some things fly away', async ({ page }) => {
  await open(page, 2)
  await expect(page.getByTestId('sum')).toHaveText(/^\d − \d = \?$/)
  await expect(page.locator('[data-gone="true"]').first()).toBeAttached({ timeout: 3000 })
})

for (const level of [1, 2, 3, 4, 5]) {
  test(`level ${level}: the right answer gives one star`, async ({ page }) => {
    await open(page, level)
    await page.getByTestId(`pad-${await answer(page)}`).click()
    await expect.poll(() => stars(page)).toBe(1)
  })
  test(`level ${level}: wrong answers give no star, the right tile glows from the third one`, async ({ page }) => {
    await open(page, level)
    const a = await answer(page)
    const wrong = a === 1 ? 2 : 1
    for (let i = 0; i < 2; i++) {
      await page.getByTestId(`pad-${wrong}`).click()
      await expect(page.getByTestId('caption')).toContainText('Versuch es noch einmal')
      await expect(page.getByTestId(`pad-${a}`)).not.toHaveClass(/glow/)
    }
    await page.getByTestId(`pad-${wrong}`).click()
    await expect(page.getByTestId(`pad-${a}`)).toHaveClass(/glow/)
    expect(await stars(page)).toBe(0)
    await page.getByTestId(`pad-${a}`).click({ force: true })
    await expect.poll(() => stars(page)).toBe(1)
  })
  test(`level ${level}: leaving mid-round causes no error`, async ({ page }) => leaveQuietly(page, 'maths', level))
  for (const [w, h] of [[1280, 720], [1920, 1080]]) {
    test(`level ${level}: inside the stage at ${w}x${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h })
      await open(page, level)
      await page.waitForTimeout(1200)
      await expectInsideStage(page, 'main button, main [data-testid^="plate-"]')
    })
  }
}

test('level 4: tapping an empty cell fills it as a counting aid', async ({ page }) => {
  await open(page, 4)
  const cell = page.locator('[data-testid^="cell-"]').first()
  await cell.click()
  await expect(page.getByTestId('caption')).toHaveText('1!')
})

test('a new round replaces the whole scene: only one scene is in the page after the fade', async ({ page }) => {
  await open(page, 3)
  await page.getByTestId(`pad-${await answer(page)}`).click()
  await expect.poll(() => stars(page)).toBe(1)
  await page.waitForTimeout(3600)
  await expect(page.getByTestId('sum')).toHaveCount(1)
})
