import { expect, test } from '@playwright/test'
import { createProfile } from './helpers'

test('the button that leaves full screen is only on the very first page', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('#/')
  await page.mouse.click(10, 10) // a user gesture, so that the browser allows full screen
  const entered = await page.evaluate(() => document.documentElement.requestFullscreen().then(() => true, () => false))
  test.skip(!entered, 'this browser does not allow full screen here')
  await expect(page.getByTestId('fullscreen-exit')).toBeVisible()
  await page.goto('#/profiles')
  await expect(page.getByTestId('fullscreen-exit')).toHaveCount(0)
  await page.goto('#/home')
  await expect(page.getByTestId('fullscreen-exit')).toHaveCount(0)
})
