import { expect, test } from '@playwright/test'
import { createProfile } from './helpers'

test('a click in a keyboard game asks for the keyboard', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1#/game/numbers/1')
  await page.waitForTimeout(500)
  await page.mouse.click(640, 500)
  await expect(page.getByTestId('caption')).toContainText('Bitte die Tastatur benutzen', { timeout: 4000 })
})

test('a key in a mouse game asks for the mouse', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1#/game/memory/1')
  await page.waitForTimeout(500)
  await page.keyboard.press('a')
  await expect(page.getByTestId('caption')).toContainText('Bitte die Maus benutzen', { timeout: 4000 })
})

test('keys in a game that takes both say nothing about the device', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1#/game/leftright/1')
  await page.waitForTimeout(500)
  await page.keyboard.press('ArrowLeft')
  await page.waitForTimeout(1500)
  await expect(page.getByTestId('caption')).not.toContainText('Bitte die')
})
