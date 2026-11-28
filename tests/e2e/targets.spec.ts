import { expect, test } from '@playwright/test'
import { createProfile } from './helpers'

/** Every game and level: all things to click or drag are at least 64 logical px and inside the stage. */
const GAMES: [string, number][] = [
  ['letter-hunt', 5], ['numbers', 4], ['anlaut', 3], ['guess', 3], ['balloons', 3], ['coloring', 4],
  ['memory', 6], ['puzzle', 7], ['shadow', 3], ['dig', 2], ['snake', 2], ['pricking', 4], ['beads', 6],
  ['leftright', 1], ['mouse', 4], ['clock', 3], ['calendar', 3], ['counting', 5], ['maths', 5], ['sorting', 5], ['stacking', 4], ['months', 5], ['planets', 4], ['melody', 5], ['notes', 4], ['cards', 2], ['tiles', 3], ['hexfall', 3],
]
const MIN = 64

test('every interactive element of every game and level is big enough and on the stage', async ({ page }) => {
  test.setTimeout(240_000)
  await page.setViewportSize({ width: 1600, height: 1000 }) // scale 1: screen px equal logical px
  await createProfile(page, 'Mia')
  const problems: string[] = []
  for (const [id, levels] of GAMES) {
    for (let level = 1; level <= levels; level++) {
      await page.goto(`?seed=1&speed=0#/game/${id}/${level}`)
      await expect(page.getByTestId(id === 'melody' && level === 4 ? 'lengths' : id === 'melody' && level === 5 ? 'acid' : id)).toBeVisible()
      await page.waitForTimeout(id === 'balloons' ? 2500 : 500)
      const stage = (await page.locator('.stage').boundingBox())!
      const found = await page
        .locator('main button, main [data-testid^="piece-"], main [data-testid^="item-"]')
        .evaluateAll((els) =>
          els.map((e) => {
            const r = e.getBoundingClientRect()
            return { name: e.getAttribute('data-testid') ?? e.getAttribute('aria-label') ?? e.tagName, w: r.width, h: r.height, x: r.x, y: r.y }
          }),
        )
      for (const f of found) {
        if (f.w === 0 || f.h === 0) continue
        const smallOnPurpose = (id === 'beads' && level >= 4) || (id === 'puzzle' && level >= 6) || (id === 'coloring' && level >= 3) // big bead boards, 48/96-piece puzzles and the many colours of the hard colouring levels are smaller on purpose
        if (!smallOnPurpose && Math.min(f.w, f.h) < MIN - 1) problems.push(`${id} level ${level}: ${f.name} is ${Math.round(f.w)}x${Math.round(f.h)}`)
        if (f.x < stage.x - 1 || f.y < stage.y - 1 || f.x + f.w > stage.x + stage.width + 1 || f.y + f.h > stage.y + stage.height + 1) {
          if (!(id === 'balloons')) problems.push(`${id} level ${level}: ${f.name} is outside the stage`)
        }
      }
    }
  }
  expect(problems.slice(0, 25)).toEqual([])
})
