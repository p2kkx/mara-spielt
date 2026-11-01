import { describe, expect, it } from 'vitest'
import { createRng } from '../../core/random'
import { LEVELS, dirFromKey, hintSpeech, newState, parseMaze, pickMaze, solve, startSpeech, stepFor, winSpeech, type Dir } from './logic'

describe('levels', () => {
  it('allow one direction, then two, then all four arrows', () => {
    expect(LEVELS.map((l) => l.allowed.length)).toEqual([1, 2, 4])
    expect(LEVELS[0].allowed).toEqual(['right'])
  })

  it('every maze has a start, a goal and can be solved with the allowed arrows', () => {
    for (const level of LEVELS) {
      for (const rows of level.mazes) {
        const m = parseMaze(rows)
        const path = solve(m, level.allowed)
        expect(path, rows.join('/')).not.toBeNull()
        expect(path!.length).toBeGreaterThan(3)
        for (const d of path!) expect(level.allowed).toContain(d)
      }
    }
  })

  it('level 3 needs the up and the left arrow somewhere', () => {
    const used = new Set<Dir>()
    for (const rows of LEVELS[2].mazes) for (const d of solve(parseMaze(rows), LEVELS[2].allowed)!) used.add(d)
    expect(used.has('up')).toBe(true)
    expect(used.has('left')).toBe(true)
  })
})

describe('keys', () => {
  it('maps the arrow keys and ignores everything else', () => {
    expect(dirFromKey('ArrowUp')).toBe('up')
    expect(dirFromKey('ArrowLeft')).toBe('left')
    expect(dirFromKey('a')).toBeNull()
    expect(dirFromKey('Enter')).toBeNull()
  })
})

describe('stepFor', () => {
  const maze = parseMaze(['S.#', '..G'])
  const all: Dir[] = ['up', 'down', 'left', 'right']

  it('moves into open cells and counts the move', () => {
    const r = stepFor(newState(maze), maze, 'right', all)
    expect(r.result).toBe('moved')
    expect(r.state).toMatchObject({ x: 1, y: 0, moves: 1 })
  })

  it('bumps into walls and the border without moving, and counts the bump', () => {
    const atWall = { ...newState(maze), x: 1, y: 0 }
    const r = stepFor(atWall, maze, 'right', all)
    expect(r.result).toBe('blocked')
    expect(r.state).toMatchObject({ x: 1, y: 0, bumps: 1 })
    expect(stepFor(newState(maze), maze, 'up', all).result).toBe('blocked')
  })

  it('ignores arrows that this level does not use', () => {
    const r = stepFor(newState(maze), maze, 'down', ['right'])
    expect(r.result).toBe('ignored')
    expect(r.state).toEqual(newState(maze))
  })

  it('reports the goal when it is reached', () => {
    const next = { ...newState(maze), x: 1, y: 1 }
    expect(stepFor(next, maze, 'right', all).result).toBe('goal')
  })
})

describe('pickMaze', () => {
  it('never repeats the previous maze when there is a choice', () => {
    for (let level = 1; level <= 3; level++)
      for (let seed = 1; seed <= 40; seed++) {
        const first = pickMaze(level, createRng(seed))
        expect(pickMaze(level, createRng(seed + 99), first)).not.toBe(first)
      }
  })
})

describe('speech keys (one clip per sentence)', () => {
  it('builds the keys the generator renders', () => {
    expect(startSpeech()).toEqual(['dig.start'])
    expect(hintSpeech()).toEqual(['dig.hint'])
    expect(winSpeech(() => 0)).toEqual(['praise.1'])
  })
})
