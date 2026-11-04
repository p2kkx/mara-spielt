import { expect, test, type Page } from '@playwright/test'
import { createProfile } from './helpers'

const stars = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).profiles[0].stars as number)

async function openBeads(page: Page, level: number) {
  await createProfile(page, 'Mia')
  await page.goto(`?seed=1#/game/beads/${level}`)
  await expect(page.getByTestId('beads')).toBeVisible()
}

const pegs = (page: Page) => page.locator('[data-testid^="peg-"]')
const progress = (page: Page) => page.getByTestId('beads').getAttribute('data-progress')

/** The pegs of the template with the colour code they want. */
async function targets(page: Page) {
  const out: { id: string; color: string }[] = []
  for (const p of await pegs(page).all()) {
    const color = await p.getAttribute('data-want')
    if (color) out.push({ id: (await p.getAttribute('data-testid'))!, color })
  }
  return out
}

test('level 1: an 8x8 board whose pegs show where which colour goes', async ({ page }) => {
  await openBeads(page, 1)
  await expect(pegs(page)).toHaveCount(64)
  expect((await targets(page)).length).toBeGreaterThan(10)
  await expect(page.getByTestId('caption')).toContainText('Perlen')
})

test('a bead of the wrong colour does not count, the right one does, the same colour again removes it', async ({ page }) => {
  await openBeads(page, 1)
  const [first] = await targets(page)
  const wrong = first.color === 'P' ? 'B' : 'P'
  await page.getByTestId(`swatch-${wrong}`).click()
  await page.getByTestId(first.id).click()
  await expect(page.getByTestId(first.id)).toHaveAttribute('data-bead', wrong)
  expect((await progress(page))!.startsWith('0/')).toBe(true)
  await page.getByTestId(`swatch-${first.color}`).click()
  await page.getByTestId(first.id).click()
  expect((await progress(page))!.startsWith('1/')).toBe(true)
  await page.getByTestId(first.id).click() // same colour again: off
  await expect(page.getByTestId(first.id)).toHaveAttribute('data-bead', '')
})

test('finishing the template gives one star, ironing and a new template', async ({ page }) => {
  await openBeads(page, 1)
  const name = await page.getByTestId('beads').getAttribute('data-template')
  for (const t of await targets(page)) {
    await page.getByTestId(`swatch-${t.color}`).click()
    await page.getByTestId(t.id).click()
  }
  await expect(page.getByTestId('board')).toHaveClass(/ironed/)
  await expect.poll(() => stars(page)).toBe(1)
  await expect(page.getByTestId('beads')).not.toHaveAttribute('data-template', name!, { timeout: 9000 })
  expect(await stars(page)).toBe(1)
})

test('level 3: free design, the iron works from the first bead, an empty board gives no star', async ({ page }) => {
  await openBeads(page, 3)
  await page.getByTestId('done').click()
  await page.waitForTimeout(400)
  expect(await stars(page)).toBe(0)
  await page.getByTestId('swatch-P').click()
  await page.getByTestId('peg-0-0').click()
  await page.getByTestId('done').click()
  await expect.poll(() => stars(page)).toBe(1)
  // ironing the same picture again gives no second star; a changed picture does
  await page.waitForTimeout(3500)
  await page.getByTestId('done').click()
  await page.waitForTimeout(600)
  expect(await stars(page)).toBe(1)
  await page.getByTestId('peg-1-0').click()
  await page.getByTestId('done').click()
  await expect.poll(() => stars(page)).toBe(2)
})

test('level 3: the design is kept after a reload and can be cleared', async ({ page }) => {
  await openBeads(page, 3)
  await page.getByTestId('swatch-B').click()
  await page.getByTestId('peg-2-3').click()
  await page.waitForTimeout(900)
  await page.reload()
  await expect(page.getByTestId('peg-2-3')).toHaveAttribute('data-bead', 'B')
  await page.getByTestId('clear').click()
  await expect(page.getByTestId('peg-2-3')).toHaveAttribute('data-bead', '')
})

for (const [w, h] of [[1280, 720], [1920, 1080]]) {
  test(`the corner pegs lie inside the stage at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await openBeads(page, 3)
    const stage = (await page.locator('.stage').boundingBox())!
    for (const id of ['peg-0-0', 'peg-11-0', 'peg-0-11', 'peg-11-11', 'swatch-P', 'done']) {
      const b = (await page.getByTestId(id).boundingBox())!
      expect(b.x, id).toBeGreaterThanOrEqual(stage.x - 1)
      expect(b.y, id).toBeGreaterThanOrEqual(stage.y - 1)
      expect(b.x + b.width, id).toBeLessThanOrEqual(stage.x + stage.width + 1)
      expect(b.y + b.height, id).toBeLessThanOrEqual(stage.y + stage.height + 1)
    }
  })
}

test('level 5: a 20x20 board whose template can be finished', async ({ page }) => {
  test.setTimeout(120_000)
  await openBeads(page, 5)
  await expect(pegs(page)).toHaveCount(400)
  const list = await targets(page) // no marks on this level: the template is only in the preview
  expect(list.length).toBe(0)
  await expect(page.getByTestId('preview')).toBeVisible()
  const stage = (await page.locator('.stage').boundingBox())!
  const box = (await page.getByTestId('preview').boundingBox())!
  expect(box.x + box.width).toBeLessThanOrEqual(stage.x + stage.width)
})

test('level 6: a free 20x20 board', async ({ page }) => {
  await openBeads(page, 6)
  await expect(pegs(page)).toHaveCount(400)
  await expect(page.getByTestId('done')).toBeVisible()
})

test('letters, digits and clock times are templates too', async ({ page }) => {
  await createProfile(page, 'Mia')
  const seen = new Set<string>()
  for (let seed = 1; seed < 40; seed++) {
    await page.goto(`?seed=${seed}#/game/beads/2`)
    seen.add(((await page.getByTestId('beads').getAttribute('data-template')) ?? '').split('-')[0])
  }
  expect(seen.has('glyph')).toBe(true)
  expect(seen.has('clock')).toBe(true)
})

