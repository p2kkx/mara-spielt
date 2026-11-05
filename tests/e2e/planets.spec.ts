import { expect, test, type Page } from '@playwright/test'
import { dragTo, expectInsideStage, leaveQuietly, openGame, stars } from './gamekit'

const main = (page: Page) => page.getByTestId('planets')
const open = (page: Page, level: number) => openGame(page, 'planets', level)
const answer = async (page: Page) => (await main(page).getAttribute('data-answer'))!
const loose = (page: Page) => page.locator('div[data-testid^="planet-"]')
const ids = (page: Page) => loose(page).evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!.slice(7)))

async function solve(page: Page, level: number) {
  if (level === 2 || (level === 4 && (await main(page).getAttribute('data-answer'))!.indexOf(',') < 0)) {
    await page.getByTestId(`planet-${await answer(page)}`).click()
  } else if (level === 3) {
    for (const id of await ids(page)) await dragTo(page, page.getByTestId(`planet-${id}`), page.getByTestId(`lane-${await page.getByTestId(`planet-${id}`).getAttribute('data-lane')}`))
  } else {
    for (const id of await ids(page)) await dragTo(page, page.getByTestId(`planet-${id}`), page.getByTestId(`slot-${await page.getByTestId(`planet-${id}`).getAttribute('data-slot')}`))
  }
}

test('level 1: tapping a planet says its name and a fact, a second tap another fact', async ({ page }) => {
  await open(page, 1)
  await page.getByTestId('planet-mars').click()
  await expect(page.getByTestId('caption')).toContainText('Der Mars ist rot')
  await page.getByTestId('planet-mars').click()
  await expect(page.getByTestId('caption')).toContainText('Der Mars hat zwei kleine Monde')
  await page.getByTestId('planet-sun').click()
  await expect(page.getByTestId('caption')).toContainText('Die Sonne ist ein heißer Stern')
  expect(await stars(page)).toBe(0)
})

test('level 1 shows eight planets from the sun outwards', async ({ page }) => {
  await open(page, 1)
  const order = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']
  let last = 0
  for (const id of order) {
    const b = (await page.getByTestId(`planet-${id}`).boundingBox())!
    expect(b.x).toBeGreaterThan(last)
    last = b.x
  }
})

for (const level of [2, 3, 4]) {
  test(`level ${level}: a finished round gives exactly one star`, async ({ page }) => {
    await open(page, level)
    await solve(page, level)
    await expect.poll(() => stars(page)).toBe(1)
    await page.waitForTimeout(400)
    expect(await stars(page)).toBe(1)
  })
}
test('level 4 order task: a finished round gives a star', async ({ page }) => {
  await openGame(page, 'planets', 4)
  for (let i = 0; i < 12; i++) {
    if ((await answer(page)).includes(',')) break
    await solve(page, 4)
    await page.waitForTimeout(3300)
  }
  expect((await answer(page)).includes(',')).toBe(true)
  const before = await stars(page)
  await solve(page, 4)
  await expect.poll(() => stars(page)).toBe(before + 1)
})

for (const level of [1, 2, 3, 4]) {
  test(`level ${level}: leaving mid-round causes no error`, async ({ page }) => leaveQuietly(page, 'planets', level))
  for (const [w, h] of [[1280, 720], [1920, 1080]]) {
    test(`level ${level}: inside the stage at ${w}x${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h })
      await open(page, level)
      await page.waitForTimeout(500)
      await expectInsideStage(page, 'main button, main div[data-testid^="planet-"], main [data-testid^="lane-"], main [data-testid^="slot-"]')
    })
  }
}

test('level 2: a wrong planet gives a hint, no star, and the right one glows', async ({ page }) => {
  await open(page, 2)
  const t = await answer(page)
  const other = (await page.locator('button[data-testid^="planet-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!.slice(7)))).find((i) => i !== t)!
  await page.getByTestId(`planet-${other}`).click()
  await expect(page.getByTestId(`planet-${t}`)).toHaveClass(/glow/)
  expect(await stars(page)).toBe(0)
})

test('level 3: a planet on the wrong orbit flies back and the right orbit glows', async ({ page }) => {
  await open(page, 3)
  const id = (await ids(page))[0]
  const lane = Number(await page.getByTestId(`planet-${id}`).getAttribute('data-lane'))
  await dragTo(page, page.getByTestId(`planet-${id}`), page.getByTestId(`lane-${lane === 0 ? 1 : 0}`))
  await expect(page.getByTestId(`planet-${id}`)).toHaveAttribute('data-placed', 'false')
  await expect(page.getByTestId(`lane-${lane}`)).toHaveClass(/glow/)
  expect(await stars(page)).toBe(0)
})
