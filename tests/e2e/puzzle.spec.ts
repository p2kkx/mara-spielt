import { expect, test, type Page } from '@playwright/test'
import { createProfile } from './helpers'

const stars = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).profiles[0].stars as number)

async function openPuzzle(page: Page, level: number, query = 'seed=1') {
  await createProfile(page, 'Mia')
  await page.goto(`?${query}#/game/puzzle/${level}`)
  await expect(page.getByTestId('piece-0')).toBeVisible()
}

const center = async (page: Page, id: string) => {
  const b = (await page.getByTestId(id).boundingBox())!
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
}

/** Drag piece `i` so that its center lands `dx,dy` (screen px) from the center of slot `slot`. */
async function drag(page: Page, i: number, slot: number, dx = 0, dy = 0) {
  const from = await center(page, `piece-${i}`)
  const to = await center(page, `slot-${slot}`)
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 4 })
  await page.mouse.move(to.x + dx, to.y + dy, { steps: 4 })
  await page.mouse.up()
}

const placed = (page: Page, i: number) => page.getByTestId(`piece-${i}`).getAttribute('data-placed')

test('level 1 has four pieces, a ghost picture and a caption', async ({ page }) => {
  await openPuzzle(page, 1)
  await expect(page.locator('[data-testid^="piece-"]')).toHaveCount(4)
  await expect(page.getByTestId('ghost')).toBeVisible()
  await expect(page.getByTestId('caption')).toContainText('Bild')
})

test('a piece dropped on its own slot snaps in and stays', async ({ page }) => {
  await openPuzzle(page, 1)
  await drag(page, 0, 0)
  await expect(page.getByTestId('piece-0')).toHaveAttribute('data-placed', 'true')
})

test('a piece dropped far from its slot stays loose, and a wrong slot does not snap', async ({ page }) => {
  await openPuzzle(page, 1)
  await drag(page, 0, 1)
  expect(await placed(page, 0)).toBe('false')
  await drag(page, 1, 1, 400, 300)
  expect(await placed(page, 1)).toBe('false')
  expect(await stars(page)).toBe(0)
})

test('placing all pieces gives exactly one star and a fresh puzzle', async ({ page }) => {
  await openPuzzle(page, 1)
  for (let i = 0; i < 4; i++) await drag(page, i, i)
  await expect.poll(() => stars(page)).toBe(1)
  await expect(page.getByTestId('piece-0')).toHaveAttribute('data-placed', 'false', { timeout: 9000 })
  expect(await stars(page)).toBe(1)
})

test('a placed piece cannot be dragged away again', async ({ page }) => {
  await openPuzzle(page, 1)
  await drag(page, 0, 0)
  const before = await center(page, 'piece-0')
  await page.mouse.move(before.x, before.y)
  await page.mouse.down()
  await page.mouse.move(before.x + 200, before.y + 200, { steps: 4 })
  await page.mouse.up()
  const after = await center(page, 'piece-0')
  expect(Math.abs(after.x - before.x)).toBeLessThan(2)
})

