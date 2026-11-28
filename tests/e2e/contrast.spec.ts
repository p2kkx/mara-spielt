import { expect, test, type Page } from '@playwright/test'
import { createProfile } from './helpers'

/**
 * Every visible text must be readable: contrast of its colour against the first opaque background above it, at least 3.5. Text on a
 * gradient or a picture (balloons) and outlined text (the card numbers) cannot be judged this way and is skipped.
 */
async function audit(page: Page, name: string) {
  const bad = await page.evaluate(() => {
    const parse = (c: string) => { const m = c.match(/[\d.]+/g)!.map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] ?? 1 } }
    const lum = ({ r, g, b }: { r: number; g: number; b: number }) => { const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
    const bgOf = (el: Element | null): { r: number; g: number; b: number } | null => {
      for (let e = el; e; e = e.parentElement) {
        const cs = getComputedStyle(e)
        if (cs.backgroundImage !== 'none') return null
        const c = parse(cs.backgroundColor)
        if (c.a > 0.5) return c
      }
      return parse(getComputedStyle(document.documentElement).backgroundColor || 'rgb(255,255,255)')
    }
    const out: string[] = []
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = n.textContent?.trim()
      if (!text) continue
      const el = n.parentElement!
      const cs = getComputedStyle(el)
      if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) === 0) continue
      const r = el.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) continue
      const fg = parse(cs.color)
      const bg = bgOf(el)
      if (!bg || cs.webkitTextStrokeWidth !== '0px') continue
      if (el.parentElement?.querySelector(':scope > img')) continue // a letter on a picture (a balloon)
      const l1 = lum(fg), l2 = lum(bg)
      const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
      if (ratio < 3.5) out.push(`${ratio.toFixed(1)} "${text.slice(0, 40)}" <${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''}> fg=${cs.color} bg=rgb(${bg.r},${bg.g},${bg.b})`)
    }
    return out
  })
  expect(bad, `unreadable text on ${name}`).toEqual([])
}

const GAMES: [string, number][] = [
  ['letter-hunt', 5], ['numbers', 4], ['anlaut', 3], ['guess', 3], ['balloons', 3], ['coloring', 4],
  ['memory', 6], ['puzzle', 7], ['shadow', 3], ['dig', 2], ['snake', 2], ['pricking', 4], ['beads', 6],
  ['leftright', 1], ['mouse', 4], ['clock', 3], ['calendar', 3], ['counting', 5], ['maths', 5], ['sorting', 5], ['stacking', 4], ['months', 5], ['planets', 4], ['melody', 5], ['notes', 4], ['cards', 2], ['tiles', 3], ['hexfall', 3],
]
for (const [dark, theme] of [[true, 'pink'], [false, 'pink'], [true, 'blue']] as const) {
  test(`games ${dark ? 'dark' : 'light'} ${theme}`, async ({ page }) => {
    test.setTimeout(400_000)
    await createProfile(page, 'Mia')
    await page.evaluate(([d, th]) => { const s = JSON.parse(localStorage.getItem('mara-spielt.save')!); s.settings.dark = d ? 'on' : 'off'; s.settings.theme = th; localStorage.setItem('mara-spielt.save', JSON.stringify(s)) }, [dark, theme] as const)
    for (const [id, levels] of GAMES) {
      for (const level of [1, levels]) {
        await page.goto(`?seed=1&speed=0#/game/${id}/${level}`)
        await page.waitForTimeout(id === 'balloons' ? 1800 : 450)
        await audit(page, `${dark ? 'dark' : 'light'} ${theme} ${id}/${level}`)
      }
    }
  })
}

for (const dark of [true, false]) {
  test(`screens ${dark ? 'dark' : 'light'}`, async ({ page }) => {
    test.setTimeout(180_000)
    const tag = dark ? 'dark' : 'light'
    await createProfile(page, 'Mia')
    await page.evaluate((d) => { const s = JSON.parse(localStorage.getItem('mara-spielt.save')!); s.settings.dark = d ? 'on' : 'off'; s.settings.playMinutes = 10; localStorage.setItem('mara-spielt.save', JSON.stringify(s)) }, dark)
    for (const [route, name] of [['#/', 'start'], ['#/profiles', 'profiles'], ['#/home', 'home'], ['#/game/memory', 'levels'], ['#/credits', 'credits']] as const) {
      await page.goto(route); await page.reload(); await page.waitForTimeout(600); await audit(page, `${tag} ${name}`)
    }
    await page.goto('#/parent'); await page.reload(); await page.waitForTimeout(400); await audit(page, `${tag} parent gate`)
    const lock = page.getByTestId('parent-lock'); const b = (await lock.boundingBox())!
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(3300); await page.mouse.up()
    await page.waitForTimeout(400); await audit(page, `${tag} parent area`)
    await page.getByTestId('pin-set').click(); await page.waitForTimeout(200); await audit(page, `${tag} pin entry`)
    for (let i = 0; i < 2; i++) { for (const d of '2468') await page.getByTestId(`pin-new-${d}`).click(); await page.getByTestId('pin-new-ok').click() }
    await page.getByRole('button', { name: 'Zurück' }).click(); await page.getByTestId('lock').click(); await page.waitForTimeout(300)
    await audit(page, `${tag} pin lock`)
    await page.getByTestId('pin-forgot').click(); await page.waitForTimeout(200); await audit(page, `${tag} pin forgot`)
    await page.goto('#/home'); await page.waitForTimeout(400)
    await page.getByTestId('time-left').click(); await page.waitForTimeout(300); await audit(page, `${tag} timer panel`)
  })
}
