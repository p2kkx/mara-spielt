import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/random'
import { COLS, ROWS, canMove, tailAngle, facing, heading, newSnake, placeApple, speedMs, steer, step } from './snake'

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
  it('a one-segment snake looks the way it last moved, not always right', () => {
    let s = newSnake(rng())
    expect(facing(s)).toBe('right')
    expect(facing(s, 'up')).toBe('up') // the creeping snake looks where the child chose before its first step
    for (const d of ['up', 'left', 'down'] as const) {
      s = step(s, d, rng()).state
      expect(s.body).toHaveLength(1)
      expect(facing(s)).toBe(d)
    }
  })
  it('turns away from a wall by itself, to the side with more room (away from its body)', () => {
    // free field: going straight on stays straight on
    expect(steer(snake([[3, 3]], [9, 9]), 'up')).toBe('up')
    // at the top wall, right would be a free pocket closed in by its body: it turns left, into the open
    const pocket = snake([[5, 0], [5, 1], [5, 2], [6, 2], [7, 2], [7, 1], [7, 0], [8, 0]], [9, 9])
    expect(steer(pocket, 'up')).toBe('left')
    expect(steer({ ...pocket, body: pocket.body.map((c) => ({ x: COLS - 1 - c.x, y: c.y })) }, 'up')).toBe('right')
    // in a corner only one side is free
    expect(steer(snake([[0, 0], [0, 1]], [9, 9]), 'up')).toBe('right')
    // its own body ahead is not avoided: biting itself ends the run
    const loop = snake([[2, 2], [3, 2], [3, 3], [2, 3], [1, 3]], [9, 9])
    expect(steer(loop, 'down')).toBe('down')
    // wall ahead and both sides taken: no way out, step reports it
    const stuck = snake([[0, 2], [1, 2], [1, 1], [0, 1], [0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [2, 3], [1, 3], [0, 3], [0, 4]], [9, 9])
    expect(steer(stuck, 'left')).toBe('left')
    expect(step(stuck, 'left', rng()).result).toBe('blocked')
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
  it('creeps a tiny bit faster with every step, very gently', () => {
    expect(speedMs(0, 30)).toBeLessThan(speedMs(0, 0))
    expect(speedMs(0, 0) - speedMs(0, 50)).toBeLessThanOrEqual(150) // a minute of creeping: hardly noticeable
    expect(speedMs(0, 10000)).toBe(450)
  })
})

describe('stuck', () => {
  it('a snake that can still turn somewhere is not stuck; one boxed in by walls and its body is', () => {
    const free = { body: [{ x: 3, y: 3 }], apple: { x: 0, y: 0 }, eaten: 0, facing: 'right' as const }
    expect(canMove(free)).toBe(true)
    // in the top left corner, its own body below and to the right: nowhere to go
    const boxed = { body: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }, { x: 0, y: 2 }], apple: { x: 5, y: 5 }, eaten: 4, facing: 'up' as const }
    expect(canMove(boxed)).toBe(false)
  })
})

describe('tail', () => {
  it('the tail tip points away from the body', () => {
    const angle = (prev: { x: number; y: number }, tail: { x: number; y: number }) => tailAngle({ body: [{ x: 9, y: 9 }, prev, tail], apple: { x: 0, y: 0 }, eaten: 0 })
    expect(angle({ x: 3, y: 3 }, { x: 4, y: 3 })).toBe(0) // tail right of the body
    expect(angle({ x: 3, y: 3 }, { x: 2, y: 3 })).toBe(180)
    expect(angle({ x: 3, y: 3 }, { x: 3, y: 4 })).toBe(90)
    expect(angle({ x: 3, y: 3 }, { x: 3, y: 2 })).toBe(-90)
  })
})

import { segmentLook } from './snake'
describe('segmentLook', () => {
  const at = (...c: number[][]) => ({ body: c.map(([x, y]) => ({ x, y })), apple: { x: 9, y: 9 }, eaten: 0 })
  it('turns straight pieces and picks the bend by the sides it joins', () => {
    expect(segmentLook(at([2, 1], [1, 1], [0, 1]), 1)).toEqual({ kind: 'body', rot: 0 })
    expect(segmentLook(at([1, 2], [1, 1], [1, 0]), 1)).toEqual({ kind: 'body', rot: 90 })
    expect(segmentLook(at([0, 1], [1, 1], [1, 2]), 1)).toEqual({ kind: 'corner', rot: 0 }) // left + bottom
    expect(segmentLook(at([0, 1], [1, 1], [1, 0]), 1)).toEqual({ kind: 'corner', rot: 90 }) // top + left
    expect(segmentLook(at([2, 1], [1, 1], [1, 0]), 1)).toEqual({ kind: 'corner', rot: 180 }) // right + top
    expect(segmentLook(at([2, 1], [1, 1], [1, 2]), 1)).toEqual({ kind: 'corner', rot: 270 }) // bottom + right
  })
})