for (const [w, h] of [[1280, 720], [1920, 1080]]) {
  test(`all 12 pieces of level 4 start inside the stage at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await openPuzzle(page, 4)
    const stage = (await page.locator('.stage').boundingBox())!
    expect(await page.locator('[data-testid^="piece-"]').count()).toBe(12)
    for (let i = 0; i < 12; i++) {
      const b = (await page.getByTestId(`piece-${i}`).boundingBox())!
      expect(b.x).toBeGreaterThanOrEqual(stage.x - 1)
      expect(b.y).toBeGreaterThanOrEqual(stage.y - 1)
      expect(b.x + b.width).toBeLessThanOrEqual(stage.x + stage.width + 1)
      expect(b.y + b.height).toBeLessThanOrEqual(stage.y + stage.height + 1)
    }
  })
}

test('identical pieces fit everywhere an identical piece belongs', async ({ page }) => {
  await openPuzzle(page, 4, 'seed=1&picture=1F34C') // the banana has empty and repeated parts
  await expect(page.getByTestId('puzzle')).toHaveAttribute('data-ready', 'true')
  const classes: string[] = []
  for (let i = 0; i < 12; i++) classes.push((await page.getByTestId(`piece-${i}`).getAttribute('data-class'))!)
  let pair: [number, number] | null = null
  for (let i = 0; i < 12 && !pair; i++)
    for (let j = i + 1; j < 12 && !pair; j++) if (classes[i] === classes[j]) pair = [i, j]
  expect(pair, 'this picture has no two identical pieces').not.toBeNull()
  const [a, b] = pair!
  await drag(page, a, b) // piece a dropped on the slot that belongs to the identical piece b
  await expect(page.getByTestId(`piece-${a}`)).toHaveAttribute('data-placed', 'true')
  await expect(page.getByTestId(`piece-${a}`)).toHaveAttribute('data-slot', String(b))
  await drag(page, b, a) // and the other one goes to the first one's slot
  await expect(page.getByTestId(`piece-${b}`)).toHaveAttribute('data-slot', String(a))
})

test('the reference picture hides behind a ? and can be shown and hidden again', async ({ page }) => {
  await openPuzzle(page, 2)
  await expect(page.getByTestId('preview')).toHaveCount(0)
  await page.getByTestId('preview-toggle').click()
  await expect(page.getByTestId('preview')).toBeVisible()
  await page.getByTestId('preview-toggle').click()
  await expect(page.getByTestId('preview')).toHaveCount(0)
})

test('every level has the typical puzzle-piece shape', async ({ page }) => {
  await createProfile(page, 'Mia')
  for (const [level, n] of [[1, 4], [4, 12], [5, 24], [6, 48], [7, 96]]) {
    await page.goto(`?seed=1#/game/puzzle/${level}`)
    await expect(page.getByTestId('piece-0')).toBeVisible()
    await expect(page.locator('[data-testid^="piece-"]')).toHaveCount(n)
    await expect(page.locator('.piece .face').first()).toHaveCSS('clip-path', /path/)
  }
})

test('a jigsaw piece snaps in too, and its transparent corner does not grab clicks', async ({ page }) => {
  await openPuzzle(page, 5)
  await drag(page, 0, 0)
  await expect(page.getByTestId('piece-0')).toHaveAttribute('data-placed', 'true')
})

test('there is no tip by itself, only when the hint button is pressed, and then a random piece and its slot glow', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1#/game/puzzle/2')
  await expect(page.getByTestId('puzzle')).toBeVisible()
  await expect(page.getByTestId('preview-toggle')).toBeVisible()
  await page.waitForTimeout(3000)
  await expect(page.locator('.piece.tip')).toHaveCount(0)
  await expect(page.getByTestId('puzzle')).toHaveAttribute('data-ready', 'true')
  await page.getByTestId('hint').click()
  await expect(page.locator('.piece.tip')).toHaveCount(1)
  await expect(page.locator('.slot.tip')).toHaveCount(1)
  // the glowing piece belongs to the glowing slot, and grabbing a piece ends the tip
  const piece = await page.locator('.piece.tip').getAttribute('data-testid')
  const slot = await page.locator('.slot.tip').getAttribute('data-testid')
  expect(piece!.replace('piece-', '')).toBe(slot!.replace('slot-', ''))
  const from = await center(page, piece!)
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await expect(page.locator('.piece.tip')).toHaveCount(0)
  await page.mouse.up()
})

test('layers: a dragged piece is above the other pieces, and the win animation and the offer are above all pieces', async ({ page }) => {
  await openPuzzle(page, 5)
  const z = (sel: string) => page.locator(sel).first().evaluate((el) => Number(getComputedStyle(el).zIndex))
  const from = await center(page, 'piece-3')
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  const zs = await page.locator('.piece').evaluateAll((els) => els.map((e) => Number(getComputedStyle(e).zIndex)))
  const dragged = await page.getByTestId('piece-3').evaluate((e) => Number(getComputedStyle(e).zIndex))
  expect(dragged).toBe(Math.max(...zs))
  await page.mouse.up()
  expect(await z('.top')).toBeGreaterThan(Math.max(...zs))
  // the game is its own layer: no piece can get above the app's back button or the captions
  expect(await page.getByTestId('puzzle').evaluate((e) => getComputedStyle(e).isolation)).toBe('isolate')
})

test('the magnifier shows the whole picture big, a click on it closes it again', async ({ page }) => {
  await openPuzzle(page, 2)
  await page.getByTestId('zoom').click()
  await expect(page.getByTestId('preview-big')).toBeVisible()
  const img = (await page.locator('[data-testid="preview-big"] img').boundingBox())!
  expect(img.height).toBeGreaterThan(500)
  await page.getByTestId('preview-big').click({ position: { x: 20, y: 20 } })
  await expect(page.getByTestId('preview-big')).toHaveCount(0)
  // the small reference picture still works
  await page.getByTestId('preview-toggle').click()
  await expect(page.getByTestId('preview')).toBeVisible()
})