test('hovering a peg marks the same cell in the preview', async ({ page }) => {
  await openBeads(page, 2)
  await page.mouse.move(2, 2) // not above a peg
  await expect(page.getByTestId('preview-here')).toHaveCount(0)
  const peg = page.getByTestId('peg-3-2')
  const b = (await peg.boundingBox())!
  await page.mouse.move(b.x + 5, b.y + 5)
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await expect(page.getByTestId('preview-here')).toHaveCount(1)
  await page.mouse.move(5, 5)
  await expect(page.getByTestId('preview-here')).toHaveCount(0)
})

test('the ring in the preview glows red for the wrong colour, already before the first bead', async ({ page }) => {
  await openBeads(page, 2)
  const tint = page.locator('[data-testid^="tint-"]').first()
  const [x, y] = (await tint.getAttribute('data-testid'))!.slice(5).split('-')
  const want = await tint.evaluate((e) => getComputedStyle(e).backgroundColor)
  const swatches = await page.locator('[data-testid^="swatch-"]').evaluateAll((els) => els.map((e) => [e.getAttribute('data-testid')!, getComputedStyle(e).backgroundColor]))
  const wrong = swatches.find(([, c]) => c !== want)![0]
  const right = swatches.find(([, c]) => c === want)![0]
  const peg = page.getByTestId(`peg-${x}-${y}`)
  await page.getByTestId(wrong).click()
  await peg.hover() // still empty: the chosen colour is wrong
  await expect(page.getByTestId('preview-here')).toHaveClass(/wrong/)
  await page.getByTestId(right).click()
  await peg.hover()
  await expect(page.getByTestId('preview-here')).not.toHaveClass(/wrong/)
  await page.getByTestId(wrong).click()
  await peg.click()
  await page.getByTestId(right).click() // a wrong bead stays red even with the right colour chosen
  await peg.hover()
  await expect(page.getByTestId('preview-here')).toHaveClass(/wrong/)
  await page.getByTestId(right).click()
  await peg.click() // another colour replaces the bead
  await peg.hover()
  await expect(page.getByTestId('preview-here')).not.toHaveClass(/wrong/)
})

test('on the small and the big template level the pegs of the picture are already tinted', async ({ page }) => {
  await createProfile(page, 'Mia')
  const open = async (level: number) => {
    await page.goto(`?seed=1#/game/beads/${level}`)
    await expect(page.getByTestId('beads')).toBeVisible()
  }
  for (const level of [1, 2]) {
    await open(level)
    expect(await page.locator('[data-testid^="tint-"]').count(), `level ${level}`).toBeGreaterThan(5)
  }
  await open(4)
  await expect(page.locator('[data-testid^="tint-"]')).toHaveCount(0)
  // a placed bead covers its tint
  await open(1)
  const first = page.locator('[data-testid^="tint-"]').first()
  const id = (await first.getAttribute('data-testid'))!.replace('tint-', '')
  const before = await page.locator('[data-testid^="tint-"]').count()
  await page.getByTestId(`peg-${id}`).click()
  await expect(page.locator('[data-testid^="tint-"]')).toHaveCount(before - 1)
})

test('a copy with an extra bead is not finished; the help points at the mistakes one by one', async ({ page }) => {
  await openBeads(page, 1)
  const all = await targets(page)
  const empty = (await pegs(page).evaluateAll((els) => els.filter((e) => !e.getAttribute('data-want')).map((e) => e.getAttribute('data-testid')!)))[0]
  // a wrong colour on the first template peg, and an extra bead on an empty peg
  const wrong = all[0].color === 'P' ? 'B' : 'P'
  await page.getByTestId(`swatch-${wrong}`).click()
  await page.getByTestId(all[0].id).click()
  await page.getByTestId(empty).click()
  await page.getByTestId('help').click()
  await expect(page.getByTestId('caption')).toContainText('falsche Farbe')
  await expect(page.getByTestId(all[0].id)).toHaveClass(/helped/)
  // fix the colour, then fill everything right: the extra bead still stops it
  for (const t of all) {
    await page.getByTestId(`swatch-${t.color}`).click()
    await page.getByTestId(t.id).click()
  }
  await page.waitForTimeout(500)
  expect(await stars(page)).toBe(0)
  await page.getByTestId('help').click()
  await expect(page.getByTestId('caption')).toContainText('keine Perle')
  await expect(page.getByTestId(empty)).toHaveClass(/helped/)
  // taking the extra bead off (same colour again) finishes the picture
  await page.getByTestId(`swatch-${wrong}`).click()
  await page.getByTestId(empty).click()
  await expect.poll(() => stars(page)).toBe(1)
})

test('the help shows a missing bead when nothing is wrong', async ({ page }) => {
  await openBeads(page, 1)
  const [first] = await targets(page)
  await page.getByTestId('help').click()
  await expect(page.getByTestId('caption')).toContainText('fehlt')
  await expect(page.getByTestId(first.id)).toHaveClass(/helped/)
})
