import { describe, expect, it } from 'vitest'
import { MAX_FEEDBACK, cleanFeedback, feedbackWay, mailtoLink, postFeedback } from './feedback'

describe('feedback', () => {
  it('posts when a form URL is set, mails when only an address is set, else is hidden', () => {
    expect(feedbackWay({ url: 'https://formspree.io/f/abc', email: 'a@b.de' })).toBe('post')
    expect(feedbackWay({ email: 'a@b.de' })).toBe('mail')
    expect(feedbackWay({ url: 'http://insecure', email: 'nope' })).toBe('none')
    expect(feedbackWay({})).toBe('none')
  })
  it('trims and limits the text', () => {
    expect(cleanFeedback('  hallo  ')).toBe('hallo')
    expect(cleanFeedback('x'.repeat(MAX_FEEDBACK + 50))).toHaveLength(MAX_FEEDBACK)
  })
  it('builds an e-mail with subject, text and version', () => {
    const link = mailtoLink('eltern@example.de', 'Tolles Spiel & so', '1.2')
    expect(link.startsWith('mailto:eltern@example.de?subject=')).toBe(true)
    expect(decodeURIComponent(link)).toContain('Tolles Spiel & so')
    expect(decodeURIComponent(link)).toContain('Version 1.2')
  })
  it('posts only the text, language and version as JSON, and reports the result', async () => {
    const calls: { url: string; init: RequestInit }[] = []
    const ok = (status: number) => (async (url: string, init: RequestInit) => { calls.push({ url, init }); return new Response('{}', { status }) }) as unknown as typeof fetch
    expect(await postFeedback('https://f.example/x', ' Hallo ', { locale: 'de', version: '1' }, ok(200))).toBe(true)
    expect(JSON.parse(calls[0].init.body as string)).toEqual({ message: 'Hallo', locale: 'de', version: '1' })
    expect(calls[0].init.credentials).toBe('omit')
    expect(await postFeedback('https://f.example/x', 'Hallo', { locale: 'de', version: '1' }, ok(500))).toBe(false)
    expect(await postFeedback('https://f.example/x', '   ', { locale: 'de', version: '1' }, ok(200))).toBe(false)
    const offline = (async () => { throw new TypeError('offline') }) as unknown as typeof fetch
    expect(await postFeedback('https://f.example/x', 'Hallo', { locale: 'de', version: '1' }, offline)).toBe(false)
  })
})
