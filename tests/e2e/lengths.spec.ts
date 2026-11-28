import { expect, test, type Page } from '@playwright/test'
import { centre, expectInsideStage } from './gamekit'
import { createProfile } from './helpers'

const cell = (page: Page, c: number, r: number) => page.getByTestId('grid').locator('.cell').nth((7 - r) * 16 + c)
async function open(page: Page) {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1&stepMs=40&starMs=0#/game/melody/4')
  await expect(page.getByTestId('lengths')).toBeVisible()
}

async function draw(page: Page, c: number, r: number, to: number) {
  const a = await centre(cell(page, c, r))
  const b = await centre(cell(page, to, r))
  await page.mouse.move(a.x, a.y)
  await page.mouse.down()
  await page.mouse.move(b.x, b.y, { steps: 6 })
  await page.mouse.up()
}

test('a tap makes a one step note, a drag to the right a longer one', async ({ page }) => {
  await open(page)
  const a = await centre(cell(page, 1, 3))
  await page.mouse.click(a.x, a.y)
  await expect(page.getByTestId('block-1-3')).toHaveAttribute('data-len', '1')
  await draw(page, 4, 5, 8)
  await expect(page.getByTestId('block-4-5')).toHaveAttribute('data-len', '5')
  await draw(page, 10, 2, 15)
  await expect(page.getByTestId('block-10-2')).toHaveAttribute('data-len', '6')
  await expect(page.getByTestId('lengths')).toHaveAttribute('data-blocks', '3')
})

test('a tap on a note removes it, a new note replaces what it overlaps in its row', async ({ page }) => {
  await open(page)
  await draw(page, 2, 4, 6)
  const a = await centre(cell(page, 4, 4))
  await page.mouse.click(a.x, a.y)
  await expect(page.getByTestId('lengths')).toHaveAttribute('data-blocks', '0')
  await draw(page, 2, 4, 6)
  await draw(page, 0, 4, 3)
  await expect(page.getByTestId('lengths')).toHaveAttribute('data-blocks', '1')
  await expect(page.getByTestId('block-0-4')).toHaveAttribute('data-len', '4')
})

test('controls lie inside the stage', async ({ page }) => {
  await open(page)
  await expectInsideStage(page, '[data-testid="clear"]')
})

test('leaving mid-round causes no error', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await open(page)
  await page.waitForTimeout(300)
  await page.getByRole('button', { name: 'Zurück' }).click()
  await page.waitForTimeout(1800)
  expect(errors).toEqual([])
})
