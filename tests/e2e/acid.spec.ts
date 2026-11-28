import { expect, test, type Page } from '@playwright/test'
import { centre, expectInsideStage } from './gamekit'
import { createProfile } from './helpers'

const main = (page: Page) => page.getByTestId('acid')
async function tap(page: Page, c: number, r: number) {
  const p = await centre(page.getByTestId(`cell-${c}-${r}`))
  await page.mouse.click(p.x, p.y)
}
async function open(page: Page) {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1&starMs=0#/game/melody/5')
  await expect(page.getByTestId('acid')).toBeVisible()
}

test('a tap sets a note per column, a second tap clears it; accent and slide need a note', async ({ page }) => {
  await open(page)
  await page.getByTestId('accent-2').click({ force: true })
  await expect(page.getByTestId('accent-2')).not.toHaveClass(/\bon\b/)
  await tap(page, 2, 3)
  await tap(page, 2, 5)
  await expect(main(page)).toHaveAttribute('data-notes', '1')
  await page.getByTestId('accent-2').click()
  await page.getByTestId('slide-2').click()
  await expect(page.getByTestId('accent-2')).toHaveClass(/\bon\b/)
  await expect(page.getByTestId('slide-2')).toHaveClass(/\bon\b/)
  await tap(page, 2, 5)
  await expect(main(page)).toHaveAttribute('data-notes', '0')
  await expect(page.getByTestId('accent-2')).not.toHaveClass(/\bon\b/)
})

test('the knobs turn with the arrow keys and by dragging', async ({ page }) => {
  await open(page)
  const knob = page.getByTestId('knob-cutoff')
  const before = Number(await knob.getAttribute('aria-valuenow'))
  await knob.focus()
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  expect(Number(await knob.getAttribute('aria-valuenow'))).toBe(before + 10)
  const b = (await knob.boundingBox())!
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await page.mouse.down()
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2 - 60, { steps: 5 })
  await page.mouse.up()
  expect(Number(await knob.getAttribute('aria-valuenow'))).toBeGreaterThan(before + 10)
})

test('a beat plays in the background and follows the speed buttons; the wave switch works', async ({ page }) => {
  await open(page)
  await expect(main(page)).toHaveAttribute('data-playing', 'false')
  await page.getByTestId('beat-menu').click()
  await expect(page.getByTestId('beat-popup')).toBeVisible()
  await page.getByTestId('beat-techno').click()
  await expect(page.getByTestId('beat-popup')).toHaveCount(0)
  await expect(main(page)).toHaveAttribute('data-beat', 'techno')
  await expect(main(page)).toHaveAttribute('data-playing', 'true')
  await expect(page.getByTestId('playhead')).toBeVisible()
  await expect(main(page)).toHaveAttribute('data-bpm', '125')
  await page.getByTestId('speed-slow').click()
  await expect(main(page)).toHaveAttribute('data-bpm', '90')
  await page.getByTestId('speed-fast').click()
  await expect(main(page)).toHaveAttribute('data-bpm', '150')
  await page.getByTestId('beat-menu').click()
  await page.getByTestId('beat-off').click()
  await expect(main(page)).toHaveAttribute('data-beat', '')
  await page.getByTestId('wave-square').click()
  await expect(main(page)).toHaveAttribute('data-wave', 'square')
  await page.getByTestId('play').click()
  await expect(main(page)).toHaveAttribute('data-playing', 'false')
})

test('the beats sit in a pop-up menu behind the drum button, controls inside the stage', async ({ page }) => {
  await open(page)
  await page.getByTestId('beat-menu').click()
  for (const id of ['off', 'techno', 'electro', 'break', 'minimal']) await expect(page.getByTestId(`beat-${id}`)).toBeVisible()
  await expectInsideStage(page, '.sheet')
  await page.getByTestId('beat-popup').click({ position: { x: 20, y: 20 } })
  await expect(page.getByTestId('beat-popup')).toHaveCount(0)
  await expectInsideStage(page, '[data-testid="clear"]')
  await expectInsideStage(page, '[data-testid="wave-square"]')
})

test('leaving mid-round causes no error', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await open(page)
  await page.waitForTimeout(300)
  await page.getByRole('button', { name: 'Zurück' }).click()
  await page.waitForTimeout(1800)
  expect(errors).toEqual([])
})

test('a note can be drawn longer by dragging, a tap on it removes it as a whole', async ({ page }) => {
  await open(page)
  const cell = (c: number, r: number) => page.getByTestId(`cell-${c}-${r}`)
  const a = await centre(cell(3, 4))
  const b = await centre(cell(7, 4))
  await page.mouse.move(a.x, a.y)
  await page.mouse.down()
  await page.mouse.move(b.x, b.y, { steps: 6 })
  await page.mouse.up()
  await expect(page.getByTestId('note-3')).toHaveAttribute('data-len', '5')
  // a note starting inside it cuts it short
  await tap(page, 5, 2)
  await expect(page.getByTestId('note-3')).toHaveAttribute('data-len', '2')
  await tap(page, 3, 4)
  await expect(page.getByTestId('note-3')).toHaveCount(0)
  await expect(main(page)).toHaveAttribute('data-notes', '1')
})

test('the beat has its own volume knob', async ({ page }) => {
  await open(page)
  const knob = page.getByTestId('knob-beat')
  const before = Number(await knob.getAttribute('aria-valuenow'))
  await knob.focus()
  await page.keyboard.press('ArrowDown')
  expect(Number(await knob.getAttribute('aria-valuenow'))).toBe(before - 5)
})

test('a sandbox level has no forward arrow (nothing else to move on to)', async ({ page }) => {
  await open(page)
  await expect(page.getByTestId('forward')).toHaveCount(0)
  await page.goto('?seed=1#/game/melody/3')
  await expect(page.getByTestId('melody')).toBeVisible()
  await expect(page.getByTestId('forward')).toBeVisible()
})
