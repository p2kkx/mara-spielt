import { expect, test, type Page } from '@playwright/test'
import { createProfile, openParent } from './helpers'

const type = async (page: Page, testid: string, digits: string) => {
  for (const d of digits) await page.getByTestId(`${testid}-${d}`).click()
  await page.getByTestId(`${testid}-ok`).click()
}

async function setPin(page: Page, code: string) {
  await openParent(page)
  await page.getByTestId('pin-set').click()
  await type(page, 'pin-new', code)
  await type(page, 'pin-new', code)
  await expect(page.getByTestId('pin-state')).toContainText('PIN ist gesetzt'.replace('PIN ist', 'Eine PIN ist'))
}

test('a PIN needs two matching entries of at least four digits', async ({ page }) => {
  await createProfile(page, 'Mia')
  await openParent(page)
  await page.getByTestId('pin-set').click()
  await type(page, 'pin-new', '12')
  await expect(page.getByTestId('pin-message')).toContainText('mindestens 4')
  await type(page, 'pin-new', '1234')
  await type(page, 'pin-new', '4321')
  await expect(page.getByTestId('pin-message')).toContainText('nicht gleich')
  await type(page, 'pin-new', '1234')
  await type(page, 'pin-new', '1234')
  await expect(page.getByTestId('pin-state')).toContainText('Eine PIN ist gesetzt')
})

test('with a PIN the parent area opens only with it, and the pause screen too', async ({ page }) => {
  await createProfile(page, 'Mia')
  await setPin(page, '2468')
  await page.getByRole('button', { name: 'Zurück' }).click()
  await page.getByTestId('lock').click()
  await expect(page.getByTestId('pin-lock')).toBeVisible()
  await expect(page.getByTestId('parent-lock')).toHaveCount(0)
  await type(page, 'pin-pad', '1111')
  await expect(page.getByTestId('pin-wrong')).toBeVisible()
  await expect(page.getByTestId('parent-area')).toHaveCount(0)
  await type(page, 'pin-pad', '2468')
  await expect(page.getByTestId('parent-area')).toBeVisible()
  // the PIN can be removed again: the hold lock is back
  await page.getByTestId('pin-remove').click()
  await expect(page.getByTestId('pin-state')).toContainText('Keine PIN')
})

test('whoever forgot the PIN solves a sum in words; then the PIN is gone and holding works again', async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.1 }) // the sum becomes "370 minus 19" = 351
  await createProfile(page, 'Mia')
  await setPin(page, '2468')
  await page.getByRole('button', { name: 'Zurück' }).click()
  await page.getByTestId('lock').click()
  await page.getByTestId('pin-forgot').click()
  const sum = (await page.getByTestId('pin-sum').textContent())!
  expect(sum).toBe('Was ergibt dreihundertsiebzig minus neunzehn?')
  await type(page, 'pin-answer', '350')
  await expect(page.getByTestId('pin-wrong')).toBeVisible()
  await type(page, 'pin-answer', '351')
  await expect(page.getByTestId('pin-cleared')).toBeVisible()
  const lock = page.getByTestId('parent-lock')
  await expect(lock).toBeVisible()
  const box = (await lock.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(3500)
  await page.mouse.up()
  await expect(page.getByTestId('parent-area')).toBeVisible()
  await expect(page.getByTestId('pin-state')).toContainText('Keine PIN')
})
