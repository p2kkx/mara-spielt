import { expect, test, type Page } from '@playwright/test'
import { createProfile } from './helpers'

const stars = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).profiles[0].stars as number)

async function openMemory(page: Page, level: number) {
  await createProfile(page, 'Mia')
  await page.goto(`?seed=1#/game/memory/${level}`)
  await expect(page.getByTestId('card-0')).toBeVisible()
}

/** Card indices grouped by pair id. */
async function pairs(page: Page): Promise<number[][]> {
  const n = await page.locator('[data-testid^="card-"]').count()
  const byPair = new Map<string, number[]>()
  for (let i = 0; i < n; i++) {
    const p = (await page.getByTestId(`card-${i}`).getAttribute('data-pair'))!
    byPair.set(p, [...(byPair.get(p) ?? []), i])
  }
  return [...byPair.values()]
}

const card = (page: Page, i: number) => page.getByTestId(`card-${i}`)

test('level 1 has four cards and announces the task as a caption', async ({ page }) => {
  await openMemory(page, 1)
  await expect(page.locator('[data-testid^="card-"]')).toHaveCount(4)
  await expect(page.getByTestId('caption')).toContainText('Paare')
})

test('two matching cards stay open and count as matched', async ({ page }) => {
  await openMemory(page, 1)
  const [a, b] = (await pairs(page))[0]
  await card(page, a).click()
  await expect(card(page, a)).toHaveAttribute('data-state', 'up')
  await card(page, b).click()
  await expect(card(page, a)).toHaveAttribute('data-state', 'matched')
  await expect(card(page, b)).toHaveAttribute('data-state', 'matched')
})

test('two different cards turn back over by themselves and cost nothing', async ({ page }) => {
  await openMemory(page, 1)
  const [p1, p2] = await pairs(page)
  await card(page, p1[0]).click()
  await card(page, p2[0]).click()
  await expect(card(page, p1[0])).toHaveAttribute('data-state', 'up')
  await expect(card(page, p1[0])).toHaveAttribute('data-state', 'down', { timeout: 3000 })
  await expect(card(page, p2[0])).toHaveAttribute('data-state', 'down')
  expect(await stars(page)).toBe(0)
})

test('a third card cannot be opened while a mismatch is showing', async ({ page }) => {
  await openMemory(page, 2)
  const [p1, p2, p3] = await pairs(page)
  await card(page, p1[0]).click()
  await card(page, p2[0]).click()
  await card(page, p3[0]).click()
  await expect(card(page, p3[0])).toHaveAttribute('data-state', 'down')
})

test('finishing a board gives exactly one star and a fresh board', async ({ page }) => {
  await openMemory(page, 1)
  for (const [a, b] of await pairs(page)) {
    await card(page, a).click()
    await card(page, b).click()
  }
  await expect.poll(() => stars(page)).toBe(1)
  await expect(card(page, 0)).toHaveAttribute('data-state', 'down', { timeout: 8000 })
  expect(await stars(page)).toBe(1)
})

test('leaving right after a mismatch causes no errors', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await openMemory(page, 1)
  const [p1, p2] = await pairs(page)
  await card(page, p1[0]).click()
  await card(page, p2[0]).click()
  await page.getByRole('button', { name: 'Zurück' }).click()
  await page.waitForTimeout(1800)
  expect(errors).toEqual([])
})

for (const [w, h] of [[1280, 720], [1920, 1080]]) {
  test(`all 24 cards of level 4 lie inside the stage at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await openMemory(page, 4)
    const stage = (await page.locator('.stage').boundingBox())!
    const n = await page.locator('[data-testid^="card-"]').count()
    expect(n).toBe(24)
    for (let i = 0; i < n; i++) {
      const b = (await card(page, i).boundingBox())!
      expect(b.x).toBeGreaterThanOrEqual(stage.x - 1)
      expect(b.y).toBeGreaterThanOrEqual(stage.y - 1)
      expect(b.x + b.width).toBeLessThanOrEqual(stage.x + stage.width + 1)
      expect(b.y + b.height).toBeLessThanOrEqual(stage.y + stage.height + 1)
    }
  })
}

test('level 6 pairs a big and a small letter, and clearing the board gives a star', async ({ page }) => {
  await openMemory(page, 6)
  await expect(page.locator('[data-testid^="card-"]')).toHaveCount(12)
  const all = await pairs(page)
  const [a, b] = all[0]
  await card(page, a).click()
  await card(page, b).click()
  const shown = [(await card(page, a).textContent())!.trim(), (await card(page, b).textContent())!.trim()].sort()
  expect(shown[0]).toBe(shown[1].toUpperCase())
  expect(shown[1]).toBe(shown[0].toLowerCase())
  for (const [x, y] of all.slice(1)) {
    await card(page, x).click()
    await card(page, y).click()
    await expect(card(page, y)).toHaveAttribute('data-state', 'matched')
  }
  await expect.poll(() => stars(page)).toBe(1)
})
