import { expect, test, type Page } from '@playwright/test'
import { createProfile } from './helpers'

const stars = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).profiles[0].stars as number)

async function openColoring(page: Page, level: number) {
  await createProfile(page, 'Mia')
  await page.goto(`?seed=1#/game/coloring/${level}`)
  await expect(page.getByTestId('coloring')).toHaveAttribute('data-ready', 'true')
}

/** RGB of a pixel of the paint canvas, in canvas pixels (the canvas is 1000×1000). */
const pixel = (page: Page, x: number, y: number) =>
  page.evaluate(([px, py]) => {
    const c = document.querySelector('[data-testid=paint]') as HTMLCanvasElement
    return Array.from(c.getContext('2d')!.getImageData(px, py, 1, 1).data.slice(0, 3))
  }, [x, y])

/** Click the canvas at canvas pixel (x, y). */
async function clickCanvas(page: Page, x: number, y: number) {
  const b = (await page.getByTestId('canvas').boundingBox())!
  await page.mouse.click(b.x + (x / 1000) * b.width, b.y + (y / 1000) * b.height)
}

const BLUE = '#5ec8f2'
const pick = (page: Page, color: string) => page.locator(`[data-color="${color}"]`).click()

test('level 1: clicking a region fills it with the chosen colour and announces the task', async ({ page }) => {
  await openColoring(page, 1)
  await expect(page.getByTestId('caption')).toContainText('Male das Bild an')
  await pick(page, BLUE)
  await clickCanvas(page, 20, 20) // the empty area around the picture
  expect(await pixel(page, 30, 30)).toEqual([94, 200, 242])
  expect(await pixel(page, 980, 980)).toEqual([94, 200, 242])
})

for (const level of [1, 2, 3, 4]) {
  test(`level ${level} offers the unicorn pages of its folder, and a fill in the middle of a region stays inside it`, async ({ page }) => {
    await openColoring(page, level)
    await expect(page.getByTestId('cat-fairytale')).toBeVisible() // the game starts in a random category: choose the fairytale one
    await page.getByTestId('cat-fairytale').click()
    await expect(page.getByTestId('coloring')).toHaveAttribute('data-category', 'fairytale')
    await expect(page.getByTestId('coloring')).toHaveAttribute('data-ready', 'true')
    await expect(page.getByTestId('coloring')).toHaveAttribute('data-picture', new RegExp(`^${level}-[a-z_]+/fairytale/unicorn-\\d+-.*\\.png$`))
    await pick(page, '#ff5fa2')
    await clickCanvas(page, 20, 20) // the empty margin around the page
    expect(await pixel(page, 20, 20)).toEqual([255, 95, 162])
    // The fill stayed in the margin: the middle of the picture (the unicorn or its surroundings) is not all one colour.
    const around = await page.evaluate(() => {
      const c = document.querySelector('[data-testid=paint]') as HTMLCanvasElement
      const d = c.getContext('2d')!.getImageData(0, 0, 1000, 1000).data
      let white = 0
      for (let i = 0; i < d.length; i += 4) if (d[i] === 255 && d[i + 1] === 255 && d[i + 2] === 255) white++
      return white / (d.length / 4)
    })
    expect(around).toBeGreaterThan(0.2)
  })
}

test('clicking the outline itself changes nothing', async ({ page }) => {
  await openColoring(page, 1)
  await pick(page, BLUE)
  const before = await pixel(page, 500, 500)
  // A point deep inside a line (the whole 7x7 neighbourhood is opaque; the page is a random one, its lines can be thin), so rounding cannot move the click off the line.
  const spot = await page.evaluate(() => {
    const c = document.querySelector('[data-testid=lines]') as HTMLCanvasElement
    const d = c.getContext('2d')!.getImageData(0, 0, 1000, 1000).data
    const solid = (x: number, y: number) => {
      for (let dy = -3; dy <= 3; dy += 3) for (let dx = -3; dx <= 3; dx += 3) if (d[((y + dy) * 1000 + x + dx) * 4 + 3] < 250) return false
      return true
    }
    for (let y = 20; y < 980; y += 5) for (let x = 20; x < 980; x += 5) if (solid(x, y)) return [x, y]
    return null
  })
  expect(spot).not.toBeNull()
  await clickCanvas(page, spot![0], spot![1])
  expect(await pixel(page, 500, 500)).toEqual(before)
  expect(await pixel(page, spot![0], spot![1])).toEqual([255, 255, 255])
})

