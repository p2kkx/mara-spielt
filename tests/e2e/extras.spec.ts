import { expect, test } from '@playwright/test'
import { createProfile, openParent } from './helpers'

/**
 * Usage numbers and feedback. The normal run builds without addresses: both stay hidden and silent.
 * To check them switched on: VITE_STATS_URL=https://stats.example/count VITE_FEEDBACK_URL=https://feedback.example/f npx playwright test extras
 */
const configured = !!process.env.VITE_STATS_URL

test('without a counter address nothing is sent and the parent area shows no switch', async ({ page }) => {
  test.skip(configured, 'built with addresses')
  const outgoing: string[] = []
  page.on('request', (r) => { if (!r.url().startsWith('http://localhost')) outgoing.push(r.url()) })
  await createProfile(page, 'Mia')
  await page.goto('?seed=1#/game/memory/1')
  await expect(page.getByTestId('card-0')).toBeVisible()
  await page.goto('?seed=1#/home')
  await openParent(page)
  await expect(page.getByTestId('stats-section')).toHaveCount(0)
  await expect(page.getByTestId('feedback-section')).toHaveCount(0)
  expect(outgoing).toEqual([])
})

test('with a counter: a game start is counted with game and level only, and parents can switch it off', async ({ page }) => {
  test.skip(!configured, 'needs VITE_STATS_URL at build time')
  const counted: URL[] = []
  await page.route('https://stats.example/**', (route) => { counted.push(new URL(route.request().url())); return route.fulfill({ status: 200, body: '' }) })
  await createProfile(page, 'Mia')
  await page.goto('?seed=1#/game/memory/1')
  await expect(page.getByTestId('card-0')).toBeVisible()
  await expect.poll(() => counted.length).toBe(1)
  expect(counted[0].searchParams.get('p')).toBe('/game/memory/1')
  expect(counted[0].toString()).not.toContain('Mia')
  await page.goto('?seed=1#/home')
  await openParent(page)
  await page.getByTestId('stats-toggle').click()
  await page.goto('?seed=1#/game/memory/2')
  await expect(page.getByTestId('card-0')).toBeVisible()
  await page.waitForTimeout(500)
  expect(counted).toHaveLength(1)
})

test('with a feedback address: the text is posted and a thank-you shows', async ({ page }) => {
  test.skip(!process.env.VITE_FEEDBACK_URL, 'needs VITE_FEEDBACK_URL at build time')
  const bodies: unknown[] = []
  await page.route('https://feedback.example/**', (route) => { bodies.push(route.request().postDataJSON()); return route.fulfill({ status: 200, body: '{}', contentType: 'application/json' }) })
  await createProfile(page, 'Mia')
  await openParent(page)
  await expect(page.getByTestId('feedback-send')).toBeDisabled()
  await page.getByTestId('feedback-text').fill('Das Waben-Spiel ist toll!')
  await page.getByTestId('feedback-send').click()
  await expect(page.getByRole('status').filter({ hasText: 'Danke' })).toBeVisible()
  expect(bodies).toEqual([{ message: 'Das Waben-Spiel ist toll!', locale: 'de', version: expect.any(String) }])
})
