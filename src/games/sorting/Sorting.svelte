<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { fade } from 'svelte/transition'
  import { speakOn } from '../../app/speakOn'
  import { img } from '../../core/img'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import { draggable, dropZone } from '../shared/drag'
  import type { GameApi } from '../types'
  import { COLORS, askKey, boxSpeech, hintSpeech, makeRound, winSpeech, type Box, type Look, type Round, type Thing } from './logic'

  let { level, api }: { level: number; api: GameApi } = $props()
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

  let roundNo = 0
  let round = $state<Round>(untrack(() => makeRound(level, api.rng, 0)))
  let placed = $state<Record<number, number>>({}) // thing id -> order of placing
  let glowBox = $state<string | null>(null)
  let busy = $state(false)
  let celebrations = $state(0)
  let offer = $state(false)
  let alive = true
  let glowTimer: ReturnType<typeof setTimeout> | undefined

  const size = (l: Look): { w: number; h: number } =>
    l.type === 'pic' ? { w: l.size === 'small' ? 80 : 150, h: l.size === 'small' ? 80 : 150 } : l.type === 'card' ? { w: 100, h: 130 } : { w: 120, h: 120 }

  const n = $derived(round.things.length)
  const cols = $derived(Math.ceil(n / 2))
  const home = (i: number) => ({ x: 800 + ((i % cols) - (cols - 1) / 2) * 220, y: i < cols ? 285 : 460 })
  const bw = $derived(round.boxes.length === 2 ? 640 : 480)
  const BOX_Y = 590
  const BOX_H = 340
  const boxX = (b: number) => 800 - (round.boxes.length * bw + (round.boxes.length - 1) * 40) / 2 + b * (bw + 40)

  function begin() {
    placed = {}
    glowBox = null
    api.speak([askKey(level, round)])
  }
  onMount(begin)
  onDestroy(() => { alive = false; clearTimeout(glowTimer) })

  /** Where a placed thing lies inside its box (a loose pile). */
  function pile(box: number, order: number, t: Thing) {
    const s = size(t.look)
    const cols = bw === 640 ? 4 : 3
    const col = order % cols
    const row = Math.floor(order / cols)
    const step = (bw - 320) / (cols - 1)
    return { x: boxX(box) + 160 + col * step + (150 - s.w) / 2 - 10, y: BOX_Y + 50 + row * 100 + (150 - s.h) / 2 }
  }

  async function solved() {
    busy = true
    celebrations++
    const { offerNextLevel } = api.success()
    api.speak(winSpeech(api.rng))
    await sleep(2200)
    if (!alive) return
    busy = false
    if (offerNextLevel) offer = true
    else next()
  }
  function next() {
    roundNo++
    round = makeRound(level, api.rng, roundNo)
    begin()
  }

  function drop(t: Thing, zone: string | null): boolean {
    if (busy || zone === null || !zone.startsWith('box-')) return false
    const id = zone.slice(4)
    if (id === t.box) {
      placed[t.id] = Object.keys(placed).filter((k) => round.things.find((x) => x.id === +k)!.box === id).length
      glowBox = null
      api.jingle('pop')
      if (Object.keys(placed).length === n) void solved()
      return true
    }
    api.jingle('gentle')
    api.speak(hintSpeech(round, t))
    glowBox = t.box
    clearTimeout(glowTimer)
    glowTimer = setTimeout(() => { glowBox = null }, 4000)
    return false
  }

  const boxIndex = (id: string) => round.boxes.findIndex((b) => b.id === id)
</script>

