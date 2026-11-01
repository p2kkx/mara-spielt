import { expect, test, type Page } from '@playwright/test'
import { createProfile } from './helpers'

const stars = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).profiles[0].stars as number)

async function openShadow(page: Page, level: number) {
  await createProfile(page, 'Mia')
  await page.goto(`?seed=1#/game/shadow/${level}`)
  await expect(page.getByTestId('shadow')).toBeVisible()
}

const center = async (page: Page, id: string) => {
  const b = (await page.getByTestId(id).boundingBox())!
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
}

async function drag(page: Page, itemId: string, to: { x: number; y: number }) {
  const from = await center(page, itemId)
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 4 })
  await page.mouse.move(to.x, to.y, { steps: 4 })
  await page.mouse.up()
}

/** The slot (shadow) that belongs to item `id`. */
const slotOf = (page: Page, id: string) => page.locator(`[data-testid^="slot-"][data-item="${id}"]`)

test('level 1: two pictures, two shadows, and the task as a caption', async ({ page }) => {
  await openShadow(page, 1)
  await expect(page.locator('[data-testid^="item-"]')).toHaveCount(2)
  await expect(page.locator('[data-testid^="slot-"]')).toHaveCount(2)
  await expect(page.getByTestId('caption')).toContainText('Schatten')
})

test('a picture dropped on its own shadow stays there', async ({ page }) => {
  await openShadow(page, 1)
  await drag(page, 'item-0', await (async () => { const b = (await slotOf(page, '0').boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2 } })())
  await expect(page.getByTestId('item-0')).toHaveAttribute('data-placed', 'true')
})

test('a picture dropped on the wrong shadow goes back, without penalty', async ({ page }) => {
  await openShadow(page, 1)
  const start = await center(page, 'item-0')
  const wrong = (await slotOf(page, '1').boundingBox())!
  await drag(page, 'item-0', { x: wrong.x + wrong.width / 2, y: wrong.y + wrong.height / 2 })
  await expect(page.getByTestId('item-0')).toHaveAttribute('data-placed', 'false')
  await expect.poll(async () => Math.abs((await center(page, 'item-0')).x - start.x), { timeout: 3000 }).toBeLessThan(3)
  expect(await stars(page)).toBe(0)
})

test('matching all shadows gives exactly one star and a new round', async ({ page }) => {
  await openShadow(page, 1)
  for (const id of ['0', '1']) {
    const b = (await slotOf(page, id).boundingBox())!
    await drag(page, `item-${id}`, { x: b.x + b.width / 2, y: b.y + b.height / 2 })
  }
  await expect.poll(() => stars(page)).toBe(1)
  await expect(page.getByTestId('item-0')).toHaveAttribute('data-placed', 'false', { timeout: 8000 })
  expect(await stars(page)).toBe(1)
})

for (const [w, h] of [[1280, 720], [1920, 1080]]) {
  test(`five pictures and shadows lie inside the stage at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await openShadow(page, 3)
    const stage = (await page.locator('.stage').boundingBox())!
    expect(await page.locator('[data-testid^="item-"]').count()).toBe(5)
    for (const loc of [...(await page.locator('[data-testid^="item-"]').all()), ...(await page.locator('[data-testid^="slot-"]').all())]) {
      const b = (await loc.boundingBox())!
      expect(b.x).toBeGreaterThanOrEqual(stage.x - 1)
      expect(b.x + b.width).toBeLessThanOrEqual(stage.x + stage.width + 1)
      expect(b.y + b.height).toBeLessThanOrEqual(stage.y + stage.height + 1)
    }
  })
}

test('a second pointer does not take over a running drag', async ({ page }) => {
  await openShadow(page, 2)
  const a = (await page.getByTestId('item-0').boundingBox())!
  await page.mouse.move(a.x + 20, a.y + 20)
  await page.mouse.down()
  await page.getByTestId('item-1').dispatchEvent('pointerdown', { pointerId: 99, button: 0, clientX: 10, clientY: 10 })
  await expect(page.getByTestId('item-1')).not.toHaveClass(/dragging/)
  await page.mouse.up()
})
