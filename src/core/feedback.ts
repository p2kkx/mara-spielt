/**
 * Feedback from parents. The site has no backend, so it is sent to a form service when the site is
 * built with `VITE_FEEDBACK_URL` (an endpoint that takes a JSON POST, e.g. Formspree), or opened as
 * an e-mail when only `VITE_FEEDBACK_EMAIL` is set. Without either, the feedback form is hidden.
 * Nothing about the child is attached: only the text, the language and the app version.
 */

export const MAX_FEEDBACK = 2000

export interface FeedbackConfig { url?: string; email?: string }
export type FeedbackWay = 'post' | 'mail' | 'none'

export function feedbackWay(c: FeedbackConfig): FeedbackWay {
  if (c.url && /^https:\/\//.test(c.url)) return 'post'
  if (c.email && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.email)) return 'mail'
  return 'none'
}

export const cleanFeedback = (text: string): string => text.trim().slice(0, MAX_FEEDBACK)

export function mailtoLink(email: string, text: string, version: string): string {
  const subject = 'Rückmeldung zu Mara spielt'
  const body = `${cleanFeedback(text)}\n\n(Version ${version})`
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

/** Posts the feedback; resolves true when the service accepted it. */
export async function postFeedback(url: string, text: string, meta: { locale: string; version: string }, doFetch: typeof fetch = fetch): Promise<boolean> {
  const message = cleanFeedback(text)
  if (!message) return false
  try {
    const res = await doFetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ message, locale: meta.locale, version: meta.version }),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    })
    return res.ok
  } catch {
    return false
  }
}
