import { expect, test } from '@playwright/test'
import { createProfile } from './helpers'

test('after wrong answers (the right tile glows) and then a right answer, the number tiles work with the mouse again', async ({ page }) => {
  await createProfile(page, 'Mia')
  await page.goto('?seed=1#/game/maths/1')
  const game = page.getByTestId('maths')
  const answer = Number(await game.getAttribute('data-answer'))
  const wrong = answer === 1 ? 2 : 1
  for (let i = 0; i < 3; i++) await page.getByTestId(`pad-${wrong}`).click()
  await expect(page.getByTestId(`pad-${answer}`)).toHaveClass(/glow/)
  await page.getByTestId(`pad-${answer}`).click({ force: true })
  await expect(page.getByTestId('pad-1')).toBeDisabled()
  await expect(page.getByTestId('pad-1')).toBeEnabled({ timeout: 5000 })
})
