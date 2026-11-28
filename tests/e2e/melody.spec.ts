import { expect, test, type Page } from '@playwright/test'
import { centre, expectInsideStage, leaveQuietly, openGame, stars } from './gamekit'

const main = (page: Page) => page.getByTestId('melody')
const notesOf = async (page: Page) => Number(await main(page).getAttribute('data-notes'))
const cell = (page: Page, c: number, r: number) => page.getByTestId(`cell-${c}-${r}`)
async function tapCell(page: Page, c: number, r: number) {
  const p = await centre(cell(page, c, r))
  await page.mouse.click(p.x, p.y)
}
const open = (page: Page, level: number, extra = '') => openGame(page, 'melody', level, `&stepMs=40&starMs=0${extra}`)

test('level 1: a tap sets a note, one per column, a second tap clears it', async ({ page }) => {
  await open(page, 1)
  await tapCell(page, 0, 3)
  expect(await notesOf(page)).toBe(1)
  await tapCell(page, 0, 5)
  expect(await notesOf(page)).toBe(1)
  await expect(cell(page, 0, 5)).toHaveClass(/on/)
  await tapCell(page, 0, 5)
  expect(await notesOf(page)).toBe(0)
})

test('the grid is 16 steps by 8 rows, coloured by note', async ({ page }) => {
  await open(page, 1)
  await expect(page.locator('[data-testid^="cell-"]')).toHaveCount(128)
  await expect(page.locator('.rowlabel')).toHaveText(['C', 'H', 'A', 'G', 'F', 'E', 'D', 'C'])
})

test('level 2: dragging across the grid draws a line of notes', async ({ page }) => {
  await open(page, 2)
  const a = await centre(cell(page, 0, 0))
  const b = await centre(cell(page, 7, 6))
  await page.mouse.move(a.x, a.y)
  await page.mouse.down()
  await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 5 })
  await page.mouse.move(b.x, b.y, { steps: 5 })
  await page.mouse.up()
  expect(await notesOf(page)).toBe(8)
})

test('free play: the first loop of a melody with four notes gives one star, the same melody no second one', async ({ page }) => {
  await open(page, 1)
  for (let c = 0; c < 4; c++) await tapCell(page, c, c)
  await expect(page.getByTestId('playhead')).toBeVisible() // it plays from the start
  await expect.poll(() => stars(page), { timeout: 8000 }).toBe(1)
  await page.waitForTimeout(1500)
  expect(await stars(page)).toBe(1)
})

test('free play: fewer than four notes never give a star', async ({ page }) => {
  await open(page, 1)
  for (let c = 0; c < 3; c++) await tapCell(page, c, c)
  await page.waitForTimeout(2000)
  expect(await stars(page)).toBe(0)
})

test('free play: at most one star per minute', async ({ page }) => {
  await openGame(page, 'melody', 1, '&stepMs=30')
  for (let c = 0; c < 4; c++) await tapCell(page, c, c)
  await expect.poll(() => stars(page), { timeout: 8000 }).toBe(1)
  for (let c = 4; c < 8; c++) await tapCell(page, c, 2)
  await page.waitForTimeout(2500)
  expect(await stars(page)).toBe(1)
})

test('the clear button needs a one second hold', async ({ page }) => {
  await open(page, 1)
  await tapCell(page, 0, 1)
  const p = await centre(page.getByTestId('clear'))
  await page.mouse.move(p.x, p.y)
  await page.mouse.down()
  await page.waitForTimeout(300)
  await page.mouse.up()
  expect(await notesOf(page)).toBe(1)
  await page.mouse.down()
  await page.waitForTimeout(1300)
  await page.mouse.up()
  expect(await notesOf(page)).toBe(0)
})

test('the last melody is kept when the game is opened again', async ({ page }) => {
  await open(page, 1)
  await tapCell(page, 2, 2)
  await tapCell(page, 3, 4)
  await page.goto('?seed=1#/')
  await page.goto('?seed=1&stepMs=40#/game/melody/2')
  await expect(main(page)).toBeVisible()
  expect(await notesOf(page)).toBe(2)
})

test('instruments can be picked', async ({ page }) => {
  await open(page, 1)
  await page.getByTestId('instrument-flute').click()
  await expect(page.getByTestId('instrument-flute')).toHaveClass(/on/)
})

test('level 3: filling the faint cells plays the tune and gives a star', async ({ page }) => {
  await open(page, 3)
  const faint = await page.locator('.cell.faint').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!))
  expect(faint.length).toBeGreaterThanOrEqual(6)
  for (const id of faint) {
    const [, c, r] = id.split('-')
    await tapCell(page, Number(c), Number(r))
  }
  await expect(page.getByTestId('playhead')).toBeVisible({ timeout: 3000 })
  await expect.poll(() => stars(page), { timeout: 15000 }).toBe(1)
})

test('level 3: a wrong cell gives a hint and no star, a leuchtendes Feld glows', async ({ page }) => {
  await open(page, 3)
  const first = (await page.locator('.cell.faint').first().getAttribute('data-testid'))!
  const [, c, r] = first.split('-').map(Number)
  await tapCell(page, c, (r + 2) % 8)
  await expect(page.locator('.cell.glow').first()).toBeAttached()
  expect(await stars(page)).toBe(0)
})

for (const level of [1, 2, 3]) {
  test(`level ${level}: leaving mid-round causes no error`, async ({ page }) => leaveQuietly(page, 'melody', level, '&stepMs=40'))
  for (const [w, h] of [[1280, 720], [1920, 1080]]) {
    test(`level ${level}: inside the stage at ${w}x${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h })
      await open(page, level)
      await expectInsideStage(page, 'main button, main .grid, main .rowlabel')
    })
  }
}

for (const level of [1, 2]) {
  test(`level ${level}: plays from the start, the play button stops it`, async ({ page }) => {
    await open(page, level)
    await expect(main(page)).toHaveAttribute('data-playing', 'true', { timeout: 5000 })
    await page.getByTestId('play').click()
    await expect(main(page)).toHaveAttribute('data-playing', 'false')
  })
}

test('level 3 (play a tune) does not start by itself', async ({ page }) => {
  await open(page, 3)
  await page.waitForTimeout(2500)
  await expect(main(page)).toHaveAttribute('data-playing', 'false')
})

test('the step button plays one note at a time, skips empty columns and wraps around', async ({ page }) => {
  await open(page, 1)
  await tapCell(page, 2, 3)
  await tapCell(page, 5, 1)
  await page.getByTestId('step').click()
  const at = async () => Number(await page.getByTestId('melody').getAttribute('data-step'))
  await expect.poll(at).toBe(2)
  await page.getByTestId('step').click()
  await expect.poll(at).toBe(5)
  await page.getByTestId('step').click()
  await expect.poll(at).toBe(2)
  await expect(main(page)).toHaveAttribute('data-playing', 'false')
})

test('the controls form groups with room between them', async ({ page }) => {
  await open(page, 1)
  const box = async (id: string) => (await page.getByTestId(id).boundingBox())!
  const gap = async (a: string, b: string) => (await box(b)).x - ((await box(a)).x + (await box(a)).width)
  const within = await gap('instrument-bell', 'instrument-flute')
  expect(await gap('step', 'instrument-bell')).toBeGreaterThan(within * 2)
  expect(await gap('instrument-xylophone', 'speed-slow')).toBeGreaterThan(within * 2)
  expect(await gap('speed-fast', 'clear')).toBeGreaterThan(within * 2)
  await expectInsideStage(page, '[data-testid="clear"]')
})
