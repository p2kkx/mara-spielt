import { expect, test } from '@playwright/test'
import { accept, createProfile, openParent } from './helpers'

test('a short click on the lock does not open the parent area', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.getByTestId('lock').click()
  await page.getByTestId('parent-lock').click()
  await expect(page.getByTestId('parent-area')).toBeHidden()
})

test('holding the lock for 3 seconds opens the parent area', async ({ page }) => {
  await createProfile(page, 'Mia')
  await openParent(page)
})

test('the theme switch applies and survives a reload', async ({ page }) => {
  await createProfile(page, 'Mia')
  await openParent(page)
  await page.getByTestId('theme-blue').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'blue')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'blue')
})

test('dark colours: on by default, off, on again, and following the device', async ({ page }) => {
  await createProfile(page, 'Mia')
  await expect(page.locator('html')).toHaveAttribute('data-dark', 'true')
  await openParent(page)
  await expect(page.getByTestId('dark-on')).toHaveClass(/active/)
  await page.getByTestId('dark-off').click()
  await expect(page.locator('html')).toHaveAttribute('data-dark', 'false')
  await page.getByTestId('dark-on').click()
  await expect(page.locator('html')).toHaveAttribute('data-dark', 'true')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-dark', 'true')
  await page.goto('?#/home')
  await openParent(page)
  await page.getByTestId('dark-system').click()
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveAttribute('data-dark', 'true')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(page.locator('html')).toHaveAttribute('data-dark', 'false')
  await page.getByTestId('dark-off').click()
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(page.locator('html')).toHaveAttribute('data-dark', 'false')
})

test('export then import restores a deleted profile', async ({ page }, info) => {
  await createProfile(page, 'Mia')
  await openParent(page)
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export').click()])
  const file = info.outputPath('export.json')
  await download.saveAs(file)
  page.once('dialog', (d) => d.accept())
  await page.getByTestId('delete-Mia').click()
  await expect(page.getByTestId('delete-Mia')).toHaveCount(0)
  await page.getByTestId('import').setInputFiles(file)
  await expect(page.getByTestId('import-message')).toHaveText('Daten importiert.')
  await expect(page.getByTestId('delete-Mia')).toBeVisible()
})

test('importing garbage shows an error and keeps the profile', async ({ page }, info) => {
  await createProfile(page, 'Mia')
  await openParent(page)
  await page.getByTestId('import').setInputFiles({ name: 'x.txt', mimeType: 'text/plain', buffer: Buffer.from('not json') })
  await expect(page.getByTestId('import-message')).toContainText('nicht gelesen')
  await expect(page.getByTestId('delete-Mia')).toBeVisible()
})

test('importing while saving is declined warns that nothing will be kept', async ({ page }) => {
  await page.goto('')
  await page.getByRole('button', { name: 'Ablehnen' }).click()
  await page.getByRole('button', { name: 'Spielen' }).click()
  await page.getByTestId('new-profile').click()
  await page.getByLabel('Name').fill('Mia')
  await page.getByLabel('1F984').click()
  await page.getByRole('button', { name: 'OK' }).click()
  await openParent(page)
  const save = { version: 1, settings: { theme: 'pink', muted: false, locale: 'de' }, profiles: [{ id: 'a', name: 'Lea', avatar: '1F431', stars: 2, games: {} }], activeProfileId: 'a' }
  await page.getByTestId('import').setInputFiles({ name: 'save.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(save)) })
  await expect(page.getByTestId('import-message')).toContainText('Daten importiert')
  await expect(page.getByTestId('import-message')).toContainText('nicht gespeichert')
})

test.describe('consent', () => {
  test('is asked first, and not again after agreeing', async ({ page }) => {
    await page.goto('')
    await expect(page.getByTestId('consent')).toBeVisible()
    await accept(page)
    await expect(page.getByTestId('consent')).toBeHidden()
    await page.reload()
    await expect(page.getByRole('button', { name: 'Spielen' })).toBeVisible()
    await expect(page.getByTestId('consent')).toHaveCount(0)
  })

  test('declining still allows playing, but nothing is saved and it asks again', async ({ page }) => {
    await page.goto('')
    await page.getByRole('button', { name: 'Ablehnen' }).click()
    await page.getByRole('button', { name: 'Spielen' }).click()
    await page.getByTestId('new-profile').click()
    await page.getByLabel('Name').fill('Mia')
    await page.getByLabel('1F984').click()
    await page.getByRole('button', { name: 'OK' }).click()
    await expect(page.getByTestId('game-letter-hunt')).toBeVisible()
    expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([])
    await page.reload()
    await expect(page.getByTestId('consent')).toBeVisible()
  })

  test('revoking in the parent area deletes the saved data and asks again', async ({ page }) => {
    await createProfile(page, 'Mia')
    expect(await page.evaluate(() => Object.keys(localStorage).sort())).toEqual(['mara-spielt.consent', 'mara-spielt.save'])
    await openParent(page)
    await page.getByTestId('revoke').click()
    await expect(page.getByTestId('storage-status')).toContainText('nicht erlaubt')
    expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([])
    await page.reload()
    await expect(page.getByTestId('consent')).toBeVisible()
  })
})

test('holding a player in the player menu for 3 seconds opens the parent area, and Back returns to the menu', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('#/profiles')
  const tile = page.getByTestId('profile-Mia')
  await tile.click() // a short tap still picks the player
  await expect(page.getByTestId('game-letter-hunt')).toBeVisible()
  await page.goto('#/profiles')
  const box = (await tile.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(3200)
  await page.mouse.up()
  await expect(page.getByTestId('parent-area')).toBeVisible()
  await expect(page.getByTestId('delete-Mia')).toBeVisible()
  await page.getByRole('button', { name: /zurück|back/i }).first().click()
  await expect(page.getByTestId('profile-Mia')).toBeVisible()
})

test('the parent area can switch off going fullscreen at the start', async ({ page }) => {
  await createProfile(page, 'Mia')
  await openParent(page)
  const stored = () => page.evaluate(() => localStorage.getItem('mara-spielt.autoFullscreen'))
  expect(await stored()).toBeNull()
  await page.getByTestId('auto-fullscreen').click()
  expect(await stored()).toBe('off')
  await expect(page.getByTestId('auto-fullscreen')).not.toHaveClass(/active/)
  await page.getByTestId('auto-fullscreen').click()
  expect(await stored()).toBeNull()
})
