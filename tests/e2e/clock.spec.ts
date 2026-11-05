import { expect, test, type Page } from '@playwright/test'
import { createProfile } from './helpers'

const stars = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).profiles[0].stars as number)
const attr = (page: Page, name: string) => page.getByTestId('clock').getAttribute(name)

async function open(page: Page, level: number) {
  await createProfile(page, 'Mia')
  await page.goto(`?seed=1#/game/clock/${level}`)
  await expect(page.getByTestId('clock')).toBeVisible()
}

/** Turn the short hand with the right arrow until the digital clock shows the hour of the target. */
async function setHour(page: Page, target: string) {
  const hour = target.split(':')[0]
  for (let i = 0; i < 12 && (await attr(page, 'data-time'))!.split(':')[0] !== hour; i++) await page.keyboard.press('ArrowRight')
}

test('level 1: the target is shown and spoken, a wrong hour gives a hint without penalty', async ({ page }) => {
  await open(page, 1)
  await expect(page.getByTestId('caption')).toContainText('Stell die Uhr auf')
  await expect(page.getByTestId('digital-target')).toHaveText((await attr(page, 'data-target'))!)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('caption')).toContainText('Der kurze Zeiger')
  expect(await stars(page)).toBe(0)
})

test('level 1: turning the short hand with the arrow keys to the hour gives a star', async ({ page }) => {
  await open(page, 1)
  await setHour(page, (await attr(page, 'data-target'))!)
  await expect.poll(() => stars(page), { timeout: 5000 }).toBe(1)
})

test('level 1: dragging the short hand to the hour gives a star', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1000 })
  await open(page, 1)
  const stage = (await page.locator('.stage').boundingBox())!
  const hour = Number((await attr(page, 'data-target'))!.split(':')[0])
  const now = Number((await attr(page, 'data-time'))!.split(':')[0])
  const tip = (h: number, len: number) => ({ x: stage.x + 620 + len * Math.sin((h * Math.PI) / 6), y: stage.y + 570 - len * Math.cos((h * Math.PI) / 6) })
  const from = tip(now, 190)
  const to = tip(hour, 250)
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(to.x, to.y, { steps: 8 })
  await page.mouse.up()
  await expect.poll(() => stars(page), { timeout: 5000 }).toBe(1)
})

test('level 2: both hands are needed for half hours', async ({ page }) => {
  await open(page, 2)
  await expect(page.getByTestId('hand-minute')).toBeVisible()
  const target = (await attr(page, 'data-target'))!
  await setHour(page, target)
  if (target.endsWith(':30')) {
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowRight')
  }
  await page.keyboard.press('Enter')
  await expect.poll(() => stars(page), { timeout: 5000 }).toBe(1)
})

test('the dial also shows 13..24 and level 4 gives the 24-hour tip after a wrong hour', async ({ page }) => {
  await open(page, 4)
  await expect(page.getByTestId('day-number')).toHaveCount(12)
  const solve = async () => {
    const target = (await attr(page, 'data-target'))!
    const [h, m] = target.split(':').map(Number)
    for (let i = 0; i < 12 && Number((await attr(page, 'data-time'))!.split(':')[0]) !== ((h - 1) % 12) + 1; i++) await page.keyboard.press('ArrowRight')
    if (m === 30) {
      await page.keyboard.press('ArrowUp')
      await page.keyboard.press('ArrowRight')
    }
    await page.keyboard.press('Enter')
  }
  // solve morning targets until an afternoon one comes up
  for (let i = 0; i < 12 && Number((await attr(page, 'data-target'))!.split(':')[0]) <= 12; i++) {
    const before = await stars(page)
    await solve()
    await expect.poll(() => stars(page), { timeout: 5000 }).toBe(before + 1)
    await expect(page.getByTestId('clock')).not.toHaveAttribute('data-time', /^$/)
    await page.waitForTimeout(2600)
  }
  const target = (await attr(page, 'data-target'))!
  const h = Number(target.split(':')[0])
  expect(h).toBeGreaterThan(12)
  await expect(page.getByTestId('caption')).toContainText('Uhr')
  await page.keyboard.press('ArrowRight') // the hour is wrong now
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('caption')).toContainText('Das ist')
  const stars0 = await stars(page)
  await solve()
  await expect.poll(() => stars(page), { timeout: 5000 }).toBe(stars0 + 1)
})
