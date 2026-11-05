import { describe, expect, it } from 'vitest'
import { fitScale } from './fit'

describe('fitScale', () => {
  it('fits exactly at the stage size', () => {
    expect(fitScale(1600, 1000)).toEqual({ scale: 1, offsetX: 0, offsetY: 0 })
  })
  it('letterboxes vertically when too narrow', () => {
    expect(fitScale(800, 1000)).toEqual({ scale: 0.5, offsetX: 0, offsetY: 250 })
  })
  it('letterboxes horizontally when too wide', () => {
    expect(fitScale(3200, 1000)).toEqual({ scale: 1, offsetX: 800, offsetY: 0 })
  })
  it('never returns a zero or negative scale for a collapsed window', () => {
    expect(fitScale(0, 0).scale).toBeGreaterThan(0)
  })
})
