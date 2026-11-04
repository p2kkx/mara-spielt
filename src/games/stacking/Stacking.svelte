<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { fade } from 'svelte/transition'
  import { speakOn } from '../../app/speakOn'
  import { img } from '../../core/img'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import { draggable, dropZone } from '../shared/drag'
  import type { GameApi } from '../types'
  import { askKey, hintSpeech, makeRound, nextRing, topple, winSpeech, type ColorName, type Round } from './logic'

  let { level, api }: { level: number; api: GameApi } = $props()
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
  const HEX: Record<ColorName, string> = { red: '#e53935', blue: '#1e88e5', yellow: '#fdd835', green: '#43a047' }

  let roundNo = 0
  let round = $state<Round>(untrack(() => makeRound(level, api.rng, 0)))
  /** Tower: block indices in stacking order. Rings: ring sizes on the peg. Line: item index -> slot. Pattern: how many answers are in. */
  let stacked = $state<number[]>([])
  let step = $state(0)
  /** Tower: the centre x of each stacked block, bottom first (where it was let go). */
  let towerX = $state<number[]>([])
  /** Tower: the part from block `from` up tips over, turning around `pivot`. */
  let falling = $state<{ from: number; side: -1 | 1; pivot: { x: number; y: number } } | null>(null)
  let glow = $state<number | string | null>(null)
  let busy = $state(false)
  let celebrations = $state(0)
  let offer = $state(false)
  let alive = true

  function begin() {
    stacked = []; towerX = []; falling = null; step = 0; glow = null
    api.speak([askKey(level)])
  }
  onMount(begin)
  onDestroy(() => { alive = false })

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
  function wrong(target: number | string) {
    api.jingle('gentle')
    api.speak(hintSpeech(level))
    glow = target
  }

  // ---- geometry
  const blockHome = (i: number) => ({ x: i % 2 === 0 ? 170 : 1210, y: 250 + Math.floor(i / 2) * 190 })
  const ringHome = (i: number) => (i < 3 ? { x: 800 + (i - 1) * 400, y: 235 } : { x: 800 + (i - 3.5) * 400, y: 345 })
  const slotX = (k: number, n: number) => 800 - (n * 250 - 20) / 2 + k * 250
  const lineHome = (i: number, n: number) => ({ x: 800 + (i - (n - 1) / 2) * 290, y: 340 })

  const BLOCK = { w: 220, h: 92 }
  const BASE = { x0: 560, x1: 1040, y: 880 }
  const blockTop = (k: number) => BASE.y - (k + 1) * BLOCK.h
  /** The block lands where it was let go (sideways); then the tower either stands or tips over like real blocks. */
  function dropBlock(i: number, zone: string | null, at: { x: number }): boolean {
    if (busy || zone !== 'tower' || round.kind !== 'tower') return false
    stacked = [...stacked, i]
    towerX = [...towerX, Math.min(1140 - BLOCK.w / 2, Math.max(460 + BLOCK.w / 2, at.x))]
    const tip = topple(towerX, BLOCK.w, BASE)
    if (!tip) {
      api.jingle('pop')
      if (stacked.length === round.colors.length) void solved()
      return true
    }
    void tipOver(tip)
    return true
  }
  async function tipOver(tip: { at: number; side: -1 | 1 }) {
    busy = true
    // Let the dropped block land first (it jumps into place without a transition for one frame), then it tips.
    await sleep(180)
    if (!alive) return
    const pivot = tip.at < 0
      ? { x: tip.side > 0 ? BASE.x1 : BASE.x0, y: BASE.y }
      : { x: towerX[tip.at] + (tip.side * BLOCK.w) / 2, y: blockTop(tip.at) }
    falling = { from: tip.at + 1, side: tip.side, pivot }
    api.jingle('gentle')
    api.speak(['stacking.tower.fall'])
    await sleep(1300)
    if (!alive) return
    // Everything goes back to the sides: build again.
    stacked = []; towerX = []; falling = null
    busy = false
  }
  function dropRing(size: number, zone: string | null): boolean {
    const r = round
    if (busy || zone !== 'peg' || r.kind !== 'rings') return false
    const want = nextRing(r.sizes, stacked.map((k) => r.sizes[k]))
    if (size === want) {
      stacked = [...stacked, r.sizes.indexOf(size)]
      glow = null
      api.jingle('pop')
      if (stacked.length === r.sizes.length) void solved()
      return true
    }
    wrong(want!)
    return false
  }
  const rank = (sizes: number[], s: number) => [...sizes].sort((a, b) => a - b).indexOf(s)
  function dropLine(i: number, zone: string | null): boolean {
    const r = round
    if (busy || zone === null || !zone.startsWith('slot-') || r.kind !== 'line') return false
    const k = Number(zone.slice(5))
    const want = rank(r.sizes, r.sizes[i])
    if (k === want && !stacked.some((j) => rank(r.sizes, r.sizes[j]) === k)) {
      stacked = [...stacked, i]
      glow = null
      api.jingle('pop')
      if (stacked.length === r.sizes.length) void solved()
      return true
    }
    wrong(want)
    return false
  }
  function pickColor(c: ColorName) {
    if (busy || offer || round.kind !== 'pattern') return
    if (c === round.next[step]) {
      glow = null
      api.jingle('pop')
      step++
      if (step === 2) void solved()
    } else wrong(round.next[step])
  }
  const ringW = (s: number) => s
