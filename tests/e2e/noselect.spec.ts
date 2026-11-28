import { expect, test } from '@playwright/test'
import { createProfile } from './helpers'

test('text cannot be selected and pictures cannot be dragged away', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1#/game/leftright/1')
  await expect(page.getByTestId('leftright')).toBeVisible()
  const style = await page.evaluate(() => {
    const img = document.querySelector('main img') as HTMLElement
    return { select: getComputedStyle(document.body).userSelect, drag: getComputedStyle(img).getPropertyValue('-webkit-user-drag') }
  })
  expect(style.select).toBe('none')
  expect(style.drag).toBe('none')
  // A triple click selects nothing, and a dragstart is cancelled.
  await page.mouse.click(640, 100, { clickCount: 3 })
  expect(await page.evaluate(() => window.getSelection()?.toString())).toBe('')
  const prevented = await page.evaluate(() => {
    const e = new Event('dragstart', { cancelable: true, bubbles: true })
    document.querySelector('main img')!.dispatchEvent(e)
    return e.defaultPrevented
  })
  expect(prevented).toBe(true)
})
