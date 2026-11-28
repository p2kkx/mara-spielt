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

test('the parent area sets the pause time', async ({ page }) => {
  await createProfile(page, 'Mia')
  await openParent(page)
  await page.getByTestId('pause-120').click()
  await expect(page.getByTestId('pause-120')).toHaveClass(/active/)
  await expect(page.getByTestId('pause-120')).toHaveText('2 Std.')
  const minutes = await page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).settings.pauseMinutes)
  expect(minutes).toBe(120)
})

test('a pause time keeps the pause screen up, also after a reload, and ends it by itself', async ({ page }) => {
  test.setTimeout(60_000)
  await createProfile(page, 'Mia')
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('mara-spielt.save')!)
    save.settings.pauseMinutes = 30
    localStorage.setItem('mara-spielt.save', JSON.stringify(save))
  })
  await page.goto('?timerSec=2&warnSec=1&pauseSec=8#/home')
  await expect(page.getByTestId('pause')).toBeVisible({ timeout: 6000 })
  await expect(page.getByTestId('pause-until')).toContainText('Pause bis')
  await page.reload()
  await expect(page.getByTestId('pause')).toBeVisible()
  await expect(page.getByTestId('pause')).toHaveCount(0, { timeout: 12_000 })
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).pauseUntil)).toBeUndefined()
})

test('a parent can skip the pause time', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('mara-spielt.save')!)
    save.settings.pauseMinutes = 1440
    localStorage.setItem('mara-spielt.save', JSON.stringify(save))
  })
  // 4 s of play: long enough that the play time cannot run out again before the check below
  await page.goto('?timerSec=4&warnSec=0#/home')
  await expect(page.getByTestId('pause-until')).toBeVisible({ timeout: 10_000 })
  const box = (await page.getByTestId('pause-lock').boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(3800) // the lock opens after 3 s; a busy machine fires that a little late
  await page.mouse.up()
  await expect(page.getByTestId('pause')).toHaveCount(0)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).pauseUntil)).toBeUndefined()
})

test('the time left is shown small in the corner while play time counts', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?timerSec=120&warnSec=10#/home')
  await expect(page.getByTestId('time-left')).toBeVisible()
  await expect(page.getByTestId('time-left')).toHaveText(/^[01]:\d\d$/)
  await page.goto('?seed=1&timerSec=0#/home')
  await expect(page.getByTestId('time-left')).toHaveCount(0)
})

test('when the time is up without a set pause, the lock holds after a reload and for every player until a parent unlocks', async ({ page }) => {
  test.setTimeout(60_000)
  await createProfile(page, 'Mia')
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('mara-spielt.save')!)
    save.settings.playMinutes = 10
    localStorage.setItem('mara-spielt.save', JSON.stringify(save))
  })
  await page.goto('?timerSec=2&warnSec=1#/home')
  await expect(page.getByTestId('pause')).toBeVisible({ timeout: 6000 })
  await page.goto('#/profiles') // another player, and a reload without the test parameters
  await page.reload()
  await expect(page.getByTestId('pause')).toBeVisible()
  const box = (await page.getByTestId('pause-lock').boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(3200)
  await page.mouse.up()
  await expect(page.getByTestId('pause')).toHaveCount(0)
  await page.reload()
  await expect(page.getByTestId('pause')).toHaveCount(0)
})

test('a parent switches the timer off with the clock and back on from a menu', async ({ page }) => {
  await createProfile(page, 'Mia')
  const minutes = () => page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).settings.playMinutes)
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('mara-spielt.save')!)
    save.settings.playMinutes = 10
    localStorage.setItem('mara-spielt.save', JSON.stringify(save))
  })
  await page.goto('#/home')
  await page.reload()
  await expect(page.getByTestId('time-left')).toContainText('10:')
  // Cancelling the lock keeps the timer running.
  await page.getByTestId('time-left').click()
  await page.getByTestId('timer-cancel').click()
  await expect(page.getByTestId('timer-panel')).toHaveCount(0)
  expect(await minutes()).toBe(10)
  // Holding the lock switches it off; the clock stays as "Aus".
  await page.getByTestId('time-left').click()
  const box = (await page.getByTestId('timer-off-lock').boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(3600)
  await page.mouse.up()
  await expect(page.getByTestId('timer-panel')).toHaveCount(0)
  expect(await minutes()).toBe(0)
  await expect(page.getByTestId('time-left')).toContainText('Aus')
  // Cancelling the menu starts the old limit again; choosing a time sets it.
  await page.getByTestId('time-left').click()
  await page.getByTestId('timer-menu-cancel').click()
  expect(await minutes()).toBe(10)
  await page.getByTestId('time-left').click()
  await page.getByTestId('timer-cancel').click()
  // off again, then pick 30
  await page.getByTestId('time-left').click()
  const b2 = (await page.getByTestId('timer-off-lock').boundingBox())!
  await page.mouse.move(b2.x + b2.width / 2, b2.y + b2.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(3600)
  await page.mouse.up()
  await page.getByTestId('time-left').click()
  await page.getByTestId('timer-choice-30').click()
  expect(await minutes()).toBe(30)
  await expect(page.getByTestId('time-left')).toContainText('30:')
})
