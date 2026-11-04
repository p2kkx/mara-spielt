import { expect, test, type Page } from '@playwright/test'
import { createProfile } from './helpers'

const stars = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).profiles[0].stars as number)

async function openNumbers(page: Page, level: number) {
  await createProfile(page, 'Mia')
  await page.goto(`?seed=1#/game/numbers/${level}`)
  await expect(page.getByTestId('numbers')).toBeVisible()
}

const target = (page: Page) => page.getByTestId('numbers').getAttribute('data-target')

test('level 2: the shown number is found with the matching key', async ({ page }) => {
  await openNumbers(page, 2)
  const t = (await target(page))!
  await expect(page.getByTestId('big-number')).toHaveText(t)
  await expect(page.getByTestId('caption')).toContainText('Finde die')
  await expect(page.getByTestId(`key-${t}`)).not.toHaveClass(/glow/)
  await page.keyboard.press(t)
  await expect.poll(() => stars(page)).toBe(1)
  await expect(page.getByTestId('numbers')).not.toHaveAttribute('data-target', t)
})

test('a wrong key costs nothing and shows the gentle hint', async ({ page }) => {
  await openNumbers(page, 2)
  const t = (await target(page))!
  await page.keyboard.press(t === '9' ? '8' : '9')
  expect(await stars(page)).toBe(0)
  await expect(page.getByTestId('caption')).toContainText('Nicht ganz')
  expect(await target(page)).toBe(t)
})

test('the right key glows only after the third wrong key', async ({ page }) => {
  await openNumbers(page, 2)
  const t = (await target(page))!
  const wrong = t === '9' ? '8' : '9'
  for (let i = 0; i < 2; i++) {
    await page.keyboard.press(wrong)
    await page.waitForTimeout(300)
    await expect(page.getByTestId(`key-${t}`)).not.toHaveClass(/glow/)
  }
  await page.keyboard.press(wrong)
  await expect(page.getByTestId(`key-${t}`)).toHaveClass(/glow/)
})

test('level 3: count the objects (1 to 5) and press that number', async ({ page }) => {
  await openNumbers(page, 3)
  const t = (await target(page))!
  expect(Number(t)).toBeGreaterThanOrEqual(1)
  expect(Number(t)).toBeLessThanOrEqual(5)
  await expect(page.getByTestId('caption')).toContainText('Wie viele')
  await expect(page.locator('[data-testid^="object-"]')).toHaveCount(Number(t))
  await expect(page.getByTestId('big-number')).toHaveCount(0) // the number is hidden until it was found
  await page.keyboard.press(t)
  await expect.poll(() => stars(page)).toBe(1)
  await expect(page.getByTestId('big-number')).toHaveText(t)
})

test('level 4 can ask for zero: an empty tray and no objects', async ({ page }) => {
  test.setTimeout(120_000) // each round takes about two seconds and zero comes up after a few rounds
  await openNumbers(page, 4)
  const seen = new Set<string>()
  for (let round = 0; round < 25 && !seen.has('0'); round++) {
    const t = (await target(page))!
    seen.add(t)
    if (t === '0') {
      await expect(page.locator('[data-testid^="object-"]')).toHaveCount(0)
      await expect(page.getByTestId('empty-tray')).toBeVisible()
    }
    await page.keyboard.press(t)
    await expect(page.getByTestId('numbers')).not.toHaveAttribute('data-target', t, { timeout: 6000 })
  }
  expect(seen.has('0')).toBe(true)
})

test('holding a key awards at most one star', async ({ page }) => {
  await openNumbers(page, 2)
  const t = (await target(page))!
  for (let i = 0; i < 6; i++) await page.keyboard.down(t)
  await page.keyboard.up(t)
  await page.waitForTimeout(2000)
  expect(await stars(page)).toBe(1)
})

test('level 1: any digit is introduced with that many objects', async ({ page }) => {
  await openNumbers(page, 1)
  await page.keyboard.press('3')
  await expect(page.getByTestId('big-number')).toHaveText('3')
  await expect(page.locator('[data-testid^="object-"]')).toHaveCount(3)
  await expect(page.getByTestId('caption')).toContainText('Das ist die 3')
  await page.keyboard.press('a')
  await expect(page.getByTestId('big-number')).toHaveText('3')
})

test('Tab and Enter do not leave the game through the back button', async ({ page }) => {
  await openNumbers(page, 2)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Space')
  await expect(page.getByTestId('numbers')).toBeVisible()
  expect(page.url()).toContain('/game/numbers/2')
})
