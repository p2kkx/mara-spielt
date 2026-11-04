import { expect, test, type Page } from '@playwright/test'
import { createProfile } from './helpers'

const stars = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).profiles[0].stars as number)

async function openDig(page: Page, level: number) {
  await createProfile(page, 'Mia')
  await page.goto(`?seed=1#/game/dig/${level}`)
  await expect(page.getByTestId('dig')).toBeVisible()
}

const num = async (page: Page, attr: string) => Number(await page.getByTestId('dig').getAttribute(attr))
const KEY: Record<string, string> = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }

test('following the solution reaches the flag: one star and a new maze', async ({ page }) => {
  await openDig(page, 1)
  await expect(page.getByTestId('caption')).toContainText('Zielflagge')
  const solution = (await page.getByTestId('dig').getAttribute('data-solution'))!.split(',')
  const maze = await page.getByTestId('dig').getAttribute('data-maze')
  for (const d of solution) { await page.keyboard.press(KEY[d]); await page.waitForTimeout(40) }
  await expect.poll(() => stars(page)).toBe(1)
  await expect(page.getByTestId('dig')).not.toHaveAttribute('data-maze', maze!, { timeout: 8000 })
})

test('level 2: bigger mazes can be solved too', async ({ page }) => {
  await openDig(page, 2)
  const solution = (await page.getByTestId('dig').getAttribute('data-solution'))!.split(',')
  expect(solution.length).toBeGreaterThan(8)
  for (const d of solution) { await page.keyboard.press(KEY[d]); await page.waitForTimeout(40) }
  await expect.poll(() => stars(page)).toBe(1)
})

test('level 1: walking into a wall or the border bumps without a penalty', async ({ page }) => {
  await openDig(page, 1)
  const [x, y] = [await num(page, 'data-x'), await num(page, 'data-y')]
  const blocked = ((await page.getByTestId('dig').getAttribute('data-blocked')) ?? '').split(',').filter(Boolean)
  expect(blocked.length).toBeGreaterThan(0) // every start has a stone or the border next to it
  await page.keyboard.press(KEY[blocked[0]])
  await expect.poll(() => num(page, 'data-bumps')).toBe(1)
  expect(await num(page, 'data-x')).toBe(x)
  expect(await num(page, 'data-y')).toBe(y)
  expect(await stars(page)).toBe(0)
})

test('holding an arrow key moves only one cell', async ({ page }) => {
  await openDig(page, 1)
  const blocked = ((await page.getByTestId('dig').getAttribute('data-blocked')) ?? '').split(',')
  const free = ['right', 'down', 'left', 'up'].find((d) => !blocked.includes(d))!
  const key = KEY[free]
  const attr = free === 'left' || free === 'right' ? 'data-x' : 'data-y'
  const sign = free === 'right' || free === 'down' ? 1 : -1
  const v = await num(page, attr)
  for (let i = 0; i < 6; i++) await page.keyboard.down(key)
  await page.keyboard.up(key)
  await page.waitForTimeout(300)
  expect(await num(page, attr)).toBe(v + sign)
})

test('the on-screen arrows work with the mouse too', async ({ page }) => {
  await openDig(page, 1)
  const blocked = ((await page.getByTestId('dig').getAttribute('data-blocked')) ?? '').split(',')
  const free = ['right', 'down', 'left', 'up'].find((d) => !blocked.includes(d))!
  const attr = free === 'left' || free === 'right' ? 'data-x' : 'data-y'
  const v = await num(page, attr)
  await page.getByTestId(`pad-${free}`).click()
  await expect.poll(() => num(page, attr)).toBe(v + (free === 'right' || free === 'down' ? 1 : -1))
})

