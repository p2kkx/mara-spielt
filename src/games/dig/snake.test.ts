import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/random'
import { COLS, ROWS, heading, newSnake, placeApple, speedMs, step } from './snake'

const rng = () => createRng(7)
const snake = (body: [number, number][], apple: [number, number], eaten = 0) => ({ body: body.map(([x, y]) => ({ x, y })), apple: { x: apple[0], y: apple[1] }, eaten })

describe('snake', () => {
  it('starts with one segment and an apple somewhere else', () => {
    const s = newSnake(rng())
    expect(s.body).toHaveLength(1)
    expect(s.apple).not.toEqual(s.body[0])
  })
  it('moves one cell and the body follows', () => {
    const r = step(snake([[3, 3], [2, 3]], [9, 9]), 'right', rng())
    expect(r.result).toBe('moved')
    expect(r.state.body).toEqual([{ x: 4, y: 3 }, { x: 3, y: 3 }])
  })
  it('grows when it eats the apple, and wins at the goal', () => {
    const ate = step(snake([[3, 3]], [4, 3]), 'right', rng(), 3)
    expect(ate.result).toBe('ate')
    expect(ate.state.body).toHaveLength(2)
    expect(ate.state.eaten).toBe(1)
    expect(ate.state.body.some((c) => c.x === ate.state.apple.x && c.y === ate.state.apple.y)).toBe(false)
    expect(step(snake([[3, 3]], [4, 3], 2), 'right', rng(), 3).result).toBe('won')
  })
  it('is blocked by the border and by its own body, without any penalty', () => {
    expect(step(snake([[0, 0]], [5, 5]), 'left', rng()).result).toBe('blocked')
    expect(step(snake([[COLS - 1, ROWS - 1]], [0, 0]), 'down', rng()).result).toBe('blocked')
    // a loop: the head would run into the third segment
    const loop = snake([[2, 2], [3, 2], [3, 3], [2, 3], [1, 3]], [9, 9])
    const r = step(loop, 'down', rng())
    expect(r.result).toBe('blocked')
    expect(r.state).toBe(loop)
  })
  it('may follow its own tail, and cannot turn straight back', () => {
    expect(step(snake([[2, 2], [3, 2], [3, 3], [2, 3]], [9, 9]), 'down', rng()).result).toBe('moved')
    const s = snake([[3, 3], [2, 3]], [9, 9])
    expect(heading(s)).toBe('right')
    expect(step(s, 'left', rng()).result).toBe('ignored')
  })
  it('puts apples only on free cells', () => {
    const body = Array.from({ length: COLS * ROWS - 1 }, (_, i) => ({ x: i % COLS, y: Math.floor(i / COLS) }))
    expect(placeApple(body, rng())).toEqual({ x: COLS - 1, y: ROWS - 1 })
  })
  it('creeps very slowly at first and speeds up a little with every apple, but never too fast', () => {
    expect(speedMs(0)).toBeGreaterThanOrEqual(1200)
    expect(speedMs(3)).toBeLessThan(speedMs(0))
    expect(speedMs(50)).toBeGreaterThanOrEqual(450)
  })
})
