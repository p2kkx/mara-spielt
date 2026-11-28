import { expect, test, type Page } from '@playwright/test'
import { createProfile } from './helpers'

const stars = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).profiles[0].stars as number)
const target = (page: Page) => page.getByTestId('leftright').getAttribute('data-target')
const asking = (page: Page) => page.getByTestId('leftright').getAttribute('data-asking')

async function open(page: Page) {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1#/game/leftright/1')
  await expect(page.getByTestId('leftright')).toBeVisible()
}

test('the tasks alternate: a click, then an arrow key, then a click again', async ({ page }) => {
  await open(page)
  expect(await asking(page)).toBe('click')
  await page.getByTestId(`side-${await target(page)}`).click({ force: true })
  await expect.poll(() => asking(page)).toBe('keys')
  await expect(page.getByTestId('caption')).toContainText('Pfeiltaste')
  await page.keyboard.press((await target(page)) === 'left' ? 'ArrowLeft' : 'ArrowRight')
  await expect(page.getByTestId('pips').locator('.on')).toHaveCount(2)
  await expect.poll(() => asking(page), { timeout: 4000 }).toBe('click')
})

test('no help: nothing pulses; a wrong side gives a hint but no penalty, five right ones give one star', async ({ page }) => {
  await open(page)
  await expect(page.locator('.panel.glow')).toHaveCount(0)
  for (let i = 0; i < 5; i++) {
    const t = (await target(page))!
    const other = t === 'left' ? 'right' : 'left'
    if (i === 0) {
      await page.getByTestId(`side-${other}`).click()
      await expect(page.getByTestId('caption')).toContainText('Nicht ganz')
      await expect(page.getByTestId(`side-${t}`)).toHaveClass(/glow/)
      expect(await stars(page)).toBe(0)
    }
    await page.getByTestId(`side-${t}`).click({ force: true })
    if (i < 4) await expect(page.getByTestId('pips').locator('.on')).toHaveCount(i + 1)
    await page.waitForTimeout(800)
  }
  await expect.poll(() => stars(page)).toBe(1)
})
