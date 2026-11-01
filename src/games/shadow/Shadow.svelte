<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { img } from '../../core/img'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import type { GameApi } from '../types'
  import { ITEM_ROW, LEVELS, SLOT_ROW, askSpeech, buildRound, hitSlot, matchSpeech, rowRects, winSpeech, type Rect, type Round } from './logic'

  let { level, api }: { level: number; api: GameApi } = $props()

  const n = untrack(() => LEVELS[level - 1].pairs)
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
  const slotRects = rowRects(n, SLOT_ROW)
  const itemRects = rowRects(n, ITEM_ROW)
  /** Pictures are drawn smaller than their cells so a shadow and a picture have the same size. */
  const PIC = Math.min(slotRects[0].w, slotRects[0].h) - 40

  interface Pos { x: number; y: number; slot: number | null }

  let round = $state<Round>(untrack(() => buildRound(level, api.rng)))
  let pos = $state<Pos[]>([])
  let dragging = $state<number | null>(null)
  let order = $state<number[]>([])
  let grab = { dx: 0, dy: 0 }
  let celebrations = $state(0)
  let offer = $state(false)
  let root: HTMLElement
  let alive = true

  function layout() {
    pos = round.items.map((_, i) => ({ x: itemRects[i].x + (itemRects[i].w - PIC) / 2, y: itemRects[i].y + (itemRects[i].h - PIC) / 2, slot: null }))
    order = round.items.map((_, i) => i)
  }
  layout()

  onMount(() => { api.speak(askSpeech()) })
  onDestroy(() => { alive = false })

  const start = (i: number) => ({ x: itemRects[i].x + (itemRects[i].w - PIC) / 2, y: itemRects[i].y + (itemRects[i].h - PIC) / 2 })
  const slotPos = (s: number) => ({ x: slotRects[s].x + (slotRects[s].w - PIC) / 2, y: slotRects[s].y + (slotRects[s].h - PIC) / 2 })

  function toStage(e: PointerEvent) {
    const r = root.getBoundingClientRect()
    const k = r.width / 1600
    return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }
  }

  function down(e: PointerEvent, i: number) {
    if (pos[i].slot !== null || offer) return
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    const p = toStage(e)
    grab = { dx: p.x - pos[i].x, dy: p.y - pos[i].y }
    dragging = i
    order = [...order.filter((k) => k !== i), i]
  }
  function move(e: PointerEvent, i: number) {
    if (dragging !== i) return
    const p = toStage(e)
    pos[i].x = Math.min(1600 - PIC, Math.max(0, p.x - grab.dx))
    pos[i].y = Math.min(1000 - PIC, Math.max(0, p.y - grab.dy))
  }

  function up(i: number) {
    if (dragging !== i) return
    dragging = null
    const centre = { x: pos[i].x + PIC / 2, y: pos[i].y + PIC / 2 }
    const s = hitSlot(centre, slotRects as Rect[])
    const free = s !== null && !pos.some((p) => p.slot === s)
    if (s !== null && free && round.slots[s] === round.items[i].id) {
      pos[i] = { ...slotPos(s), slot: s }
      api.jingle('pop')
      api.speak(matchSpeech(round.items[i].word))
      if (pos.every((p) => p.slot !== null)) void finish()
    } else {
      if (s !== null) api.jingle('gentle')
      pos[i] = { ...start(i), slot: null } // back to where it came from
    }
  }

  async function finish() {
    celebrations++
    const { offerNextLevel } = api.success()
    await sleep(1400)
    if (!alive) return
    api.speak(winSpeech(api.rng))
    await sleep(2200)
    if (!alive) return
    if (offerNextLevel) offer = true
    else restart()
  }

  function restart() {
    round = buildRound(level, api.rng)
    layout()
    api.speak(askSpeech())
  }
</script>

<main bind:this={root} data-testid="shadow" data-level={level}>
  {#each slotRects as r, s (s)}
    <div class="slot" data-testid="slot-{s}" data-item={round.slots[s]} style:left="{r.x}px" style:top="{r.y}px" style:width="{r.w}px" style:height="{r.h}px">
      <img class="shade" src={img(round.items.find((it) => it.id === round.slots[s])!.image)} alt="" style:width="{PIC}px" style:height="{PIC}px" />
    </div>
  {/each}

  {#each round.items as it, i (it.id)}
    <img
      class="item"
      class:dragging={dragging === i}
      class:placed={pos[i].slot !== null}
      class:home={dragging !== i}
      src={img(it.image)}
      alt=""
      data-testid="item-{it.id}"
      data-placed={pos[i].slot !== null}
      data-word={it.word}
      style:left="{pos[i].x}px"
      style:top="{pos[i].y}px"
      style:width="{PIC}px"
      style:height="{PIC}px"
      style:z-index={pos[i].slot !== null ? 1 : 2 + order.indexOf(i)}
      onpointerdown={(e) => down(e, i)}
      onpointermove={(e) => move(e, i)}
      onpointerup={() => up(i)}
      onpointercancel={() => up(i)}
      draggable="false"
    />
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
  .slot { position: absolute; border-radius: 40px; background: #fff; box-shadow: 0 8px 0 var(--brand-soft); display: grid; place-items: center; }
  .shade { filter: brightness(0) opacity(0.35); }
  .item { position: absolute; cursor: grab; touch-action: none; user-select: none; }
  .item.home { transition: left 0.25s, top 0.25s; }
  .item.dragging { cursor: grabbing; filter: drop-shadow(0 14px 14px rgba(0, 0, 0, 0.3)); transition: none; }
  .item.placed { cursor: default; pointer-events: none; }
</style>
