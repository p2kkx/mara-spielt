import { expect, test, type Page } from '@playwright/test'
import { expectInsideStage, leaveQuietly, openGame, stars } from './gamekit'

const main = (page: Page) => page.getByTestId('tiles')
const remaining = async (page: Page) => Number(await main(page).getAttribute('data-remaining'))
const open = (page: Page, level: number) => openGame(page, 'tiles', level)

type Info = { id: string; free: boolean; pic: string }
const infos = (page: Page): Promise<Info[]> =>
  page.locator('[data-testid^="tile-"]').evaluateAll((els) => els.map((e) => ({ id: e.getAttribute('data-testid')!, free: e.getAttribute('data-free') === 'true', pic: e.getAttribute('data-pic')! })))

async function freePair(page: Page): Promise<[string, string] | null> {
  const free = (await infos(page)).filter((t) => t.free)
  for (const a of free) for (const b of free) if (a.id !== b.id && a.pic === b.pic) return [a.id, b.id]
  return null
}
async function removePair(page: Page) {
  const before = await remaining(page)
  const p = (await freePair(page))!
  expect(p).toBeTruthy()
  await page.getByTestId(p[0]).click()
  await page.getByTestId(p[1]).click()
  await expect.poll(() => remaining(page)).toBe(before - 2)
}

test('level 1 has twelve tiles, six of them free to start with', async ({ page }) => {
  await open(page, 1)
  expect(await remaining(page)).toBe(12)
  expect((await infos(page)).filter((t) => t.free)).toHaveLength(6)
  await expect(page.getByTestId('caption')).toContainText('gleiche Steine')
})
for (const [level, n] of [[2, 24], [3, 36]]) {
  test(`level ${level} has ${n} tiles`, async ({ page }) => {
    await open(page, level)
    expect(await remaining(page)).toBe(n)
  })
}

test('a tile that is not free gives a hint and stays', async ({ page }) => {
  await open(page, 2)
  const blocked = (await infos(page)).find((t) => !t.free)!
  await page.getByTestId(blocked.id).click({ force: true })
  await expect(page.getByTestId('caption')).toContainText('liegt noch unter')
  expect(await remaining(page)).toBe(24)
  expect(await stars(page)).toBe(0)
})

test('two different free tiles are not removed and give a gentle hint', async ({ page }) => {
  await open(page, 1)
  const free = (await infos(page)).filter((t) => t.free)
  const a = free[0]
  const b = free.find((t) => t.pic !== a.pic)!
  await page.getByTestId(a.id).click()
  await page.getByTestId(b.id).click()
  await expect(page.getByTestId('caption')).toContainText('nicht gleich')
  expect(await remaining(page)).toBe(12)
  expect(await stars(page)).toBe(0)
})

test('the hint button glows a free pair', async ({ page }) => {
  await open(page, 2)
  await page.getByTestId('hint').click()
  await expect(page.locator('.tile.hint')).toHaveCount(2)
  const p = (await freePair(page))!
  expect(p).toBeTruthy()
})

for (const level of [1, 2, 3]) {
  test(`level ${level}: clearing the board gives exactly one star`, async ({ page }) => {
    test.setTimeout(120000)
    await open(page, level)
    const n = await remaining(page)
    for (let i = 0; i < n / 2; i++) await removePair(page).catch(async () => { if ((await remaining(page)) !== 0) throw new Error('stuck') })
    await expect.poll(() => stars(page), { timeout: 10000 }).toBe(1)
    await page.waitForTimeout(500)
    expect(await stars(page)).toBe(1)
  })
  test(`level ${level}: leaving mid-round causes no error`, async ({ page }) => leaveQuietly(page, 'tiles', level))
  for (const [w, h] of [[1280, 720], [1920, 1080]]) {
    test(`level ${level}: inside the stage at ${w}x${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h })
      await open(page, level)
      await expectInsideStage(page, 'main button')
    })
  }
}