{#snippet face(look: Look | Box['label'], k: number)}
  {#if look.type === 'ball'}
    <span class="ball" style:width="{120 * k}px" style:height="{120 * k}px" style:background="radial-gradient(circle at 35% 30%, #fff8 0 12%, {COLORS[look.color]} 45%, {COLORS[look.color]}cc)"></span>
  {:else if look.type === 'pic'}
    <img src={img(look.code)} alt="" style:width="{(look.size === 'small' ? 80 : 150) * k}px" style:height="{(look.size === 'small' ? 80 : 150) * k}px" />
  {:else if look.type === 'card'}
    <span class="card" style:width="{100 * k}px" style:height="{130 * k}px">
      {#each Array.from({ length: look.n }) as _, i}<i style:width="{26 * k}px" style:height="{26 * k}px"></i>{/each}
    </span>
  {:else if look.type === 'digit'}
    <span class="digit" style:font-size="{90 * k}px">{look.n}</span>
  {:else if look.type === 'shape'}
    <svg width={120 * k} height={120 * k} viewBox="0 0 120 120">
      {#if look.shape === 'circle'}<circle cx="60" cy="60" r="52" fill={COLORS[look.color]} />
      {:else if look.shape === 'square'}<rect x="10" y="10" width="100" height="100" rx="12" fill={COLORS[look.color]} />
      {:else}<polygon points="60,8 112,108 8,108" fill={COLORS[look.color]} stroke={COLORS[look.color]} stroke-width="8" stroke-linejoin="round" />{/if}
    </svg>
  {:else}
    <svg width={120 * k} height={120 * k} viewBox="0 0 120 120">
      <circle cx="35" cy="40" r="26" fill="#9aa0a6" /><rect x="62" y="20" width="46" height="46" rx="8" fill="#b0b6bd" /><polygon points="60,112 100,52 20,52" fill="#808790" />
    </svg>
  {/if}
{/snippet}

<main data-testid="sorting" data-level={level}>
  {#key round}
  <div class="swap" in:fade={{ delay: 300, duration: 300 }} out:fade={{ duration: 250 }}>
  {#each round.boxes as b, bi (b.id)}
    <div class="box" class:glow={glowBox === b.id} use:dropZone={`box-${b.id}`} use:speakOn={[boxSpeech(b)]} style:left="{boxX(bi)}px" style:top="{BOX_Y}px" style:width="{bw}px" style:height="{BOX_H}px" data-testid="box-{b.id}">
      <div class="label">{@render face(b.label, 0.8)}</div>
    </div>
  {/each}

  {#each round.things as t, i (t.id)}
    {@const s = size(t.look)}
    {@const p = placed[t.id] !== undefined ? pile(boxIndex(t.box), placed[t.id], t) : { x: home(i).x - s.w / 2, y: home(i).y - s.h / 2 }}
    <div
      class="thing"
      class:placed={placed[t.id] !== undefined}
      style:left="{p.x}px"
      style:top="{p.y}px"
      style:width="{s.w}px"
      style:height="{s.h}px"
      data-testid="item-{t.id}"
      data-box={t.box}
      data-placed={placed[t.id] !== undefined}
      use:draggable={{ onDrop: (z) => drop(t, z), disabled: placed[t.id] !== undefined || busy }}
    >{@render face(t.look, 1)}</div>
  {/each}
  </div>
  {/key}

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
  {#if offer}
    <NextLevelOffer onstay={() => { offer = false; next() }} onharder={() => api.goLevel(level + 1)} />
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; }
  .swap { position: absolute; inset: 0; }
  .box { position: absolute; border-radius: 40px; background: #f3dcb4; box-shadow: 0 10px 0 #c99a55, inset 0 0 0 8px #e0bd85; }
  .box.glow { background: #ffe38a; animation: pulse 0.9s ease-in-out infinite; }
  .label { position: absolute; left: 24px; top: 14px; display: flex; align-items: center; justify-content: center; width: 110px; height: 110px; pointer-events: none; }
  .thing { position: absolute; display: grid; place-items: center; cursor: grab; user-select: none; }
  .thing.placed { cursor: default; pointer-events: none; transition: left 0.3s, top 0.3s; }
  .thing :global(img), .thing :global(svg), .thing :global(span) { pointer-events: none; }
  .ball { display: block; border-radius: 50%; box-shadow: 0 6px 8px rgba(0, 0, 0, 0.2); }
  .card { display: flex; flex-wrap: wrap; align-content: center; justify-content: center; gap: 8px; background: var(--card); color: var(--ink); border-radius: 16px; box-shadow: 0 5px 0 var(--brand-soft); }
  .card i { border-radius: 50%; background: var(--brand); }
  .digit { font-weight: 700; color: #6b4a1a; }
  :global(.thing.dragging) { filter: drop-shadow(0 14px 14px rgba(0, 0, 0, 0.3)); cursor: grabbing; }
  @keyframes pulse { 50% { transform: scale(1.04); } }
</style>
