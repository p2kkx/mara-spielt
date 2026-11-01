import { describe, expect, it } from 'vitest'
import { isPngDataUrl } from './saved'

describe('isPngDataUrl', () => {
  it('accepts a PNG data URL', () => {
    expect(isPngDataUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(true)
  })

  it('rejects anything else: other types, web addresses, scripts, non-strings', () => {
    for (const v of ['https://example.com/a.png', 'http://x/y', 'data:image/svg+xml,<svg/>', 'data:text/html,<b>', 'javascript:alert(1)', '', 'data:image/png,notbase64', null, undefined, 42, {}]) {
      expect(isPngDataUrl(v), String(v)).toBe(false)
    }
  })
})
