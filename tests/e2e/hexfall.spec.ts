import { expect, test, type Page } from '@playwright/test'
import { expectInsideStage, leaveQuietly, openGame, stars } from './gamekit'

const main = (page: Page) => page.getByTestId('hexfall')
const open = (page: Page, level: number, extra = '') => openGame(page, 'hexfall', level, extra)
/** Column, top row and colours of the falling piece. */
async function piece(page: Page) {
  const s = (await main(page).getAttribute('data-piece')) ?? ''
  const [c, r, colors = ''] = s.split(',') // no piece while hexes pop or the field sinks
  return { c: Number(c), r: Number(r), colors }
}

test('the start caption explains the goal', async ({ page }) => {
  await open(page, 1)
  await expect(page.getByTestId('caption')).toContainText('drei gleiche Farben')
})

test('arrow keys move and turn the piece, walls stop it without a star', async ({ page }) => {
  await open(page, 1, '&fallMs=60000')
  const start = await piece(page)
  await page.keyboard.press('ArrowLeft')
  expect((await piece(page)).c).toBe(start.c - 1)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  expect((await piece(page)).c).toBe(start.c + 1)
  await page.keyboard.press('ArrowUp')
  const turned = (await piece(page)).colors
  expect(turned).toBe(start.colors[2] + start.colors[0] + start.colors[1])
  for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowLeft')
  expect((await piece(page)).c).toBe(0)
  await page.keyboard.press('ArrowDown')
  expect((await piece(page)).r).toBe(start.r + 1)
  expect(await stars(page)).toBe(0)
})

test('the buttons and a tap on the field move the piece too', async ({ page }) => {
  await open(page, 2, '&fallMs=60000')
  const start = await piece(page)
  await page.getByTestId('left').click()
  expect((await piece(page)).c).toBe(start.c - 1)
  await page.getByTestId('right').click()
  expect((await piece(page)).c).toBe(start.c)
  const field = (await page.getByTestId('field').boundingBox())!
  await page.mouse.click(field.x + field.width - 20, field.y + field.height / 2)
  expect((await piece(page)).c).toBe(start.c + 1)
  await page.mouse.click(field.x + 20, field.y + field.height / 2)
  expect((await piece(page)).c).toBe(start.c)
  await page.getByTestId('turn').click()
  expect((await piece(page)).colors).not.toBe('')
})

test('three equal colours in a line pop and give a star', async ({ page }) => {
  // one colour only: the first piece clears itself as soon as it lands
  await open(page, 1, '&fallMs=40&colors=1&goal=3')
  await expect.poll(() => stars(page), { timeout: 10000 }).toBeGreaterThanOrEqual(1)
  expect(Number(await main(page).getAttribute('data-cleared'))).toBeGreaterThanOrEqual(3)
})

test('a full column does not end the game: the field sinks away', async ({ page }) => {
  test.setTimeout(90000)
  await open(page, 3, '&fallMs=120')
  await expect(page.getByTestId('caption')).toContainText('rutscht', { timeout: 40000 })
  // afterwards a new piece falls into a field whose top row is free again
  await expect
    .poll(async () => (await piece(page)).colors.length === 3 && /^\.+$/.test((await main(page).getAttribute('data-field'))!.split('/')[0]), { timeout: 8000, intervals: [50] })
    .toBe(true)
})

for (const level of [1, 2, 3]) {
  test(`level ${level}: leaving mid-round causes no error`, async ({ page }) => leaveQuietly(page, 'hexfall', level, '&fallMs=100'))
  for (const [w, h] of [[1280, 720], [1920, 1080]]) {
    test(`level ${level}: inside the stage at ${w}x${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h })
      await open(page, level)
      await expectInsideStage(page, 'main button, main svg')
    })
  }
}

test('how to steer is explained only when nothing is pressed for a while', async ({ page }) => {
  await open(page, 1, '&fallMs=60000')
  await expect(page.getByTestId('caption')).not.toContainText('Pfeil')
  await expect(page.getByTestId('caption')).toContainText('Pfeil', { timeout: 10000 })
})
