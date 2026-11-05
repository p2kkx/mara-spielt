<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { fade } from 'svelte/transition'
  import { speakOn } from '../../app/speakOn'
  import { img } from '../../core/img'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import NumberPad from '../shared/NumberPad.svelte'
  import { draggable, dropZone } from '../shared/drag'
  import type { GameApi } from '../types'
  import { COUNT_SIZE, GAP_TILE, PANEL_A, PANEL_B, PANEL_SIZE, askSpeech, hintSpeech, makeRound, slotOf, winSpeech, type Round } from './logic'

  let { level, api }: { level: number; api: GameApi } = $props()
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

  let roundNo = 0
  let round = $state<Round>(untrack(() => makeRound(level, api.rng, undefined, 0)))
  let counted = $state<number[]>([])
  let step = $state(0)
  let filled = $state<number[]>([])
  let placed = $state<Record<number, boolean>>({})
  let glowPad = $state<number | null>(null)
  let glowPanel = $state<number | null>(null)
  let glowSlot = $state<number | null>(null)
  let pairing = $state(false)
  let busy = $state(false)
  let celebrations = $state(0)
  let offer = $state(false)
  let alive = true

  const keyChoice = (e: KeyboardEvent) => {
    if (round.kind === 'gap' && !e.repeat && /^\d$/.test(e.key) && round.choices.some((c) => c.n === +e.key)) pick(+e.key)
  }
  const padValues = $derived(round.kind === 'count' && level === 1 ? [1, 2, 3, 4, 5] : Array.from({ length: 11 }, (_, i) => i))
  const answer = $derived(
    round.kind === 'count' ? String(round.n) : round.kind === 'compare' ? String(round.answer) : round.kind === 'gap' ? round.gaps.join(',') : round.cards.join(','),
  )

  function begin() {
    counted = []; step = 0; filled = []; placed = {}
    glowPad = glowPanel = glowSlot = null
    pairing = false
    api.speak(askSpeech(round))
  }
  onMount(begin)
  onDestroy(() => { alive = false })

  function wrong(kind: 'pad' | 'panel' | 'slot', target: number) {
    api.jingle('gentle')
    api.speak(hintSpeech(round, step))
    if (kind === 'pad') glowPad = target
    else if (kind === 'panel') { glowPanel = target; pairing = true }
    else glowSlot = target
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
    round = makeRound(level, api.rng, round.id, roundNo)
    begin()
  }

  function countObject(i: number) {
    if (busy || counted.includes(i)) return
    counted = [...counted, i]
    api.speak([`numwin.${counted.length}`])
  }

  function pick(n: number) {
    if (busy || offer) return
    if (round.kind === 'count') {
      if (n === round.n) { glowPad = null; api.jingle('pop'); void solved() } else wrong('pad', round.n)
    } else if (round.kind === 'gap') {
      if (n === round.gaps[step]) {
        filled = [...filled, n]; glowPad = null; api.jingle('pop')
        step++
        if (step >= round.gaps.length) void solved()
        else api.speak(askSpeech(round))
      } else wrong('pad', round.gaps[step])
    }
  }

  function panel(side: 0 | 1) {
    if (busy || offer || round.kind !== 'compare') return
    if (side === round.answer) { glowPanel = null; api.jingle('pop'); void solved() } else wrong('panel', round.answer)
  }

  /** Order level: card geometry. */
  const CARD = { w: 150, h: 170 }
  const slotX = (k: number, n: number) => 800 - (n * 180 - 30) / 2 + k * 180
  const homeX = (i: number, n: number) => 800 - (n * 200 - 50) / 2 + i * 200

  function drop(card: number, i: number, zone: string | null) {
    if (round.kind !== 'order' || busy) return false
    if (zone === null) return false
    const want = slotOf(round.cards, card)
    if (zone === `slot-${want}`) {
      placed = { ...placed, [card]: true }
      glowSlot = null
      api.jingle('pop')
      api.speak([`numwin.${card}`])
      if (round.cards.every((c) => placed[c] || c === card)) void solved()
      return true
    }
    wrong('slot', want)
    return false
  }
</script>