for (const [w, h] of [[1280, 720], [1920, 1080]]) {
  test(`maze and arrow pad lie inside the stage at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await openDig(page, 1)
    const stage = (await page.locator('.stage').boundingBox())!
    for (const id of ['maze', 'pad-up', 'pad-left', 'pad-down', 'pad-right']) {
      const b = (await page.getByTestId(id).boundingBox())!
      expect(b.x, id).toBeGreaterThanOrEqual(stage.x - 1)
      expect(b.x + b.width, id).toBeLessThanOrEqual(stage.x + stage.width + 1)
      expect(b.y + b.height, id).toBeLessThanOrEqual(stage.y + stage.height + 1)
    }
  })
}

test('Tab and Enter do not leave the game through the back button', async ({ page }) => {
  await openDig(page, 1)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Space')
  await expect(page.getByTestId('dig')).toBeVisible()
  expect(page.url()).toContain('/game/dig/1')
})

const head = async (page: Page) => (await page.getByTestId('dig').getAttribute('data-head'))!.split(',').map(Number)
const apple = async (page: Page) => (await page.getByTestId('dig').getAttribute('data-apple'))!.split(',').map(Number)

test('level 3: the snake only moves with a key press, eats an apple and grows, then a star', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1&apples=1#/game/dig/3')
  await expect(page.getByTestId('dig')).toHaveAttribute('data-snake', 'manual')
  await expect(page.getByTestId('caption')).toContainText('Äpfel')
  const [x0, y0] = await head(page)
  await page.waitForTimeout(1600)
  expect(await head(page)).toEqual([x0, y0]) // it never moves by itself
  const [ax, ay] = await apple(page)
  for (let i = 0; i < Math.abs(ax - x0); i++) await page.keyboard.press(ax > x0 ? 'ArrowRight' : 'ArrowLeft')
  for (let i = 0; i < Math.abs(ay - y0); i++) await page.keyboard.press(ay > y0 ? 'ArrowDown' : 'ArrowUp')
  await expect.poll(() => stars(page)).toBe(1)
})

test('level 3: a wall stops the snake without any penalty and it can turn away', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1&apples=5#/game/dig/3')
  for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowUp')
  expect((await head(page))[1]).toBe(0)
  expect(await stars(page)).toBe(0)
  await page.keyboard.press('ArrowRight')
  expect((await head(page))[0]).toBeGreaterThan(2)
})

test('level 4: the snake starts standing still, creeps once an arrow was pressed and turns away from the wall', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1&apples=5&snakeMs=120#/game/dig/4')
  await expect(page.getByTestId('dig')).toHaveAttribute('data-snake', 'auto')
  await expect(page.getByTestId('caption')).toContainText('langsam')
  const [x0, y0] = await head(page)
  await page.waitForTimeout(700)
  expect(await head(page)).toEqual([x0, y0])
  await page.keyboard.press('ArrowUp')
  await expect.poll(async () => (await head(page))[1], { timeout: 4000 }).toBe(0)
  // at the wall it turns by itself and creeps on along it
  await expect.poll(async () => (await head(page))[0], { timeout: 4000 }).not.toBe(x0)
  expect((await head(page))[1]).toBe(0)
  expect(await stars(page)).toBe(0)
})

test('the real speed of level 4 is slow: one step takes over a second', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1#/game/dig/4')
  const [, y0] = await head(page)
  await page.keyboard.press('ArrowUp')
  await page.waitForTimeout(500)
  expect((await head(page))[1]).toBe(y0)
  await expect.poll(async () => (await head(page))[1], { timeout: 2500 }).toBe(y0 - 1)
})

test('snake: after the first round the goal doubles, then it goes on until the snake crashes', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1&apples=1#/game/dig/3')
  const main = page.getByTestId('dig')
  const eat = async () => {
    const [x0, y0] = await head(page)
    const [ax, ay] = await apple(page)
    // a short snake: first the column, then the row; walls of length 2-3 do not get in the way
    for (let i = 0; i < Math.abs(ay - y0); i++) await page.keyboard.press(ay > y0 ? 'ArrowDown' : 'ArrowUp')
    for (let i = 0; i < Math.abs(ax - x0); i++) await page.keyboard.press(ax > x0 ? 'ArrowRight' : 'ArrowLeft')
  }
  await expect(main).toHaveAttribute('data-goal', '1')
  await eat()
  await expect(main).toHaveAttribute('data-round', '2', { timeout: 6000 })
  await expect(main).toHaveAttribute('data-goal', '2')
  await expect.poll(() => stars(page)).toBe(1)
})

test('snake: in the endless rounds a crash ends the run with a friendly message and starts over', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1&apples=1&round=3#/game/dig/3')
  const main = page.getByTestId('dig')
  await expect(main).toHaveAttribute('data-goal', 'Infinity')
  for (let i = 0; i < 14; i++) await page.keyboard.press('ArrowUp') // into the wall: the run is over
  await expect(main).toHaveAttribute('data-crashed', 'true')
  await expect(page.getByTestId('caption')).toContainText('zusammengestoßen')
  await expect(main).toHaveAttribute('data-round', '1', { timeout: 6000 })
  expect(await stars(page)).toBe(0)
})

test('the snake looks like a snake: a head with eyes and a body of segments', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1#/game/dig/3')
  await expect(page.locator('.head .eye')).toHaveCount(2)
  // before the first apple it is one segment, and still its head turns the way it goes
  await page.keyboard.press('ArrowUp')
  await expect(page.getByTestId('vehicle')).toHaveAttribute('style', /rotate\(-90deg\)/)
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByTestId('vehicle')).toHaveAttribute('style', /rotate\(180deg\)/)
})

test('the tractor and the flag fill their cell (not just a few pixels)', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1000 })
  await createProfile(page, 'Mia')
  for (const level of [1, 2]) {
    await page.goto(`?seed=1#/game/dig/${level}`)
    const cell = (await page.locator('.cell').first().boundingBox())!
    const tractor = (await page.getByTestId('vehicle').boundingBox())!
    expect(tractor.width).toBeGreaterThan(cell.width * 0.9)
    const content = await page.getByTestId('vehicle').evaluate((e) => parseFloat(getComputedStyle(e).width) - parseFloat(getComputedStyle(e).paddingLeft) * 2)
    expect(content).toBeGreaterThan(cell.width * 0.7)
  }
})
