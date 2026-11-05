import { beforeEach, describe, expect, it, vi } from 'vitest'
import { attachHoverSpeech } from './hoverSpeech'

function setup() {
  const node = document.createElement('button')
  document.body.append(node)
  const deps = { speak: vi.fn(), stop: vi.fn() }
  const handle = attachHoverSpeech(node, ['ui.back'], deps)
  const fire = (t: string, target: EventTarget = node) => target.dispatchEvent(new Event(t, { bubbles: true }))
  return { node, deps, handle, fire }
}

beforeEach(() => { document.body.innerHTML = '' })

describe('attachHoverSpeech', () => {
  it('does not speak when the pointer merely appears under a stationary mouse', () => {
    const { deps, fire } = setup()
    fire('pointerenter')
    expect(deps.speak).not.toHaveBeenCalled()
  })

  it('speaks once when the pointer actually moves over the element', () => {
    const { deps, fire } = setup()
    fire('pointerenter')
    fire('pointermove')
    fire('pointermove')
    expect(deps.speak).toHaveBeenCalledTimes(1)
    expect(deps.speak).toHaveBeenCalledWith(['ui.back'])
  })

  it('speaks again after the pointer left and came back', () => {
    const { deps, fire } = setup()
    fire('pointerenter'); fire('pointermove')
    fire('pointerleave')
    fire('pointerenter'); fire('pointermove')
    expect(deps.speak).toHaveBeenCalledTimes(2)
  })

  it('does not speak on focus caused by the mouse', () => {
    const { deps, fire } = setup()
    fire('pointerdown', window)
    fire('focus')
    expect(deps.speak).not.toHaveBeenCalled()
  })

  it('speaks on keyboard focus', () => {
    const { deps, fire } = setup()
    fire('keydown', window)
    fire('focus')
    expect(deps.speak).toHaveBeenCalledWith(['ui.back'])
  })

  it('stops speech when clicked, so a label never talks over the next screen', () => {
    const { deps, fire } = setup()
    fire('click')
    expect(deps.stop).toHaveBeenCalled()
  })

  it('stops reacting after destroy', () => {
    const { deps, handle, fire } = setup()
    handle.destroy()
    fire('pointerenter'); fire('pointermove')
    expect(deps.speak).not.toHaveBeenCalled()
  })
})
