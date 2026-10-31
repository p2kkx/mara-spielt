<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { LETTERS, pickExample, type Example } from '../../content/letters'
  import { img } from '../../core/img'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import type { GameApi } from '../types'
  import { BOARD, LEVELS, completionSpeech, isComplete, pieceSize, scatter, slotRect, snapsTo } from './logic'

  let { level, api }: { level: number; api: GameApi } = $props()

  // The level never changes while this component lives (GameHost remounts it per level).
  const spec = untrack(() => LEVELS[level - 1])
  const { w: pw, h: ph } = pieceSize(spec)
  const count = spec.cols * spec.rows
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

  interface Piece { i: number; x: number; y: number; placed: boolean }

  function newRound(): { picture: Example; pieces: Piece[] } {
    const letter = LETTERS[Math.floor(api.rng() * LETTERS.length)]
    const picture = pickExample(letter, api.rng)
    const spots = scatter(spec, api.rng)
    return { picture, pieces: spots.map((p, i) => ({ i, x: p.x, y: p.y, placed: false })) }
  }

  const first = untrack(newRound)
  let picture = $state(first.picture)
  let pieces = $state<Piece[]>(first.pieces)
  let order = $state<number[]>(Array.from({ length: count }, (_, i) => i)) // paint order, last on top
  let dragging = $state<number | null>(null)
  let grab = { dx: 0, dy: 0 }
  let celebrations = $state(0)
  let offer = $state(false)
  let root: HTMLElement
  let alive = true

  onMount(() => { api.speak(['puzzle.start']) })
  onDestroy(() => { alive = false })

  /** Pointer position in stage coordinates (the stage is scaled to the window). */
  function toStage(e: PointerEvent): { x: number; y: number } {
    const r = root.getBoundingClientRect()
    const k = r.width / 1600
    return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }
  }

  function down(e: PointerEvent, i: number) {
    if (pieces[i].placed || offer) return
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    const p = toStage(e)
    grab = { dx: p.x - pieces[i].x, dy: p.y - pieces[i].y }
    dragging = i
    order = [...order.filter((k) => k !== i), i]
  }

  function move(e: PointerEvent, i: number) {
    if (dragging !== i) return
    const p = toStage(e)
    pieces[i].x = Math.min(1600 - pw, Math.max(0, p.x - grab.dx))
    pieces[i].y = Math.min(1000 - ph, Math.max(0, p.y - grab.dy))
  }

  function up(i: number) {
    if (dragging !== i) return
    dragging = null
    if (!snapsTo(spec, i, pieces[i])) return
    const slot = slotRect(spec, i)
    pieces[i].x = slot.x
    pieces[i].y = slot.y
    pieces[i].placed = true
    api.jingle('pop')
    if (isComplete(pieces.map((p) => p.placed))) void finish()
  }

  async function finish() {
    celebrations++
    const { offerNextLevel } = api.success()
    const spoken = api.speak(completionSpeech(picture.word, api.rng))
    await Promise.all([spoken, sleep(3000)])
    if (!alive) return
    if (offerNextLevel) offer = true
    else restart()
  }

  function restart() {
    const r = newRound()
    picture = r.picture
    pieces = r.pieces
    order = Array.from({ length: count }, (_, i) => i)
    api.speak(['puzzle.start'])
  }

  const slice = (i: number) => `-${(i % spec.cols) * pw}px -${Math.floor(i / spec.cols) * ph}px`
</script>

<main bind:this={root} data-testid="puzzle" data-level={level}>
  <div class="board" style:left="{BOARD.x}px" style:top="{BOARD.y}px" style:width="{BOARD.w}px" style:height="{BOARD.h}px">
    {#if spec.ghost}
      <img class="ghost" data-testid="ghost" src={img(picture.image)} alt="" />
    {/if}
  </div>
  {#each pieces as p (p.i)}
    {@const r = slotRect(spec, p.i)}
    <div class="slot" data-testid="slot-{p.i}" style:left="{r.x}px" style:top="{r.y}px" style:width="{r.w}px" style:height="{r.h}px"></div>
  {/each}

  {#each pieces as p (p.i)}
    <div
      class="piece"
      class:placed={p.placed}
      class:dragging={dragging === p.i}
      data-testid="piece-{p.i}"
      data-placed={p.placed}
      role="presentation"
      style:left="{p.x}px"
      style:top="{p.y}px"
      style:width="{pw}px"
      style:height="{ph}px"
      style:z-index={p.placed ? 1 : 2 + order.indexOf(p.i)}
      style:background-image="url({img(picture.image)})"
      style:background-size="{BOARD.w}px {BOARD.h}px"
      style:background-position={slice(p.i)}
      onpointerdown={(e) => down(e, p.i)}
      onpointermove={(e) => move(e, p.i)}
      onpointerup={() => up(p.i)}
      onpointercancel={() => up(p.i)}
    ></div>
  {/each}

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
  {#if offer}
    <NextLevelOffer onstay={() => { offer = false; restart() }} onharder={() => api.goLevel(level + 1)} />
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; touch-action: none; }
  .board { position: absolute; border-radius: 24px; background: #fff; box-shadow: 0 0 0 8px var(--brand), 0 12px 0 8px var(--brand-soft); }
  .ghost { width: 100%; height: 100%; opacity: 0.2; }
  .slot { position: absolute; box-sizing: border-box; border: 3px dashed var(--brand); opacity: 0.5; }
  .piece { position: absolute; background-repeat: no-repeat; background-color: #fff; border-radius: 6px; box-shadow: 0 6px 14px rgba(0, 0, 0, 0.25); cursor: grab; touch-action: none; }
  .piece.dragging { cursor: grabbing; box-shadow: 0 14px 24px rgba(0, 0, 0, 0.3); }
  .piece.placed { box-shadow: none; border-radius: 0; cursor: default; pointer-events: none; }
</style>
