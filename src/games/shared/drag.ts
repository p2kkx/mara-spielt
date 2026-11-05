/** One shared drag helper for all drag games: pointer capture, one pointer at a time, stage coordinates. */
export interface ZoneRect { id: string; x: number; y: number; w: number; h: number }
export interface Point { x: number; y: number }

/** The zone containing `p` (the smallest one when zones overlap), or null. `slack` grows every zone by that many px. */
export function zoneAt(p: Point, zones: ZoneRect[], slack = 0): string | null {
  let best: ZoneRect | null = null
  for (const z of zones) {
    if (p.x < z.x - slack || p.x > z.x + z.w + slack || p.y < z.y - slack || p.y > z.y + z.h + slack) continue
    if (!best || z.w * z.h < best.w * best.h) best = z
  }
  return best ? best.id : null
}

const zones = new Map<HTMLElement, string>()
/** Marks an element as a drop target: `use:dropZone={'box-1'}`. */
export function dropZone(node: HTMLElement, id: string) {
  zones.set(node, id)
  return {
    update(next: string) { zones.set(node, next) },
    destroy() { zones.delete(node) },
  }
}

/** Pointer id of the drag that runs right now; a second finger or button is ignored meanwhile. */
let activePointer: number | null = null

export interface DragOptions {
  /** Called on release with the zone under the piece centre (or null). Return true when the piece was accepted: the owner has then moved it, otherwise it flies back. */
  onDrop: (zone: string | null, centre: Point, delta: Point) => boolean | void
  onStart?: () => void
  disabled?: boolean
  /** Extra px around every zone that still count as a hit. */
  slack?: number
}

export function draggable(node: HTMLElement, opts: DragOptions) {
  let o = opts
  let start: Point | null = null
  let id: number | null = null
  let delta: Point = { x: 0, y: 0 }

  const stage = () => (node.closest('.stage') as HTMLElement | null) ?? document.body
  const scale = () => { const r = stage().getBoundingClientRect(); return { k: r.width / 1600 || 1, left: r.left, top: r.top } }
  const toStage = (cx: number, cy: number): Point => { const s = scale(); return { x: (cx - s.left) / s.k, y: (cy - s.top) / s.k } }

  function down(e: PointerEvent) {
    if (o.disabled || activePointer !== null || e.button > 0) return
    activePointer = id = e.pointerId
    try { node.setPointerCapture(e.pointerId) } catch { /* synthetic pointer */ }
    start = toStage(e.clientX, e.clientY)
    delta = { x: 0, y: 0 }
    node.style.transition = 'none'
    node.style.zIndex = '60'
    node.classList.add('dragging')
    o.onStart?.()
    e.preventDefault()
  }
  function move(e: PointerEvent) {
    if (e.pointerId !== id || !start) return
    const p = toStage(e.clientX, e.clientY)
    delta = { x: p.x - start.x, y: p.y - start.y }
    node.style.transform = `translate(${delta.x}px, ${delta.y}px)`
  }
  function end(e: PointerEvent) {
    if (e.pointerId !== id || !start) return
    activePointer = null
    id = null
    node.classList.remove('dragging')
    const r = node.getBoundingClientRect()
    const centre = toStage(r.left + r.width / 2, r.top + r.height / 2)
    const rects: ZoneRect[] = [...zones].map(([el, zid]) => {
      const b = el.getBoundingClientRect(), a = toStage(b.left, b.top), k = scale().k
      return { id: zid, x: a.x, y: a.y, w: b.width / k, h: b.height / k }
    })
    const hit = e.type === 'pointercancel' ? null : zoneAt(centre, rects, o.slack ?? 0)
    start = null
    const accepted = o.onDrop(hit, centre, delta) === true
    if (accepted) {
      // Jump to the new place without sliding; afterwards the piece's own CSS transitions work again.
      node.style.transition = 'none'
      node.style.transform = ''
      node.style.zIndex = ''
      requestAnimationFrame(() => { void node.offsetWidth; node.style.transition = '' })
    } else {
      node.style.transition = 'transform 0.25s ease-out'
      node.style.transform = ''
      setTimeout(() => { node.style.zIndex = '' }, 260)
    }
  }
  node.addEventListener('pointerdown', down)
  node.addEventListener('pointermove', move)
  node.addEventListener('pointerup', end)
  node.addEventListener('pointercancel', end)
  node.style.touchAction = 'none'
  node.draggable = false
  return {
    update(next: DragOptions) { o = next },
    destroy() {
      if (id !== null && activePointer === id) activePointer = null
      node.removeEventListener('pointerdown', down)
      node.removeEventListener('pointermove', move)
      node.removeEventListener('pointerup', end)
      node.removeEventListener('pointercancel', end)
    },
  }
}
