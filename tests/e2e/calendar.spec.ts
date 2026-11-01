import { expect, test, type Page } from '@playwright/test'
import { createProfile } from './helpers'

const stars = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).profiles[0].stars as number)
const goal = (page: Page) => page.getByTestId('calendar').getAttribute('data-goal')

async function open(page: Page, level: number) {
  await createProfile(page, 'Mia')
  await page.goto(`?seed=1&today=2026-11-01#/game/calendar/${level}`)
  await expect(page.getByTestId('calendar')).toBeVisible()
}

test('the month grid starts on the right weekday', async ({ page }) => {
  await open(page, 1)
  await expect(page.getByTestId('month')).toHaveText('November 2026')
  const sunday = (await page.getByTestId('weekday-6').boundingBox())!
  const first = (await page.getByTestId('day-1').boundingBox())!
  expect(Math.abs(sunday.x - first.x)).toBeLessThan(2)
  await expect(page.locator('[data-testid^="day-"]')).toHaveCount(30)
})

test('level 1: finding the spoken number gives a star, a wrong day gives a hint', async ({ page }) => {
  await open(page, 1)
  const n = Number((await goal(page))!)
  await expect(page.getByTestId('caption')).toContainText(`Tippe auf die ${n}.`)
  await page.getByTestId(`day-${n === 1 ? 2 : 1}`).click()
  await expect(page.getByTestId(`day-${n}`)).toHaveClass(/glow/)
  expect(await stars(page)).toBe(0)
  await page.getByTestId(`day-${n}`).click({ force: true })
  await expect.poll(() => stars(page)).toBe(1)
})

test('level 2: today is the 1st and shown in words', async ({ page }) => {
  await open(page, 2)
  await expect(page.getByTestId('today-text')).toHaveText('Heute ist der 1. November')
  await page.getByTestId('day-1').click()
  await expect.poll(() => stars(page)).toBe(1)
})

test('level 3: all days of the weekday must be tapped', async ({ page }) => {
  await open(page, 3)
  const col = Number((await goal(page))!)
  const days: number[] = []
  for (let d = 1; d <= 30; d++) if (((new Date(2026, 10, d).getDay() + 6) % 7) === col) days.push(d)
  const wrong = [1, 2, 3, 4, 5, 6, 7].find((d) => !days.includes(d))!
  await page.getByTestId(`day-${wrong}`).click()
  await expect(page.getByTestId(`weekday-${col}`)).toHaveClass(/glow/)
  for (const d of days.slice(0, -1)) await page.getByTestId(`day-${d}`).click()
  expect(await stars(page)).toBe(0)
  await page.getByTestId(`day-${days.at(-1)}`).click()
  await expect.poll(() => stars(page)).toBe(1)
})
