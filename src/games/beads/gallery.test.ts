import { describe, expect, it, vi } from 'vitest'

vi.mock('../../content/gallery.json', () => ({ default: { disabled: { coloring: [], puzzle: [], pricking: [], beads: ['heart', 'smiley'] } } }))
const { TEMPLATES, nextTemplate } = await import('./logic')

describe('nextTemplate with switched-off templates', () => {
  it('never picks a switched-off picture', () => {
    for (let i = 0; i < 300; i++) expect(['heart', 'smiley']).not.toContain(TEMPLATES[1][nextTemplate(1, Math.random)].name)
  })
  it('keeps glyph templates on', () => {
    const kinds = new Set(Array.from({ length: 300 }, () => TEMPLATES[1][nextTemplate(1, Math.random)].kind ?? 'picture'))
    expect(kinds.has('glyph')).toBe(true)
  })
})
