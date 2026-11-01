import { expect, test, type Page } from '@playwright/test'
import { dragTo, expectInsideStage, leaveQuietly, openGame, stars } from './gamekit'

const main = (page: Page) => page.getByTestId('stacking')
const open = (page: Page, level: number) => openGame(page, 'stacking', level)
const items = (page: Page) => page.locator('[data-testid^="item-"]')

async function ids(page: Page): Promise<string[]> {
  return items(page).evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!.slice(5)))
}

async function solve(page: Page, level: number) {
  if (level === 1) for (const id of await ids(page)) await dragTo(page, page.getByTestId(`item-${id}`), page.getByTestId('drop'))
  else if (level === 2) for (const s of (await ids(page)).map(Number).sort((a, b) => b - a)) await dragTo(page, page.getByTestId(`item-${s}`), page.getByTestId('drop'))
  else if (level === 3) for (const id of await ids(page)) {
    const k = await page.getByTestId(`item-${id}`).getAttribute('data-slot')
    await dragTo(page, page.getByTestId(`item-${id}`), page.getByTestId(`slot-${k}`))
  } else for (const c of (await main(page).getAttribute('data-next'))!.split(',')) await page.getByTestId(`color-${c}`).click()
}

for (const level of [1, 2, 3, 4]) {
  test(`level ${level}: the task is spoken and shown`, async ({ page }) => {
    await open(page, level)
    await expect(page.getByTestId('caption')).not.toHaveText('')
  })
  test(`level ${level}: a finished round gives exactly one star`, async ({ page }) => {
    await open(page, level)
    await solve(page, level)
    await expect.poll(() => stars(page)).toBe(1)
    await page.waitForTimeout(500)
    expect(await stars(page)).toBe(1)
  })
  test(`level ${level}: leaving mid-round causes no error`, async ({ page }) => leaveQuietly(page, 'stacking', level))
  for (const [w, h] of [[1280, 720], [1920, 1080]]) {
    test(`level ${level}: inside the stage at ${w}x${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h })
      await open(page, level)
      await page.waitForTimeout(400)
      await expectInsideStage(page, 'main [data-testid^="item-"], main [data-testid^="slot-"], main [data-testid^="color-"]')
    })
  }
}

test('tower: blocks go in any order and the tower grows', async ({ page }) => {
  await open(page, 1)
  const all = await ids(page)
  await dragTo(page, page.getByTestId(`item-${all[1]}`), page.getByTestId('drop'))
  await expect(page.getByTestId(`item-${all[1]}`)).toHaveAttribute('data-placed', 'true')
  expect(await stars(page)).toBe(0)
})

test('rings: a ring that is not the largest slides back, the right ring glows, no star', async ({ page }) => {
  await open(page, 2)
  const sizes = (await ids(page)).map(Number).sort((a, b) => a - b)
  await dragTo(page, page.getByTestId(`item-${sizes[0]}`), page.getByTestId('drop'))
  await expect(page.getByTestId(`item-${sizes[0]}`)).toHaveAttribute('data-placed', 'false')
  await expect(page.getByTestId(`item-${sizes.at(-1)}`)).toHaveClass(/glow/)
  expect(await stars(page)).toBe(0)
})

test('line: a thing in the wrong slot goes back and the right slot glows', async ({ page }) => {
  await open(page, 3)
  const id = (await ids(page))[0]
  const k = Number(await page.getByTestId(`item-${id}`).getAttribute('data-slot'))
  await dragTo(page, page.getByTestId(`item-${id}`), page.getByTestId(`slot-${k === 0 ? 1 : 0}`))
  await expect(page.getByTestId(`item-${id}`)).toHaveAttribute('data-placed', 'false')
  await expect(page.getByTestId(`slot-${k}`)).toHaveClass(/glow/)
  expect(await stars(page)).toBe(0)
})

test('pattern: a wrong colour gives a hint, no star, and the right colour glows', async ({ page }) => {
  await open(page, 4)
  const [right] = (await main(page).getAttribute('data-next'))!.split(',')
  const wrong = ['red', 'blue', 'yellow', 'green'].find((c) => c !== right)!
  await page.getByTestId(`color-${wrong}`).click()
  await expect(page.getByTestId(`color-${right}`)).toHaveClass(/glow/)
  expect(await stars(page)).toBe(0)
})
