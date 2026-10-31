import { expect, type Page } from '@playwright/test'

export const accept = (page: Page) => page.getByRole('button', { name: 'Zustimmen' }).click()

/** Start → consent (accept) → profile creation → home. */
export async function createProfile(page: Page, name: string) {
  await page.goto('')
  await accept(page)
  await page.getByRole('button', { name: 'Spielen' }).click()
  await page.getByTestId('new-profile').click()
  await page.getByLabel('Name').fill(name)
  await page.getByLabel('1F984').click()
  await page.getByRole('button', { name: 'OK' }).click()
  await expect(page.getByTestId('game-letter-hunt')).toBeVisible()
}

export async function openParent(page: Page) {
  await page.getByTestId('lock').click()
  const lock = page.getByTestId('parent-lock')
  const box = (await lock.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(3200)
  await page.mouse.up()
  await expect(page.getByTestId('parent-area')).toBeVisible()
}