<svelte:window onkeydown={keyChoice} />
<main data-testid="counting" data-level={level} data-kind={round.kind} data-answer={answer}>
  {#key round}
  <div class="swap" in:fade={{ delay: 300, duration: 300 }} out:fade={{ duration: 250 }}>
  {#if round.kind === 'count'}
    {#each round.positions as p, i (i)}
      <button class="obj" class:counted={counted.includes(i)} style:left="{p.x - COUNT_SIZE / 2}px" style:top="{p.y - COUNT_SIZE / 2}px" style:width="{COUNT_SIZE}px" style:height="{COUNT_SIZE}px" data-testid="obj-{i}" onclick={() => countObject(i)}>
        <img src={img(round.thing)} alt="" />
        {#if counted.includes(i)}<span class="badge">{counted.indexOf(i) + 1}</span>{/if}
      </button>
    {/each}
    <NumberPad values={padValues} onpick={pick} glow={glowPad} disabled={busy} />
  {:else if round.kind === 'compare'}
    {@const fewer = Math.min(round.a, round.b)}
    {#each [{ box: PANEL_A, pos: round.posA, n: round.a }, { box: PANEL_B, pos: round.posB, n: round.b }] as g, side (side)}
      <button class="panel" class:glow={glowPanel === side} style:left="{g.box.x}px" style:top="{g.box.y}px" style:width="{g.box.w}px" style:height="{g.box.h}px" data-testid="panel-{side}" data-count={g.n} onclick={() => panel(side as 0 | 1)}>
        {#each g.pos as p, i (i)}
          <img class:extra={pairing && i >= fewer} src={img(round.thing)} alt="" style:left="{p.x - g.box.x - PANEL_SIZE / 2}px" style:top="{p.y - g.box.y - PANEL_SIZE / 2}px" style:width="{PANEL_SIZE}px" style:height="{PANEL_SIZE}px" />
        {/each}
      </button>
    {/each}
    {#if pairing}
      <svg class="lines" viewBox="0 0 1600 1000" aria-hidden="true">
        {#each round.posA.slice(0, Math.min(round.a, round.b)) as p, i}
          <line x1={p.x} y1={p.y} x2={round.posB[i].x} y2={round.posB[i].y} />
        {/each}
      </svg>
    {/if}
  {:else if round.kind === 'gap'}
    <div class="bar"></div>
    <div class="line" data-testid="numberline">
      {#each Array.from({ length: 11 }, (_, i) => i) as n (n)}
        {@const gi = round.gaps.indexOf(n)}
        <div class="cell" class:gap={gi >= 0 && !filled.includes(n)} class:now={gi === step && gi >= 0} data-testid="cell-{n}">
          {#if gi < 0 || filled.includes(n)}{n}{:else}?{/if}
        </div>
      {/each}
    </div>
    {#each round.choices as c (c.n)}
      <button class="choice" class:glow={glowPad === c.n} style:left="{c.x - GAP_TILE / 2}px" style:top="{c.y - GAP_TILE / 2}px" style:transform="rotate({c.rot}deg)" data-testid="pad-{c.n}" disabled={busy} use:speakOn={[`numwin.${c.n}`]} onclick={() => pick(c.n)}>{c.n}</button>
    {/each}
  {:else}
    {#each round.cards as _c, k (k)}
      <div class="slot" class:glow={glowSlot === k} use:dropZone={`slot-${k}`} style:left="{slotX(k, round.cards.length)}px" data-testid="slot-{k}"></div>
    {/each}
    {#each round.cards as card, i (card)}
      {@const isPlaced = placed[card]}
      <div
        class="card"
        class:placed={isPlaced}
        style:left="{isPlaced ? slotX(slotOf(round.cards, card), round.cards.length) + 10 : homeX(i, round.cards.length)}px"
        style:top="{isPlaced ? 330 : 600}px"
        data-testid="item-{card}"
        data-placed={!!isPlaced}
        use:speakOn={[`numwin.${card}`]}
        use:draggable={{ onDrop: (z) => drop(card, i, z), disabled: !!isPlaced || busy }}
      >{card}</div>
    {/each}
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
  .obj { position: absolute; background: transparent; border-radius: 30px; padding: 0; }
  .obj img { width: 100%; height: 100%; pointer-events: none; }
  .obj.counted { background: rgba(255, 255, 255, 0.7); box-shadow: inset 0 0 0 6px var(--brand-soft); }
  .badge { position: absolute; right: -6px; top: -6px; min-width: 52px; height: 52px; border-radius: 26px; background: var(--brand); color: #fff; font-size: 34px; font-weight: 700; display: grid; place-items: center; }
  .panel { position: absolute; background: var(--card); color: var(--ink); border-radius: 48px; box-shadow: 0 10px 0 var(--brand-soft); padding: 0; }
  .panel img { position: absolute; pointer-events: none; }
  .panel img.extra { animation: hop 0.7s ease-in-out infinite; }
  .panel.glow { background: #ffe38a; animation: pulse 0.9s ease-in-out infinite; }
  .lines { position: absolute; inset: 0; width: 1600px; height: 1000px; pointer-events: none; }
  .lines line { stroke: var(--brand); stroke-width: 6; stroke-linecap: round; stroke-dasharray: 4 14; opacity: 0.8; }
  .bar { position: absolute; left: 60px; width: 1480px; top: 380px; height: 12px; border-radius: 6px; background: var(--brand-soft); }
  .line { position: absolute; left: 90px; top: 320px; display: flex; gap: 10px; }
  .cell { width: 120px; height: 120px; border-radius: 28px; background: var(--card); box-shadow: 0 7px 0 var(--brand-soft); display: grid; place-items: center; font-size: 64px; font-weight: 700; color: #444; }
  .cell.gap { background: #fff7d6; box-shadow: inset 0 0 0 6px #f5a000; color: #f5a000; }
  .cell.now { animation: pulse 1s ease-in-out infinite; }
  .choice { position: absolute; width: 120px; height: 120px; border-radius: 28px; background: var(--card); color: var(--brand); font-size: 72px; font-weight: 700; box-shadow: 0 7px 0 var(--brand-soft); display: grid; place-items: center; }
  .choice.glow { background: #ffd84a; animation: pulse 0.8s ease-in-out infinite; }
  .slot { position: absolute; top: 320px; width: 170px; height: 190px; border-radius: 32px; background: rgba(255, 255, 255, 0.7); box-shadow: inset 0 0 0 6px var(--brand-soft); }
  .slot.glow { background: #ffe38a; animation: pulse 0.9s ease-in-out infinite; }
  .card { position: absolute; width: 150px; height: 170px; border-radius: 30px; background: var(--card); box-shadow: 0 8px 0 var(--brand); display: grid; place-items: center; font-size: 96px; font-weight: 700; color: var(--brand); cursor: grab; user-select: none; transition: left 0.25s, top 0.25s; }
  .card.placed { cursor: default; pointer-events: none; }
  :global(.card.dragging) { cursor: grabbing; filter: drop-shadow(0 14px 14px rgba(0, 0, 0, 0.3)); }
  @keyframes pulse { 50% { transform: scale(1.06); } }
  @keyframes hop { 50% { transform: translateY(-14px); } }
</style>
