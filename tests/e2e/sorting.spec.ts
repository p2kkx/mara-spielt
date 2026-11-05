import { expect, test, type Page } from '@playwright/test'
import { dragTo, expectInsideStage, leaveQuietly, openGame, stars } from './gamekit'

const open = (page: Page, level: number) => openGame(page, 'sorting', level)
const items = (page: Page) => page.locator('[data-testid^="item-"]')

async function boxes(page: Page): Promise<string[]> {
  return page.locator('[data-testid^="box-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!.slice(4)))
}
async function solve(page: Page) {
  const n = await items(page).count()
  for (let i = 0; i < n; i++) {
    const it = items(page).nth(i)
    const box = await it.getAttribute('data-box')
    await dragTo(page, it, page.getByTestId(`box-${box}`))
  }
}

for (const level of [1, 2, 3, 4, 5]) {
  test(`level ${level}: the task is spoken and shown`, async ({ page }) => {
    await open(page, level)
    await expect(page.getByTestId('caption')).toContainText('Sortiere')
    const n = await items(page).count()
    expect(n).toBeGreaterThanOrEqual(6)
    expect(n).toBeLessThanOrEqual(9)
  })
  test(`level ${level}: sorting everything correctly gives exactly one star`, async ({ page }) => {
    await open(page, level)
    await solve(page)
    await expect.poll(() => stars(page)).toBe(1)
  })
  test(`level ${level}: a wrong box sends the thing back, glows the right box, no star`, async ({ page }) => {
    await open(page, level)
    const it = items(page).first()
    const right = (await it.getAttribute('data-box'))!
    const wrong = (await boxes(page)).find((b) => b !== right)!
    await dragTo(page, it, page.getByTestId(`box-${wrong}`))
    await expect(it).toHaveAttribute('data-placed', 'false')
    await expect(page.getByTestId(`box-${right}`)).toHaveClass(/glow/)
    expect(await stars(page)).toBe(0)
  })
  test(`level ${level}: leaving mid-round causes no error`, async ({ page }) => leaveQuietly(page, 'sorting', level))
  for (const [w, h] of [[1280, 720], [1920, 1080]]) {
    test(`level ${level}: inside the stage at ${w}x${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h })
      await open(page, level)
      await page.waitForTimeout(400)
      await expectInsideStage(page, 'main [data-testid^="item-"], main [data-testid^="box-"]')
    })
  }
}

test('a second pointer does not take over a running drag', async ({ page }) => {
  await open(page, 1)
  const a = items(page).nth(0)
  const b = items(page).nth(1)
  const ca = (await a.boundingBox())!
  await page.mouse.move(ca.x + 20, ca.y + 20)
  await page.mouse.down()
  await b.dispatchEvent('pointerdown', { pointerId: 99, button: 0, clientX: 10, clientY: 10, isPrimary: false })
  await expect(b).not.toHaveClass(/dragging/)
  await page.mouse.up()
})
