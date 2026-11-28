import { expect, test, type Page } from '@playwright/test'
import { createProfile, toAllGames } from './helpers'

const stars = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).profiles[0].stars as number)

async function openGame(page: Page, level: number, query = 'seed=1') {
  await createProfile(page, 'Mia')
  await page.goto(`?${query}#/game/letter-hunt/${level}`)
  await expect(page.getByTestId('letter-hunt')).toBeVisible()
}

const target = (page: Page) => page.getByTestId('letter-hunt').getAttribute('data-target')

test('level 2: a correct key gives one star and a new target', async ({ page }) => {
  await openGame(page, 2)
  const t = (await target(page))!
  expect(t).not.toBe('')
  await expect(page.getByTestId(`key-${t}`)).toHaveClass(/glow/)
  await page.keyboard.press(t.toLowerCase())
  await expect.poll(() => stars(page)).toBe(1)
  await expect(page.getByTestId('example')).toBeVisible()
  await expect(page.getByTestId('letter-hunt')).not.toHaveAttribute('data-target', t)
})

test('level 3: a wrong key changes no stars; the target key glows from the third wrong key', async ({ page }) => {
  await openGame(page, 3)
  const t = (await target(page))!
  await expect(page.getByTestId(`key-${t}`)).not.toHaveClass(/glow/)
  for (let i = 0; i < 2; i++) {
    await page.keyboard.press(t === 'Q' ? 'w' : 'q')
    await page.waitForTimeout(300)
    await expect(page.getByTestId(`key-${t}`)).not.toHaveClass(/glow/)
  }
  await page.keyboard.press(t === 'Q' ? 'w' : 'q')
  await expect(page.getByTestId(`key-${t}`)).toHaveClass(/glow/)
  expect(await stars(page)).toBe(0)
  expect(await target(page)).toBe(t)
})

test('holding a key awards at most one star', async ({ page }) => {
  await openGame(page, 2)
  const t = (await target(page))!.toLowerCase()
  for (let i = 0; i < 6; i++) await page.keyboard.down(t)
  await page.keyboard.up(t)
  await page.waitForTimeout(2200)
  expect(await stars(page)).toBe(1)
})

test('modifier and function keys are ignored', async ({ page }) => {
  await openGame(page, 3)
  const t = (await target(page))!
  for (const k of ['Shift', 'CapsLock', 'Tab', 'F2', 'Escape', '1']) await page.keyboard.press(k)
  expect(await stars(page)).toBe(0)
  expect(await target(page)).toBe(t)
})

test('level 4: the balloon floats away without penalty and a new letter comes', async ({ page }) => {
  await openGame(page, 4, 'seed=1&balloonMs=1000')
  const t = (await target(page))!
  await expect(page.getByTestId('letter-hunt')).not.toHaveAttribute('data-target', t, { timeout: 4000 })
  expect(await stars(page)).toBe(0)
})

test('level 5: the target is shown in lowercase and the uppercase key is correct', async ({ page }) => {
  await openGame(page, 5)
  const t = (await target(page))!
  await expect(page.getByTestId('big-letter')).toHaveText(t.toLowerCase())
  await page.keyboard.press(t)
  await expect.poll(() => stars(page)).toBe(1)
  await expect(page.getByTestId('big-letter')).toHaveText(t)
})

test('level 5: a wrong key shows the capital letter as a tip', async ({ page }) => {
  await openGame(page, 5)
  const t = (await target(page))!
  await expect(page.getByTestId('capital-hint')).toHaveCount(0)
  await page.keyboard.press(t === 'Q' ? 'W' : 'Q')
  await expect(page.getByTestId('capital-hint')).toHaveText(t)
  // the capital sits right behind the small letter in the big letter at the top
  await expect(page.getByTestId('big-letter')).toContainText(t.toLowerCase() + t)
  expect(await stars(page)).toBe(0)
})

test('level 1: any letter is introduced with its picture', async ({ page }) => {
  await openGame(page, 1)
  await page.keyboard.press('m')
  await expect(page.getByTestId('big-letter')).toHaveText('M')
  await expect(page.getByTestId('example')).toBeVisible()
  await page.keyboard.press('Shift')
  await expect(page.getByTestId('big-letter')).toHaveText('M')
})

test('the spoken text is shown on screen as a caption', async ({ page }) => {
  await openGame(page, 2)
  await expect(page.getByTestId('caption')).toContainText('Finde das')
  const t = (await target(page))!
  await page.keyboard.press(t.toLowerCase())
  await expect(page.getByTestId('caption')).toContainText('wie')
})

test('captions also show for hover labels on the home screen', async ({ page }) => {
  await createProfile(page, 'Mia')
  await toAllGames(page)
  const tile = page.getByTestId('game-letter-hunt')
  await tile.hover()
  const b = (await tile.boundingBox())!
  await page.mouse.move(b.x + b.width / 2 + 6, b.y + b.height / 2 + 6) // a real movement inside the tile
  await expect(page.getByTestId('caption')).toContainText('Buchstaben-Jagd')
})

test('the on-screen keyboard has the real German layout: every row is pushed by a fraction of a key', async ({ page }) => {
  await openGame(page, 2)
  const centre = async (k: string) => { const b = (await page.getByTestId(`key-${k}`).boundingBox())!; return b.x + b.width / 2 }
  const unit = (await centre('W')) - (await centre('Q'))
  // the home row is a quarter of a key to the right of the top row, the bottom row three quarters
  expect(((await centre('A')) - (await centre('Q'))) / unit).toBeCloseTo(0.25, 1)
  expect(((await centre('Y')) - (await centre('Q'))) / unit).toBeCloseTo(0.75, 1)
  // so the B lies half a key right of the G, between G and H; V between F and G; N between H and J
  expect(((await centre('B')) - (await centre('G'))) / unit).toBeCloseTo(0.5, 1)
  expect(((await centre('V')) - (await centre('F'))) / unit).toBeCloseTo(0.5, 1)
  expect(((await centre('N')) - (await centre('H'))) / unit).toBeCloseTo(0.5, 1)
  // the keyboard stays on the stage and in the middle
  const stage = (await page.locator('.stage').boundingBox())!
  const left = (await page.getByTestId('key-Q').boundingBox())!
  const right = (await page.getByTestId('key-Ä').boundingBox())!
  expect(left.x).toBeGreaterThan(stage.x)
  expect(right.x + right.width).toBeLessThan(stage.x + stage.width)
})
