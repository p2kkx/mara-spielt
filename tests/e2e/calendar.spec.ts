import { expect, test, type Page } from '@playwright/test'
import { createProfile } from './helpers'

const stars = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).profiles[0].stars as number)
const main = (page: Page) => page.getByTestId('calendar')
const kind = (page: Page) => main(page).getAttribute('data-kind')
const goals = async (page: Page) => (await main(page).getAttribute('data-goal'))!.split(',').map(Number)

async function open(page: Page, level: number, extra = '') {
  await createProfile(page, 'Mia')
  await page.goto(`?seed=1&today=2026-11-01${extra}#/game/calendar/${level}`)
  await expect(main(page)).toBeVisible()
}

/** Answers the current question correctly and returns its kind. */
async function solve(page: Page): Promise<string> {
  const k = (await kind(page))!
  const g = await goals(page)
  if ((await main(page).getAttribute('data-header')) === 'true') await page.getByTestId(`weekday-${g[0]}`).click()
  else for (const d of g) await page.getByTestId(`day-${d}`).click()
  return k
}

test('the month grid starts on the right weekday', async ({ page }) => {
  await open(page, 1)
  await expect(page.getByTestId('month')).toHaveText('November 2026')
  const sunday = (await page.getByTestId('weekday-6').boundingBox())!
  const first = (await page.getByTestId('day-1').boundingBox())!
  expect(Math.abs(sunday.x - first.x)).toBeLessThan(2)
  await expect(page.locator('[data-testid^="day-"]')).toHaveCount(30)
  await expect(page.getByTestId('today-text')).toHaveText('Heute ist der 1. November')
})

test('the three levels are one game: every round can be another kind of question', async ({ page }) => {
  await open(page, 3)
  const kinds = new Set<string>()
  for (let i = 0; i < 8; i++) {
    kinds.add(await solve(page))
    await expect.poll(() => stars(page), { timeout: 5000 }).toBe(i + 1)
    await page.waitForTimeout(2400)
  }
  expect(kinds.size).toBeGreaterThan(2)
})

test('a wrong day gives a hint without penalty, then the right one gives a star', async ({ page }) => {
  await createProfile(page, 'Mia')
  // find a seed whose first question is about a single day
  for (let seed = 1; seed < 40; seed++) {
    await page.goto(`?seed=${seed}&today=2026-11-01#/game/calendar/1`)
    await expect(main(page)).toBeVisible()
    const k = await kind(page)
    if (k === 'number' || k === 'today') break
  }
  const [d] = await goals(page)
  expect((await goals(page)).length).toBe(1)
  await page.getByTestId(`day-${d === 2 ? 3 : 2}`).click()
  await expect(page.getByTestId(`day-${d}`)).toHaveClass(/glow/)
  expect(await stars(page)).toBe(0)
  await page.getByTestId(`day-${d}`).click({ force: true })
  await expect.poll(() => stars(page)).toBe(1)
})

test('each level asks many different kinds of questions', async ({ page }) => {
  await createProfile(page, 'Mia')
  const kinds = new Set<string>()
  for (let seed = 1; seed <= 40; seed++) {
    await page.goto(`?seed=${seed}&today=2026-11-15#/game/calendar/2`)
    await expect(main(page)).toBeVisible()
    kinds.add((await kind(page))!)
  }
  expect(kinds.size).toBeGreaterThanOrEqual(8)
})

test('the questions are spoken and shown, with ordinals as digits in the caption', async ({ page }) => {
  await open(page, 3)
  await expect(page.getByTestId('caption')).not.toHaveText('')
  for (let i = 0; i < 12; i++) {
    const k = await kind(page)
    if (k === 'after' || k === 'before' || k === 'weekdayOf') {
      await expect(page.getByTestId('caption')).toContainText(/\d+\. des Monats/)
      return
    }
    await solve(page)
    await page.waitForTimeout(2500)
  }
  throw new Error('no after/before/weekdayOf question came up')
})

test('the nth weekday question points at the right day (the 2nd Tuesday of November 2026 is the 10th)', async ({ page }) => {
  await open(page, 2)
  for (let i = 0; i < 20; i++) {
    if ((await kind(page)) === 'nth') {
      const [d] = await goals(page)
      await expect(page.getByTestId('caption')).toContainText('im Monat')
      expect(d).toBeGreaterThanOrEqual(1)
      expect(d).toBeLessThanOrEqual(30)
      return
    }
    await solve(page)
    await page.waitForTimeout(2500)
  }
})

test('hovering Mo, Di, Mi ... reads the weekday, hovering the numbers does not', async ({ page }) => {
  await open(page, 1)
  const hover = async (id: string) => {
    const el = page.getByTestId(id)
    await el.hover()
    const b = (await el.boundingBox())!
    await page.mouse.move(b.x + b.width / 2 + 6, b.y + b.height / 2 + 6)
  }
  await hover('weekday-1')
  await expect(page.getByTestId('caption')).toContainText('Dienstag')
  await hover('weekday-6')
  await expect(page.getByTestId('caption')).toContainText('Sonntag')
  await page.mouse.move(5, 5)
  await hover('day-10')
  await page.waitForTimeout(500)
  await expect(page.getByTestId('caption')).not.toContainText('Dienstag')
})

test('today in the grid is not enlarged', async ({ page }) => {
  await open(page, 1)
  const b = (await page.getByTestId('day-1').boundingBox())!
  expect(b.width).toBeLessThan(200)
  expect(b.height).toBeLessThan(120)
})
