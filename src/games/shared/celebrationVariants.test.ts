import { describe, expect, it } from 'vitest'
import { CELEBRATION_VARIANTS, variantsFor } from './celebrationVariants'

describe('variantsFor', () => {
  it('keeps unicorns to pink and vehicles to blue, and shares the rest', () => {
    const pink = variantsFor('pink'), blue = variantsFor('blue')
    expect(pink).toContain('gallop')
    expect(pink).not.toContain('digger')
    expect(blue).toContain('digger')
    expect(blue).not.toContain('gallop')
    expect(pink.filter((v) => blue.includes(v)).length).toBeGreaterThan(pink.length / 2)
    expect([...pink, ...blue].every((v) => CELEBRATION_VARIANTS.includes(v))).toBe(true)
  })
})
