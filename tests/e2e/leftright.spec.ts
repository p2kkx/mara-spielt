import { expect, test, type Page } from '@playwright/test'
import { createProfile } from './helpers'

const stars = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).profiles[0].stars as number)
const target = (page: Page) => page.getByTestId('leftright').getAttribute('data-target')

async function open(page: Page, level: number) {
  await createProfile(page, 'Mia')
  await page.goto(`?seed=1#/game/leftright/${level}`)
  await expect(page.getByTestId('leftright')).toBeVisible()
}

test('level 1: the right side pulses and clicking it advances', async ({ page }) => {
  await open(page, 1)
  const t = (await target(page))!
  await expect(page.getByTestId(`side-${t}`)).toHaveClass(/glow/)
  await page.getByTestId(`side-${t}`).click({ force: true })
  await expect(page.getByTestId('pips').locator('.on')).toHaveCount(1)
})

test('a wrong side gives a hint but no penalty, five right ones give one star', async ({ page }) => {
  await open(page, 2)
  for (let i = 0; i < 5; i++) {
    const t = (await target(page))!
    const other = t === 'left' ? 'right' : 'left'
    if (i === 0) {
      await page.getByTestId(`side-${other}`).click()
      await expect(page.getByTestId('caption')).toContainText('links'.length ? 'Nicht ganz' : '')
      await expect(page.getByTestId(`side-${t}`)).toHaveClass(/glow/)
      expect(await stars(page)).toBe(0)
    }
    await page.getByTestId(`side-${t}`).click({ force: true })
    if (i < 4) await expect(page.getByTestId('pips').locator('.on')).toHaveCount(i + 1)
    await page.waitForTimeout(800)
  }
  await expect.poll(() => stars(page)).toBe(1)
})

test('level 3: the arrow keys answer', async ({ page }) => {
  await open(page, 3)
  const t = (await target(page))!
  await expect(page.getByTestId('caption')).toContainText('Pfeiltaste')
  await page.keyboard.press(t === 'left' ? 'ArrowLeft' : 'ArrowRight')
  await expect(page.getByTestId('pips').locator('.on')).toHaveCount(1)
})
