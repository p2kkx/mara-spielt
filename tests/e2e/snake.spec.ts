import { expect, test, type Page } from '@playwright/test'
import { createProfile } from './helpers'

const stars = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).profiles[0].stars as number)

const head = async (page: Page) => (await page.getByTestId('snake').getAttribute('data-head'))!.split(',').map(Number)
const apple = async (page: Page) => (await page.getByTestId('snake').getAttribute('data-apple'))!.split(',').map(Number)

test('level 1: the snake only moves with a key press, eats an apple and grows, then a star', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1&apples=1#/game/snake/1')
  await expect(page.getByTestId('snake')).toHaveAttribute('data-snake', 'manual')
  await expect(page.getByTestId('caption')).toContainText('Äpfel')
  const [x0, y0] = await head(page)
  await page.waitForTimeout(1600)
  expect(await head(page)).toEqual([x0, y0]) // it never moves by itself
  const [ax, ay] = await apple(page)
  for (let i = 0; i < Math.abs(ax - x0); i++) await page.keyboard.press(ax > x0 ? 'ArrowRight' : 'ArrowLeft')
  for (let i = 0; i < Math.abs(ay - y0); i++) await page.keyboard.press(ay > y0 ? 'ArrowDown' : 'ArrowUp')
  await expect.poll(() => stars(page)).toBe(1)
})

test('level 1: a wall stops the snake without any penalty and it can turn away', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1&apples=5#/game/snake/1')
  for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowUp')
  expect((await head(page))[1]).toBe(0)
  expect(await stars(page)).toBe(0)
  await page.keyboard.press('ArrowRight')
  expect((await head(page))[0]).toBeGreaterThan(2)
})

test('level 2: the snake starts standing still, creeps once an arrow was pressed and turns away from the wall', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1&apples=5&snakeMs=120#/game/snake/2')
  await expect(page.getByTestId('snake')).toHaveAttribute('data-snake', 'auto')
  await expect(page.getByTestId('caption')).toContainText('langsam')
  const [x0, y0] = await head(page)
  await page.waitForTimeout(700)
  expect(await head(page)).toEqual([x0, y0])
  await page.keyboard.press('ArrowUp')
  await expect.poll(async () => (await head(page))[1], { timeout: 4000 }).toBe(0)
  // at the wall it turns by itself and creeps on along it
  await expect.poll(async () => (await head(page))[0], { timeout: 4000 }).not.toBe(x0)
  expect((await head(page))[1]).toBe(0)
  expect(await stars(page)).toBe(0)
})

test('the real speed of level 2 is slow: one step takes over a second', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1#/game/snake/2')
  const [, y0] = await head(page)
  await page.keyboard.press('ArrowUp')
  await page.waitForTimeout(500)
  expect((await head(page))[1]).toBe(y0)
  await expect.poll(async () => (await head(page))[1], { timeout: 2500 }).toBe(y0 - 1)
})

test('level 1 never ends by itself: a star every few apples, the same snake keeps growing', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1&apples=1#/game/snake/1')
  const main = page.getByTestId('snake')
  const eat = async () => {
    const [x0, y0] = await head(page)
    const [ax, ay] = await apple(page)
    // a short snake: first the column, then the row; walls of length 2-3 do not get in the way
    for (let i = 0; i < Math.abs(ay - y0); i++) await page.keyboard.press(ay > y0 ? 'ArrowDown' : 'ArrowUp')
    for (let i = 0; i < Math.abs(ax - x0); i++) await page.keyboard.press(ax > x0 ? 'ArrowRight' : 'ArrowLeft')
  }
  await eat()
  await expect.poll(() => stars(page)).toBe(1)
  await expect(page.locator('.wrap')).toHaveCount(0) // no win animation over the running snake
  await expect(main).toHaveAttribute('data-length', '2') // not started over
  await eat()
  await expect.poll(() => stars(page)).toBe(2)
  await expect(main).toHaveAttribute('data-length', '3')
  for (let i = 0; i < 14; i++) await page.keyboard.press('ArrowUp') // into the wall: it just stops
  await expect(main).toHaveAttribute('data-crashed', 'false')
  await expect(main).toHaveAttribute('data-length', '3')
})

test('the snake looks like a snake: a head with eyes and a body of segments', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1#/game/snake/1')
  await expect(page.locator('.head .eye')).toHaveCount(2)
  // before the first apple it is one segment, and still its head turns the way it goes
  await page.keyboard.press('ArrowUp')
  await expect(page.getByTestId('vehicle')).toHaveAttribute('style', /rotate\(-90deg\)/)
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByTestId('vehicle')).toHaveAttribute('style', /rotate\(180deg\)/)
})

