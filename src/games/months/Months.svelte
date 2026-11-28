<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { fade } from 'svelte/transition'
  import { speakOn } from '../../app/speakOn'
  import { icon } from '../../core/img'
  import { parseToday } from '../calendar/logic'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import { draggable, dropZone } from '../shared/drag'
  import type { GameApi } from '../types'
  import { MONTH_NAMES, SEASONS, SEASON_COLOR, SEASON_ICON, WHEEL, askSpeech, hintSpeech, makeRound, seasonOf, wheelPos, winSpeech, type Round } from './logic'
  import { sleep } from '../../core/sleep'

  let { level, api }: { level: number; api: GameApi } = $props()
  const today = untrack(() => parseToday(api.param('today')))
  const now = today.month

  let roundNo = 0
  let round = $state<Round | null>(untrack(() => (level === 1 ? null : makeRound(level, api.rng, undefined, 0))))
  let shown = $state<number | null>(null) // level 1: the month that was tapped last
  let placed = $state<number[]>([]) // levels 4 and 5: months already placed, in order
  let glow = $state<string | null>(null)
  let busy = $state(false)
  let celebrations = $state(0)
  let offer = $state(false)
  let alive = true

  function begin() {
    placed = []; glow = null
    if (round) api.speak(askSpeech(round))
    else api.speak([`months.now.${now}`])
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
    round = makeRound(level, api.rng, round!.id, roundNo)
    begin()
  }
  function wrong(target: string, month?: number) {
    api.jingle('gentle')
    api.speak(hintSpeech(round!, month))
    glow = target
  }

  function tap(m: number) {
    if (busy || offer) return
    if (!round) { shown = m; api.jingle('pop'); api.speak([`months.info.${m}`]); return }
    if (round.kind === 'find') {
      if (m === round.target) { glow = null; api.jingle('pop'); void solved() } else wrong(`m${round.target}`)
    } else if (round.kind === 'near') {
      if (m === round.answer) { glow = null; api.jingle('pop'); void solved() } else wrong(`m${round.answer}`)
    }
  }

  // ---- level 4: cards beside the wheel
  const CARD = { w: 190, h: 86 }
  const cardHome = (i: number) => (i < 3 ? { x: 50, y: 230 + i * 150 } : { x: 1360, y: 230 + (i - 3) * 150 })
  // ---- level 5: season boxes
  const BOX = { y: 640, w: 340, h: 320, gap: 40 }
  const boxX = (s: number) => 800 - (4 * BOX.w + 3 * BOX.gap) / 2 + s * (BOX.w + BOX.gap)
  const seasonCardHome = (i: number) => ({ x: 800 - (6 * 250 - 50) / 2 + i * 250 + (250 - CARD.w) / 2, y: 250 })

  function dropOrder(m: number, zone: string | null): boolean {
    if (busy || zone === null || round?.kind !== 'order') return false
    if (zone === `seg-${m}`) {
      placed = [...placed, m]; glow = null; api.jingle('pop')
      if (placed.length === round.empty.length) void solved()
      return true
    }
    wrong(`seg-${m}`)
    return false
  }
  function dropSeason(m: number, zone: string | null): boolean {
    if (busy || zone === null || round?.kind !== 'season' || !zone.startsWith('box-')) return false
    if (zone === `box-${seasonOf(m)}`) {
      placed = [...placed, m]; glow = null; api.jingle('pop')
      if (placed.length === round.months.length) void solved()
      return true
    }
    wrong(`box-${seasonOf(m)}`, m)
    return false
  }
  const seasonSlot = (m: number) => {
    const s = SEASONS.indexOf(seasonOf(m))
    const j = placed.filter((p) => seasonOf(p) === seasonOf(m)).indexOf(m)
    return { x: boxX(s) + 8 + (j % 2) * 164, y: BOX.y + 110 + Math.floor(j / 2) * 70 }
  }
</script>

