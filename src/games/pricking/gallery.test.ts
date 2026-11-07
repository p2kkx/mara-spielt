import { describe, expect, it, vi } from 'vitest'

vi.mock('../../content/gallery.json', () => ({ default: { disabled: { coloring: [], puzzle: [], beads: [], pricking: ['star'] } } }))
const { MOTIFS, motifKind, nextMotif } = await import('./logic')

describe('nextMotif with switched-off shapes', () => {
  it('never picks a switched-off shape, but still letters', () => {
    expect('star' in MOTIFS).toBe(true)
    const picked = Array.from({ length: 500 }, () => nextMotif(Math.random))
    expect(picked).not.toContain('star')
    expect(picked.some((n) => motifKind(n) === 'letter')).toBe(true)
  })
})
