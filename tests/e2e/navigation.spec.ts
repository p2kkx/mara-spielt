import { expect, test } from '@playwright/test'
import { accept, createProfile } from './helpers'

test('start button leads to the profile screen', async ({ page }) => {
  await page.goto('')
  await accept(page)
  await page.getByRole('button', { name: 'Spielen' }).click()
  await expect(page.getByTestId('new-profile')).toBeVisible()
})

test('create a profile, open a game and navigate back out', async ({ page }) => {
  await createProfile(page, 'Mia')
  await expect(page.getByTestId('game-letter-hunt')).toBeVisible()
  await page.getByTestId('game-letter-hunt').click()
  await page.getByTestId('level-1').click()
  await expect(page.getByTestId('letter-hunt')).toBeVisible()
  await page.getByRole('button', { name: 'Zurück' }).click()
  await expect(page.getByTestId('level-1')).toBeVisible()
  await page.getByRole('button', { name: 'Zurück' }).click()
  await expect(page.getByTestId('game-letter-hunt')).toBeVisible()
})

test('the profile is remembered after a reload', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('')
  await page.getByRole('button', { name: 'Spielen' }).click()
  await expect(page.getByTestId('game-letter-hunt')).toBeVisible()
})

test('profile tile shows the entered name', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.getByRole('button', { name: 'Zurück' }).click()
  await expect(page.getByTestId('profile-Mia')).toContainText('Mia')
})

for (const [w, h] of [[1280, 720], [1920, 1080]]) {
  test(`no scrollbars at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await createProfile(page, 'Mia')
    for (const sel of ['game-letter-hunt']) await expect(page.getByTestId(sel)).toBeVisible()
    const overflow = await page.evaluate(() => ({
      doc: document.documentElement.scrollHeight <= window.innerHeight && document.documentElement.scrollWidth <= window.innerWidth,
    }))
    expect(overflow.doc).toBe(true)
  })
}