{#snippet seg(m: number)}
  <span class="season"><img src={icon(SEASON_ICON[seasonOf(m)])} alt="" /></span>
  <span class="num">{m + 1}</span>
  <span class="name">{MONTH_NAMES[m]}</span>
{/snippet}

<main data-testid="months" data-level={level} data-kind={round?.kind ?? 'free'} data-now={now}
  data-answer={round?.kind === 'find' ? round.target : round?.kind === 'near' ? round.answer : round?.kind === 'order' ? round.empty.join(',') : ''}>
  {#key round}
  <div class="swap" in:fade={{ delay: 300, duration: 300 }} out:fade={{ duration: 250 }}>
    {#each round?.kind === 'season' ? [] : MONTH_NAMES as _n, m (m)}
      {@const p = wheelPos(m)}
      {@const isEmpty = round?.kind === 'order' && round.empty.includes(m)}
      {@const style = `left:${p.x - WHEEL.w / 2}px;top:${p.y - WHEEL.h / 2}px;width:${WHEEL.w}px;height:${WHEEL.h}px;background:${SEASON_COLOR[seasonOf(m)]}`}
      {#if round?.kind === 'order'}
        {#if isEmpty}
          <div class="seg empty" class:glow={glow === `seg-${m}`} use:dropZone={`seg-${m}`} {style} data-testid="slot-{m}"><span class="num">{m + 1}</span></div>
        {:else}
          <div class="seg" {style} data-testid="fixed-{m}">{@render seg(m)}</div>
        {/if}
      {:else}
        <button class="seg" class:now={m === now} class:glow={glow === `m${m}`} class:focus={round?.kind === 'near' && round.month === m} class:picked={shown === m} {style} data-testid="month-{m}" use:speakOn={[`months.name.${m}`]} onclick={() => tap(m)}>{@render seg(m)}</button>
      {/if}
    {/each}

    <div class="centre">
      {#if !round}
        <div class="big">{shown === null ? '' : MONTH_NAMES[shown]}</div>
        <div class="today" data-testid="now-text">Jetzt ist {MONTH_NAMES[now]}.</div>
      {:else if round.kind === 'near'}
        <div class="big" data-testid="focus-name">{MONTH_NAMES[round.month]}</div>
        <div class="today">{round.dir === 'after' ? 'danach?' : 'davor?'}</div>
      {:else if round.kind === 'find'}
        <div class="big">?</div>
      {/if}
    </div>

    {#if round?.kind === 'order'}
      {#each round.empty as m, i (m)}
        {@const isPlaced = placed.includes(m)}
        {@const home = cardHome(i)}
        <div
          class="card"
          class:placed={isPlaced}
          style:left="{isPlaced ? wheelPos(m).x - CARD.w / 2 + 0 : home.x}px"
          style:top="{isPlaced ? wheelPos(m).y - CARD.h / 2 : home.y}px"
          style:width="{CARD.w}px"
          style:height="{CARD.h}px"
          data-testid="item-{m}"
          data-placed={isPlaced}
          use:speakOn={[`months.name.${m}`]}
          use:draggable={{ onDrop: (z) => dropOrder(m, z), disabled: isPlaced || busy }}
        >{MONTH_NAMES[m]}</div>
      {/each}
    {:else if round?.kind === 'season'}
      {#each SEASONS as s, si (s)}
        <div class="box" class:glow={glow === `box-${s}`} use:dropZone={`box-${s}`} use:speakOn={[`season.${s}`]} style:left="{boxX(si)}px" style:top="{BOX.y}px" style:width="{BOX.w}px" style:height="{BOX.h}px" style:background={SEASON_COLOR[s]} data-testid="box-{s}">
          <img src={icon(SEASON_ICON[s])} alt="" />
        </div>
      {/each}
      {#each round.months as m, i (m)}
        {@const isPlaced = placed.includes(m)}
        {@const pos = isPlaced ? seasonSlot(m) : seasonCardHome(i)}
        <div
          class="card"
          class:placed={isPlaced}
          style:left="{pos.x}px"
          style:top="{pos.y}px"
          style:width="{isPlaced ? 160 : CARD.w}px"
          style:height="{isPlaced ? 64 : CARD.h}px"
          data-testid="item-{m}"
          data-season={seasonOf(m)}
          data-placed={isPlaced}
          use:speakOn={[`months.name.${m}`]}
          use:draggable={{ onDrop: (z) => dropSeason(m, z), disabled: isPlaced || busy }}
        >{MONTH_NAMES[m]}</div>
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
  .seg { position: absolute; border-radius: 26px; box-shadow: 0 6px 0 rgba(0, 0, 0, 0.12); display: grid; grid-template: 'a b' 'c c' / 1fr 1fr; align-items: center; justify-items: center; padding: 4px 8px; box-sizing: border-box; }
  .seg.empty { background: #fff !important; box-shadow: inset 0 0 0 6px #f5a000; }
  .seg.now { box-shadow: 0 0 0 8px var(--brand), 0 6px 0 8px rgba(0, 0, 0, 0.1); }
  .seg.focus { box-shadow: 0 0 0 8px #f5a000; }
  .seg.picked { transform: scale(1.06); }
  .seg.glow { animation: pulse 0.9s ease-in-out infinite; outline: 8px solid #ffe38a; }
  .season { grid-area: a; justify-self: start; }
  .season img { width: 38px; height: 38px; display: block; }
  .num { grid-area: b; justify-self: end; font-size: 26px; font-weight: 700; color: #3d3d3d; }
  .name { grid-area: c; font-size: 28px; font-weight: 700; color: #444; }
  .centre { position: absolute; left: 520px; top: 405px; width: 560px; text-align: center; pointer-events: none; }
  .big { font-size: 84px; font-weight: 700; color: var(--brand-text); min-height: 100px; }
  .today { font-size: 44px; color: var(--on-bg); opacity: 0.85; }
  .card { position: absolute; background: var(--card); border-radius: 22px; display: grid; place-items: center; font-size: 36px; font-weight: 700; color: #444; box-shadow: 0 6px 0 rgba(0, 0, 0, 0.15); cursor: grab; user-select: none; transition: left 0.25s, top 0.25s; }
  .card.placed { cursor: default; pointer-events: none; font-size: 30px; }
  .box { position: absolute; border-radius: 40px; box-shadow: inset 0 0 0 8px rgba(0, 0, 0, 0.08), 0 8px 0 rgba(0, 0, 0, 0.1); }
  .box img { position: absolute; left: 14px; top: 8px; width: 90px; height: 90px; pointer-events: none; }
  .box.glow { animation: pulse 0.9s ease-in-out infinite; outline: 8px solid #ffe38a; }
  :global(.card.dragging) { filter: drop-shadow(0 14px 14px rgba(0, 0, 0, 0.3)); cursor: grabbing; }
  @keyframes pulse { 50% { transform: scale(1.05); } }
</style>
