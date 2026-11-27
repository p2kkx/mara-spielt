import { expect, test, type Page } from '@playwright/test'
import { expectInsideStage, leaveQuietly, openGame, stars } from './gamekit'

const main = (page: Page) => page.getByTestId('notes')
const open = (page: Page, level: number) => openGame(page, 'notes', level)
const NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'H', 'C']

test('level 1: tapping a note names it and lights the matching key', async ({ page }) => {
  await open(page, 1)
  await page.getByTestId('note-4').click()
  await expect(page.getByTestId('name')).toHaveText('G')
  await expect(page.getByTestId('key-4')).toHaveClass(/lit/)
  expect(await stars(page)).toBe(0)
})

test('level 1: tapping a key names it', async ({ page }) => {
  await open(page, 1)
  await page.getByTestId('key-6').click()
  await expect(page.getByTestId('name')).toHaveText('H')
})

test('the computer keys C D E F G A H play notes too', async ({ page }) => {
  await open(page, 1)
  await page.keyboard.press('h')
  await expect(page.getByTestId('name')).toHaveText('H')
  await page.keyboard.press('B') // not a German note name: ignored
  await expect(page.getByTestId('name')).toHaveText('H')
})

test('the piano has eight keys, named like the notes', async ({ page }) => {
  await open(page, 1)
  await expect(page.locator('[data-testid^="key-"]')).toHaveText(NAMES)
})

for (const level of [1, 4]) { // level 5 (the race) uses the same piano component
  test(`level ${level}: the black keys are hinted at between the white ones and take no clicks`, async ({ page }) => {
    await open(page, level)
    const black = page.locator('[data-testid^="black-"]')
    await expect(black).toHaveCount(5) // after C, D, F, G and A; none after E and H
    expect(await black.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.testid))).toEqual(['black-0', 'black-1', 'black-3', 'black-4', 'black-5'])
    for (const i of [0, 1, 3, 4, 5]) {
      const b = (await page.getByTestId(`black-${i}`).boundingBox())!
      const left = (await page.getByTestId(`key-${i}`).boundingBox())!
      const right = (await page.getByTestId(`key-${i + 1}`).boundingBox())!
      expect(b.x).toBeGreaterThan(left.x) // it sits on the join of two white keys
      expect(b.x + b.width).toBeLessThan(right.x + right.width)
      expect(b.y).toBeCloseTo(left.y, 0)
      expect(await page.getByTestId(`black-${i}`).evaluate((e) => getComputedStyle(e).pointerEvents)).toBe('none')
    }
  })
}

for (const level of [2, 3]) {
  test(`level ${level}: the right key gives one star`, async ({ page }) => {
    await open(page, level)
    const d = Number(await main(page).getAttribute('data-degree'))
    await page.getByTestId(`key-${d}`).click()
    await expect.poll(() => stars(page)).toBe(1)
    await page.waitForTimeout(400)
    expect(await stars(page)).toBe(1)
  })
  test(`level ${level}: the typed letter answers too`, async ({ page }) => {
    await open(page, level)
    const d = Number(await main(page).getAttribute('data-degree'))
    await page.keyboard.press(NAMES[d])
    await expect.poll(() => stars(page)).toBe(1)
  })
  test(`level ${level}: a wrong key gives a hint, no star, and the right key glows`, async ({ page }) => {
    await open(page, level)
    const d = Number(await main(page).getAttribute('data-degree'))
    const wrong = [0, 1, 2, 3, 4, 5, 6].find((k) => NAMES[k] !== NAMES[d])!
    await page.getByTestId(`key-${wrong}`).click()
    await expect(page.getByTestId(`key-${d}`)).toHaveClass(/glow/)
    expect(await stars(page)).toBe(0)
  })
}

test('level 4: playing the whole tune note by note gives one star', async ({ page }) => {
  await open(page, 4)
  const tune = await main(page).getAttribute('data-tune')
  expect(tune).toBeTruthy()
  for (let i = 0; i < 40; i++) {
    const next = await main(page).getAttribute('data-next')
    if (next === '' || next === null) break
    await page.getByTestId(`key-${next}`).click()
  }
  await expect.poll(() => stars(page)).toBe(1)
})

test('level 4: a wrong key keeps the tune where it is, no star, right key glows', async ({ page }) => {
  await open(page, 4)
  const next = Number(await main(page).getAttribute('data-next'))
  const wrong = [0, 1, 2, 3, 4, 5, 6].find((k) => NAMES[k] !== NAMES[next])!
  await page.getByTestId(`key-${wrong}`).click()
  await expect(page.getByTestId(`key-${next}`)).toHaveClass(/glow/)
  expect(Number(await main(page).getAttribute('data-next'))).toBe(next)
  expect(await stars(page)).toBe(0)
})

for (const level of [1, 2, 3, 4]) {
  test(`level ${level}: leaving mid-round causes no error`, async ({ page }) => leaveQuietly(page, 'notes', level))
  for (const [w, h] of [[1280, 720], [1920, 1080]]) {
    test(`level ${level}: inside the stage at ${w}x${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h })
      await open(page, level)
      await expectInsideStage(page, 'main button, main .stave')
    })
  }
}
