import { expect, test } from '@playwright/test'
import { createProfile, openParent } from './helpers'

test('the parent area sets the play time', async ({ page }) => {
  await createProfile(page, 'Mia')
  await openParent(page)
  await page.getByTestId('timer-20').click()
  await expect(page.getByTestId('timer-20')).toHaveClass(/active/)
  const minutes = await page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).settings.playMinutes)
  expect(minutes).toBe(20)
})

test('warning, grace until the round is done, then a pause that only a parent can end', async ({ page }) => {
  test.setTimeout(60_000)
  await createProfile(page, 'Mia')
  await page.goto('?seed=1&timerSec=4&warnSec=2&graceSec=30&settleSec=1#/game/leftright/2')
  await expect(page.getByTestId('leftright')).toBeVisible()
  await expect(page.getByTestId('timer-warning')).toBeVisible({ timeout: 6000 })
  // Time is up, but the game keeps running until the round is finished.
  await page.waitForTimeout(3000)
  await expect(page.getByTestId('pause')).toHaveCount(0)
  await expect(page.getByTestId('leftright')).toBeVisible()
  for (let i = 0; i < 5; i++) {
    const t = (await page.getByTestId('leftright').getAttribute('data-target'))!
    await page.getByTestId(`side-${t}`).click({ force: true })
    await page.waitForTimeout(800)
  }
  await expect(page.getByTestId('pause')).toBeVisible({ timeout: 8000 })
  await expect(page.getByTestId('leftright')).toHaveCount(0)
  // A short click does not end the pause.
  await page.getByTestId('pause-lock').click()
  await expect(page.getByTestId('pause')).toBeVisible()
  const box = (await page.getByTestId('pause-lock').boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(3200)
  await page.mouse.up()
  await expect(page.getByTestId('pause')).toHaveCount(0)
})

test('free play (free bead designs) stops after the short grace period', async ({ page }) => {
  test.setTimeout(60_000)
  await createProfile(page, 'Mia')
  await page.goto('?seed=1&timerSec=3&warnSec=1&freeGraceSec=3#/game/beads/3')
  await expect(page.getByTestId('beads')).toBeVisible()
  await expect(page.getByTestId('pause')).toBeVisible({ timeout: 12_000 })
})

test('a game without a limit never pauses', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1#/game/leftright/1')
  await page.waitForTimeout(2500)
  await expect(page.getByTestId('pause')).toHaveCount(0)
})
