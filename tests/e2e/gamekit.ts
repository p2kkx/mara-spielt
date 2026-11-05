import { expect, type Locator, type Page } from '@playwright/test'
import { createProfile } from './helpers'

export const stars = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('mara-spielt.save')!).profiles[0].stars as number)

/** Creates a profile and opens a game level with a fixed seed. */
export async function openGame(page: Page, id: string, level: number, extra = '') {
  await createProfile(page, 'Mia')
  await page.goto(`?seed=1${extra}#/game/${id}/${level}`)
  await expect(page.getByTestId(id)).toBeVisible()
}

export const centre = async (loc: Locator) => {
  const b = (await loc.boundingBox())!
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
}

/** Drags with the real mouse from one locator's centre to another's (or a point). */
export async function dragTo(page: Page, from: Locator, to: Locator | { x: number; y: number }) {
  const a = await centre(from)
  const b = 'boundingBox' in to ? await centre(to) : to
  await page.mouse.move(a.x, a.y)
  await page.mouse.down()
  await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 })
  await page.mouse.move(b.x, b.y, { steps: 6 })
  await page.mouse.up()
}

/** Leaves the game mid-round and checks that nothing throws afterwards. */
export async function leaveQuietly(page: Page, id: string, level: number, extra = '') {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await openGame(page, id, level, extra)
  await page.waitForTimeout(300)
  await page.getByRole('button', { name: 'Zurück' }).click()
  await page.waitForTimeout(1800)
  expect(errors).toEqual([])
}

/** Every element matching `selector` lies inside the stage. */
export async function expectInsideStage(page: Page, selector: string) {
  const stage = (await page.locator('.stage').boundingBox())!
  for (const loc of await page.locator(selector).all()) {
    const b = await loc.boundingBox()
    if (!b || b.width === 0) continue
    expect(b.x).toBeGreaterThanOrEqual(stage.x - 1)
    expect(b.y).toBeGreaterThanOrEqual(stage.y - 1)
    expect(b.x + b.width).toBeLessThanOrEqual(stage.x + stage.width + 1)
    expect(b.y + b.height).toBeLessThanOrEqual(stage.y + stage.height + 1)
  }
}
