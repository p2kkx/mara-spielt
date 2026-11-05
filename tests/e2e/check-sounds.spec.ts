import { expect, test } from '@playwright/test'

test('J and N rate clips in order and the report lists the bad one', async ({ page }) => {
  await page.goto('#/check-sounds')
  await expect(page.getByRole('button', { name: /Start/ })).toBeVisible()
  await page.keyboard.press(' ')
  const first = (await page.getByTestId('clip').getAttribute('data-id'))!
  await page.keyboard.press('j')
  const second = (await page.getByTestId('clip').getAttribute('data-id'))!
  expect(second).not.toBe(first)
  await page.keyboard.press('n')
  await page.keyboard.press('e')
  const report = await page.getByTestId('report').inputValue()
  expect(report).toContain('BAD 1')
  expect(report).toContain(`${second} |`)
  expect(report).toMatch(new RegExp(`GOOD 1\\n${first.replace('.', '\\.')}\\n`))
})

test('left arrow goes back one clip', async ({ page }) => {
  await page.goto('#/check-sounds')
  await expect(page.getByRole('button', { name: /Start/ })).toBeVisible()
  await page.keyboard.press(' ')
  const first = (await page.getByTestId('clip').getAttribute('data-id'))!
  await page.keyboard.press('j')
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByTestId('clip')).toHaveAttribute('data-id', first)
})
