import { expect, test, type Page } from '@playwright/test'
import { createProfile } from './helpers'

const stars = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).profiles[0].stars as number)

async function open(page: Page, level: number) {
  await createProfile(page, 'Mia')
  await page.goto(`?seed=1#/game/mouse/${level}`)
  await expect(page.getByTestId('mouse')).toBeVisible()
}

test('level 1: the left button removes a star, the right button only gives a hint', async ({ page }) => {
  await open(page, 1)
  await expect(page.locator('[data-testid^="target-"]')).toHaveCount(5)
  await page.getByTestId('target-0').click({ button: 'right' })
  await expect(page.locator('[data-testid^="target-"]')).toHaveCount(5)
  await expect(page.getByTestId('caption')).toContainText('linke Taste')
  await expect(page.getByTestId('mouse-left')).toHaveClass(/glow/)
  await page.getByTestId('target-0').click()
  await expect(page.locator('[data-testid^="target-"]')).toHaveCount(4)
  expect(await stars(page)).toBe(0)
})

test('level 2: all five with the right button give one star', async ({ page }) => {
  await open(page, 2)
  for (let i = 0; i < 5; i++) await page.locator('[data-testid^="target-"]').first().click({ button: 'right' })
  await expect.poll(() => stars(page)).toBe(1)
})

test('level 3: blue wants left, orange wants right', async ({ page }) => {
  await open(page, 3)
  for (let i = 0; i < 5; i++) {
    const t = page.locator('[data-testid^="target-"]').first()
    await t.click({ button: (await t.getAttribute('data-button')) === 'left' ? 'left' : 'right' })
  }
  await expect.poll(() => stars(page)).toBe(1)
})

test('level 4: the wheel moves the ball to the star', async ({ page }) => {
  await open(page, 4)
  const main = page.getByTestId('mouse')
  await page.mouse.move(400, 500)
  for (let i = 0; i < 12 && (await main.getAttribute('data-ball')) !== (await main.getAttribute('data-goal')); i++) {
    const dir = Number(await main.getAttribute('data-goal')) > Number(await main.getAttribute('data-ball')) ? 100 : -100
    await page.mouse.wheel(0, dir)
    await page.waitForTimeout(80)
  }
  await expect.poll(() => stars(page)).toBe(1)
})