test('there is only the fill button and a clear button that has to be held', async ({ page }) => {
  await openColoring(page, 1)
  await expect(page.getByTestId('tool-fill')).toHaveClass(/selected/)
  await expect(page.locator('[data-testid^="brush-"]')).toHaveCount(0)
  await pick(page, BLUE)
  await clickCanvas(page, 20, 20)
  expect(await pixel(page, 30, 30)).toEqual([94, 200, 242])
  // a short press does not clear ...
  await page.getByTestId('clear').click()
  expect(await pixel(page, 30, 30)).toEqual([94, 200, 242])
  // ... holding it does
  const box = (await page.getByTestId('clear').boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(1600)
  await page.mouse.up()
  expect(await pixel(page, 30, 30)).toEqual([255, 255, 255])
})

for (const [level, n] of [[1, 12], [2, 12], [3, 36], [4, 48]]) {
  test(`level ${level} has ${n} colours, all on the stage (the harder levels have smaller ones)`, async ({ page }) => {
    await openColoring(page, level)
    await expect(page.locator('.swatch')).toHaveCount(n)
    const stage = (await page.locator('.stage').boundingBox())!
    for (const sw of await page.locator('.swatch').all()) {
      const b = (await sw.boundingBox())!
      expect(b.width).toBeGreaterThanOrEqual((level >= 4 ? 50 : 64) * (stage.width / 1600))
      expect(b.x).toBeGreaterThanOrEqual(stage.x - 1)
      expect(b.x + b.width).toBeLessThanOrEqual(stage.x + stage.width + 1)
      expect(b.y + b.height).toBeLessThanOrEqual(stage.y + stage.height + 1)
    }
  })
}

test('the categories sit in a row at the top, between the two arrows', async ({ page }) => {
  await openColoring(page, 1)
  const cats = page.locator('.cat')
  expect(await cats.count()).toBeGreaterThanOrEqual(8)
  const first = (await cats.first().boundingBox())!
  const last = (await cats.last().boundingBox())!
  const stage = (await page.locator('.stage').boundingBox())!
  expect(first.y).toBeLessThan(stage.y + stage.height * 0.2)
  expect(Math.abs(first.y - last.y)).toBeLessThan(2) // one row
  expect(first.x).toBeGreaterThan(stage.x + stage.width * 0.1)
  expect(last.x + last.width).toBeLessThan(stage.x + stage.width * 0.9)
})

test('three fills and the check button give one star and a new picture', async ({ page }) => {
  await openColoring(page, 1)
  const first = await page.getByTestId('coloring').getAttribute('data-picture')
  await pick(page, BLUE)
  for (const [x, y] of [[20, 20], [980, 20], [20, 980]]) await clickCanvas(page, x, y)
  await page.getByTestId('done').click()
  await expect.poll(() => stars(page)).toBe(1)
  await expect(page.getByTestId('coloring')).not.toHaveAttribute('data-picture', first!, { timeout: 8000 })
})

test('mashing the check button gives one star and moves on one picture only', async ({ page }) => {
  await openColoring(page, 1)
  const first = await page.getByTestId('coloring').getAttribute('data-picture')
  await pick(page, BLUE)
  for (const [x, y] of [[20, 20], [980, 20], [20, 980]]) await clickCanvas(page, x, y)
  for (let i = 0; i < 6; i++) await page.getByTestId('done').click({ force: true })
  await page.waitForTimeout(4500)
  expect(await stars(page)).toBe(1)
  await page.getByTestId('prev').click()
  await expect(page.getByTestId('coloring')).toHaveAttribute('data-picture', first!) // moved on exactly one picture, so one step back is the first again
})

test('the check button gives no star before the picture has been coloured a little', async ({ page }) => {
  await openColoring(page, 1)
  await page.getByTestId('done').click()
  await page.waitForTimeout(500)
  expect(await stars(page)).toBe(0)
})

test('categories and arrows change the picture', async ({ page }) => {
  await openColoring(page, 1)
  const first = await page.getByTestId('coloring').getAttribute('data-picture')
  await page.getByTestId('next').click()
  await expect(page.getByTestId('coloring')).not.toHaveAttribute('data-picture', first!)
  await page.getByTestId('cat-animals').click()
  await expect(page.getByTestId('coloring')).toHaveAttribute('data-category', 'animals')
  await page.getByTestId('cat-fairytale').click()
  await expect(page.getByTestId('coloring')).toHaveAttribute('data-category', 'fairytale')
})

test('the pictures come in a random order and none repeats until all have been shown', async ({ page }) => {
  await openColoring(page, 1)
  const picture = () => page.getByTestId('coloring').getAttribute('data-picture')
  const seen = [await picture()]
  for (let i = 0; i < 9; i++) {
    await page.getByTestId('next').click()
    await expect(page.getByTestId('coloring')).not.toHaveAttribute('data-picture', seen[seen.length - 1]!)
    seen.push(await picture())
  }
  expect(new Set(seen).size).toBe(10) // all ten of level 1, each once
  expect([...seen].sort()).not.toEqual(seen) // and not in the alphabetical order of the files
  // another seed starts with another picture
  const starts = new Set<string | null>([seen[0]])
  for (const seed of [2, 3, 4, 5]) {
    await page.goto(`?seed=${seed}#/game/coloring/1`)
    await expect(page.getByTestId('coloring')).toHaveAttribute('data-ready', 'true')
    starts.add(await picture())
  }
  expect(starts.size).toBeGreaterThan(1)
})

test('the picture is saved and restored after a reload', async ({ page }) => {
  await openColoring(page, 1)
  await pick(page, BLUE)
  await clickCanvas(page, 20, 20)
  await page.waitForTimeout(900)
  await page.reload()
  await expect(page.getByTestId('coloring')).toHaveAttribute('data-ready', 'true')
  expect(await pixel(page, 30, 30)).toEqual([94, 200, 242])
})

for (const [w, h] of [[1280, 720], [1920, 1080]]) {
  test(`the canvas and the palette lie inside the stage at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await openColoring(page, 1)
    const stage = (await page.locator('.stage').boundingBox())!
    for (const id of ['canvas', 'swatch-0', 'swatch-11', 'done', 'cat-fairytale']) {
      const b = (await page.getByTestId(id).boundingBox())!
      expect(b.x, id).toBeGreaterThanOrEqual(stage.x - 1)
      expect(b.y, id).toBeGreaterThanOrEqual(stage.y - 1)
      expect(b.x + b.width, id).toBeLessThanOrEqual(stage.x + stage.width + 1)
      expect(b.y + b.height, id).toBeLessThanOrEqual(stage.y + stage.height + 1)
    }
  })
}
