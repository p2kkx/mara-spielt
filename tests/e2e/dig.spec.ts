import { expect, test, type Page } from '@playwright/test'
import { createProfile } from './helpers'

const stars = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).profiles[0].stars as number)

async function openDig(page: Page, level: number) {
  await createProfile(page, 'Mia')
  await page.goto(`?seed=1#/game/dig/${level}`)
  await expect(page.getByTestId('dig')).toBeVisible()
}

const num = async (page: Page, attr: string) => Number(await page.getByTestId('dig').getAttribute(attr))
const KEY: Record<string, string> = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }

test('level 1: only the right arrow glows and works, other arrows get a gentle hint', async ({ page }) => {
  await openDig(page, 1)
  await expect(page.getByTestId('caption')).toContainText('Zielflagge')
  await expect(page.getByTestId('pad-right')).toHaveClass(/glow/)
  await expect(page.getByTestId('pad-down')).not.toHaveClass(/glow/)
  const x = await num(page, 'data-x')
  const y = await num(page, 'data-y')
  await page.keyboard.press('ArrowDown')
  await expect(page.getByTestId('caption')).toContainText('Pfeiltaste')
  expect(await num(page, 'data-y')).toBe(y)
  expect(await num(page, 'data-x')).toBe(x)
  await page.keyboard.press('ArrowRight')
  await expect.poll(() => num(page, 'data-x')).toBe(x + 1)
})

test('following the solution reaches the flag: one star and a new maze', async ({ page }) => {
  await openDig(page, 2)
  const solution = (await page.getByTestId('dig').getAttribute('data-solution'))!.split(',')
  const maze = await page.getByTestId('dig').getAttribute('data-maze')
  for (const d of solution) { await page.keyboard.press(KEY[d]); await page.waitForTimeout(40) }
  await expect.poll(() => stars(page)).toBe(1)
  await expect(page.getByTestId('dig')).not.toHaveAttribute('data-maze', maze!, { timeout: 8000 })
})

test('level 3: walking into a wall or the border bumps without a penalty', async ({ page }) => {
  await openDig(page, 3)
  const [x, y] = [await num(page, 'data-x'), await num(page, 'data-y')]
  const blocked = ((await page.getByTestId('dig').getAttribute('data-blocked')) ?? '').split(',').filter(Boolean)
  expect(blocked.length).toBeGreaterThan(0) // every start has a stone or the border next to it
  await page.keyboard.press(KEY[blocked[0]])
  await expect.poll(() => num(page, 'data-bumps')).toBe(1)
  expect(await num(page, 'data-x')).toBe(x)
  expect(await num(page, 'data-y')).toBe(y)
  expect(await stars(page)).toBe(0)
})

test('holding an arrow key moves only one cell', async ({ page }) => {
  await openDig(page, 1)
  const x = await num(page, 'data-x')
  for (let i = 0; i < 6; i++) await page.keyboard.down('ArrowRight')
  await page.keyboard.up('ArrowRight')
  await page.waitForTimeout(300)
  expect(await num(page, 'data-x')).toBe(x + 1)
})

test('the on-screen arrows work with the mouse too', async ({ page }) => {
  await openDig(page, 1)
  const x = await num(page, 'data-x')
  const b = (await page.getByTestId('pad-right').boundingBox())! // the glowing arrow pulses, so click its centre directly
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2)
  await expect.poll(() => num(page, 'data-x')).toBe(x + 1)
})

for (const [w, h] of [[1280, 720], [1920, 1080]]) {
  test(`maze and arrow pad lie inside the stage at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await openDig(page, 3)
    const stage = (await page.locator('.stage').boundingBox())!
    for (const id of ['maze', 'pad-up', 'pad-left', 'pad-down', 'pad-right']) {
      const b = (await page.getByTestId(id).boundingBox())!
      expect(b.x, id).toBeGreaterThanOrEqual(stage.x - 1)
      expect(b.x + b.width, id).toBeLessThanOrEqual(stage.x + stage.width + 1)
      expect(b.y + b.height, id).toBeLessThanOrEqual(stage.y + stage.height + 1)
    }
  })
}

test('Tab and Enter do not leave the game through the back button', async ({ page }) => {
  await openDig(page, 1)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Space')
  await expect(page.getByTestId('dig')).toBeVisible()
  expect(page.url()).toContain('/game/dig/1')
})
