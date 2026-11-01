<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { img } from '../../core/img'
  import { draggable, dropZone } from '../shared/drag'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import type { GameApi } from '../types'
  import { ITEM_ROW, LEVELS, SLOT_ROW, askSpeech, buildRound, matchSpeech, rowRects, winSpeech, type Round } from './logic'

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
  let celebrations = $state(0)
  let offer = $state(false)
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

  /** Dropped on a shadow: the right free one keeps the picture, anything else sends it back. */
  function drop(i: number, zone: string | null): boolean {
    dragging = null
    if (zone === null) return false
    const s = Number(zone.slice(5))
    const free = !pos.some((p) => p.slot === s)
    if (free && round.slots[s] === round.items[i].id) {
      pos[i] = { ...slotPos(s), slot: s }
      api.jingle('pop')
      api.speak(matchSpeech(round.items[i].word))
      if (pos.every((p) => p.slot !== null)) void finish()
      return true
    }
    api.jingle('gentle')
    return false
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

<main data-testid="shadow" data-level={level}>
  {#each slotRects as r, s (s)}
    <div class="slot" use:dropZone={`slot-${s}`} data-testid="slot-{s}" data-item={round.slots[s]} style:left="{r.x}px" style:top="{r.y}px" style:width="{r.w}px" style:height="{r.h}px">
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
      use:draggable={{ onStart: () => { dragging = i; order = [...order.filter((k) => k !== i), i] }, onDrop: (z) => drop(i, z), disabled: pos[i].slot !== null || offer }}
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
  .slot { position: absolute; border-radius: 40px; background: var(--card); color: var(--ink); box-shadow: 0 8px 0 var(--brand-soft); display: grid; place-items: center; }
  .shade { filter: brightness(0) opacity(0.35); }
  .item { position: absolute; cursor: grab; touch-action: none; user-select: none; }
  .item.home { transition: left 0.25s, top 0.25s; }
  .item.dragging { cursor: grabbing; filter: drop-shadow(0 14px 14px rgba(0, 0, 0, 0.3)); transition: none; }
  .item.placed { cursor: default; pointer-events: none; }
</style>