</script>

<main data-testid="stacking" data-level={level} data-kind={round.kind} data-next={round.kind === 'pattern' ? round.next.join(',') : ''}>
  {#key round}
  <div class="swap" in:fade={{ delay: 300, duration: 300 }} out:fade={{ duration: 250 }}>
  {#if round.kind === 'tower'}
    <div class="zone" data-testid="drop" use:dropZone={'tower'} style:left="460px" style:top="200px" style:width="680px" style:height="720px"></div>
    <div class="base" style:left="560px" style:top="880px" style:width="480px"></div>
    {#each round.colors as c, i (i)}
      {@const k = stacked.indexOf(i)}
      {@const left = k >= 0 ? towerX[k] - BLOCK.w / 2 : blockHome(i).x}
      {@const top = k >= 0 ? blockTop(k) : blockHome(i).y}
      {@const fall = falling !== null && k >= falling.from}
      <div
        class="block"
        class:placed={k >= 0}
        class:falling={fall}
        style:left="{left}px"
        style:top="{top}px"
        style:transform-origin={fall ? `${falling!.pivot.x - left}px ${falling!.pivot.y - top}px` : null}
        style:transform={fall ? `translateY(${BASE.y - falling!.pivot.y}px) rotate(${falling!.side * 95}deg)` : null}
        style:background={HEX[c]}
        data-testid="item-{i}"
        data-placed={k >= 0}
        use:draggable={{ onDrop: (z, centre) => dropBlock(i, z, centre), disabled: k >= 0 || busy }}
      ></div>
    {/each}
  {:else if round.kind === 'rings'}
    <div class="zone" data-testid="drop" use:dropZone={'peg'} style:left="520px" style:top="380px" style:width="560px" style:height="540px"></div>
    <div class="peg" style:left="790px" style:top="440px"></div>
    <div class="base" style:left="560px" style:top="880px" style:width="480px"></div>
    {#each round.sizes as s, i (i)}
      {@const k = stacked.indexOf(i)}
      <div
        class="ring"
        class:placed={k >= 0}
        class:glow={glow === s}
        style:left="{k >= 0 ? 800 - ringW(s) / 2 : ringHome(i).x - ringW(s) / 2}px"
        style:top="{k >= 0 ? 880 - (k + 1) * 70 : ringHome(i).y}px"
        style:width="{ringW(s)}px"
        style:background="hsl({(s * 7) % 360} 80% 60%)"
        data-testid="item-{s}"
        data-placed={k >= 0}
        use:draggable={{ onDrop: (z) => dropRing(s, z), disabled: k >= 0 || busy }}
      ><span></span></div>
    {/each}
  {:else if round.kind === 'line'}
    {@const n = round.sizes.length}
    {#each round.sizes as _s, k (k)}
      <div class="slot" class:glow={glow === k} use:dropZone={`slot-${k}`} style:left="{slotX(k, n)}px" style:top="560px" data-testid="slot-{k}"></div>
    {/each}
    {#each round.sizes as s, i (i)}
      {@const k = stacked.indexOf(i)}
      {@const r = rank(round.sizes, s)}
      <img
        class="thing"
        class:placed={k >= 0}
        src={img(round.pic)}
        alt=""
        style:left="{k >= 0 ? slotX(r, n) + (230 - s) / 2 : lineHome(i, n).x - s / 2}px"
        style:top="{k >= 0 ? 800 - s : lineHome(i, n).y - s / 2}px"
        style:width="{s}px"
        style:height="{s}px"
        data-testid="item-{i}"
        data-slot={r}
        data-placed={k >= 0}
        use:draggable={{ onDrop: (z) => dropLine(i, z), disabled: k >= 0 || busy }}
      />
    {/each}
  {:else}
    {@const total = round.shown.length + 2}
    {#each round.shown as c, i (i)}
      <div class="pat" style:background={HEX[c]} style:left="{800 - (total * 140 - 20) / 2 + i * 140}px"></div>
    {/each}
    {#each round.next as c, j (j)}
      <div class="pat ghost" style:background={step > j ? HEX[c] : undefined} style:left="{800 - (total * 140 - 20) / 2 + (round.shown.length + j) * 140}px">{step > j ? '' : '?'}</div>
    {/each}
    <div class="choices">
      {#each round.choices as c (c)}
        <button class="choice" class:glow={glow === c} style:background={HEX[c]} data-testid="color-{c}" aria-label={c} use:speakOn={[`sortbox.${c}`]} onclick={() => pickColor(c)}></button>
      {/each}
    </div>
  {/if}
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
  .zone { position: absolute; border-radius: 40px; background: rgba(255, 255, 255, 0.35); box-shadow: inset 0 0 0 5px var(--brand-soft); }
  .base { position: absolute; height: 40px; border-radius: 16px; background: #c99a55; box-shadow: 0 8px 0 #9c733a; }
  .peg { position: absolute; width: 20px; height: 440px; border-radius: 10px; background: #9c733a; }
  .block { position: absolute; width: 220px; height: 90px; border-radius: 18px; cursor: grab; box-shadow: inset 0 -10px 0 rgba(0, 0, 0, 0.15), 0 5px 0 rgba(0, 0, 0, 0.12); transition: left 0.25s, top 0.25s; }
  .ring { position: absolute; height: 64px; border-radius: 32px; cursor: grab; box-shadow: inset 0 -10px 0 rgba(0, 0, 0, 0.15), 0 4px 0 rgba(0, 0, 0, 0.12); display: grid; place-items: center; transition: left 0.25s, top 0.25s; }
  .ring span { width: 40%; height: 14px; border-radius: 7px; background: rgba(255, 255, 255, 0.45); }
  .block.placed, .ring.placed, .thing.placed { cursor: default; pointer-events: none; }
  .block.falling { transition: transform 1s cubic-bezier(0.55, 0, 0.9, 0.6); }
  .ring.glow { animation: pulse 0.9s ease-in-out infinite; outline: 6px solid #ffe38a; }
  .slot { position: absolute; width: 230px; height: 240px; border-radius: 28px; background: rgba(255, 255, 255, 0.6); box-shadow: inset 0 -8px 0 var(--brand-soft); }
  .slot.glow { background: #ffe38a; animation: pulse 0.9s ease-in-out infinite; }
  .thing { position: absolute; cursor: grab; user-select: none; transition: left 0.25s, top 0.25s; }
  .pat { position: absolute; top: 300px; width: 120px; height: 120px; border-radius: 24px; box-shadow: inset 0 -10px 0 rgba(0, 0, 0, 0.15); display: grid; place-items: center; font-size: 72px; font-weight: 700; color: #aaa; }
  .pat.ghost { background: var(--card); box-shadow: inset 0 0 0 6px #f5a000; color: #f5a000; }
  .choices { position: absolute; left: 0; right: 0; top: 640px; display: flex; justify-content: center; gap: 50px; }
  .choice { width: 150px; height: 150px; border-radius: 32px; box-shadow: inset 0 -12px 0 rgba(0, 0, 0, 0.15), 0 8px 0 var(--brand-soft); }
  .choice.glow { animation: pulse 0.8s ease-in-out infinite; outline: 8px solid #ffe38a; }
  :global(.block.dragging, .ring.dragging, .thing.dragging) { filter: drop-shadow(0 14px 14px rgba(0, 0, 0, 0.3)); cursor: grabbing; }
  @keyframes pulse { 50% { transform: scale(1.07); } }
</style>
