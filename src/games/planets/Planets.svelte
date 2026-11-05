<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { fade } from 'svelte/transition'
  import { speakOn } from '../../app/speakOn'
  import { img } from '../../core/img'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import { draggable, dropZone } from '../shared/drag'
  import type { GameApi } from '../types'
  import Planet from './Planet.svelte'
  import { PLANETS, askSpeech, byId, hintSpeech, layoutRow, makeRound, sizeRank, winSpeech, type Round } from './logic'

  let { level, api }: { level: number; api: GameApi } = $props()
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
  const ROW_Y = 560
  const SUN = { x: 40, size: 230 }

  let roundNo = 0
  let round = $state<Round | null>(untrack(() => (level === 1 ? null : makeRound(level, api.rng, undefined, 0))))
  let taps = $state<Record<string, number>>({})
  let picked = $state<string | null>(null)
  let placed = $state<string[]>([])
  let glow = $state<string | null>(null)
  let busy = $state(false)
  let celebrations = $state(0)
  let offer = $state(false)
  let alive = true

  function begin() {
    placed = []; glow = null
    if (round) api.speak(askSpeech(round))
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
  function wrong(target: string) {
    api.jingle('gentle')
    api.speak(hintSpeech(round!))
    glow = target
  }

  function tap(id: string) {
    if (busy || offer) return
    if (!round) {
      picked = id
      api.jingle('pop')
      if (id === 'sun') return void api.speak(['planets.name.sun', 'planets.fact.sun'])
      const n = taps[id] ?? 0
      taps[id] = n + 1
      api.speak([`planets.name.${id}`, `planets.fact.${id}.${n % 2}`])
    } else if (round.kind === 'find') {
      if (id === round.target) { glow = null; api.jingle('pop'); void solved() } else wrong(round.target)
    } else if (round.kind === 'size' && round.task !== 'order') {
      if (id === round.answer) { glow = null; api.jingle('pop'); void solved() } else wrong(round.answer!)
    }
  }

  // ---- geometry
  const withSun = $derived(!round || round.kind === 'find' ? (round?.kind === 'find' ? round.shown.length === 8 : true) : false)
  const row = $derived.by(() => {
    if (!round) return layoutRow(PLANETS.map((p) => p.id), 1, 330)
    if (round.kind === 'find') return round.shown.length === 8 ? layoutRow(round.shown, 1, 330) : layoutRow(round.shown, 1.3)
    if (round.kind === 'size' && round.task !== 'order') return layoutRow(round.ids, 1.2)
    return []
  })
  const laneN = $derived(round?.kind === 'orbit' ? round.ids.length : 0)
  const laneX = (k: number) => (laneN === 4 ? 480 + k * 300 : 360 + k * 165)
  const loose = $derived(round?.kind === 'orbit' ? layoutRow(round.loose, 1) : round?.kind === 'size' && round.task === 'order' ? layoutRow(round.ids, 1) : [])
  const slotCx = (k: number) => 800 + (k - 1.5) * 290

  function dropOrbit(id: string, zone: string | null): boolean {
    if (busy || zone === null || round?.kind !== 'orbit') return false
    const want = round.ids.indexOf(id)
    if (zone === `lane-${want}`) {
      placed = [...placed, id]; glow = null; api.jingle('pop')
      if (placed.length === round.ids.length) void solved()
      return true
    }
    wrong(`lane-${want}`)
    return false
  }
  function dropSize(id: string, zone: string | null): boolean {
    if (busy || zone === null || round?.kind !== 'size') return false
    const want = sizeRank(round.ids).indexOf(id)
    if (zone === `slot-${want}`) {
      placed = [...placed, id]; glow = null; api.jingle('pop')
      if (placed.length === round.ids.length) void solved()
      return true
    }
    wrong(`slot-${want}`)
    return false
  }
</script>

<main data-testid="planets" data-level={level} data-kind={round?.kind ?? 'free'}
  data-answer={round?.kind === 'find' ? round.target : round?.kind === 'size' ? (round.answer ?? sizeRank(round.ids).join(',')) : round?.kind === 'orbit' ? round.ids.join(',') : ''}>
  {#key round}
  <div class="swap" in:fade={{ delay: 300, duration: 300 }} out:fade={{ duration: 250 }}>
    {#if withSun || round?.kind === 'orbit'}
      {#if !round || round.kind === 'find'}
        <button class="sun" class:picked={picked === 'sun'} style:left="{SUN.x}px" style:top="{ROW_Y - SUN.size / 2}px" style:width="{SUN.size}px" style:height="{SUN.size}px" data-testid="planet-sun" use:speakOn={['planets.say.sun']} onclick={() => tap('sun')}>
          <img src={img('2600')} alt="" />
        </button>
      {:else}
        <img class="sunimg" src={img('2600')} alt="" style:left="{SUN.x}px" style:top="{ROW_Y - SUN.size / 2}px" style:width="{SUN.size}px" style:height="{SUN.size}px" />
        <svg class="orbits" viewBox="0 0 1600 1000" aria-hidden="true">
          {#each Array.from({ length: laneN }, (_, k) => k) as k}<circle cx="155" cy={ROW_Y} r={laneX(k) - 155} />{/each}
        </svg>
        {#each Array.from({ length: laneN }, (_, k) => k) as k (k)}
          <div class="lane" class:glow={glow === `lane-${k}`} use:dropZone={`lane-${k}`} style:left="{laneX(k) - 66}px" style:top="{ROW_Y - 210}px" data-testid="lane-{k}"></div>
        {/each}
      {/if}
    {/if}

    {#each row as r (r.id)}
      <button class="planet" class:picked={picked === r.id} class:glow={glow === r.id} style:left="{r.cx - r.w / 2}px" style:top="{ROW_Y - r.h / 2}px" style:width="{r.w}px" style:height="{r.h}px" data-testid="planet-{r.id}" use:speakOn={[`planets.say.${r.id}`]} onclick={() => tap(r.id)}>
        <Planet id={r.id} size={r.h} />
      </button>
    {/each}

    {#if round?.kind === 'size' && round.task === 'order'}
      {#each [0, 1, 2, 3] as k (k)}
        <div class="slot" class:glow={glow === `slot-${k}`} use:dropZone={`slot-${k}`} style:left="{slotCx(k) - 130}px" style:top="190px" data-testid="slot-{k}"></div>
      {/each}
    {/if}

    {#each loose as r (r.id)}
      {@const isPlaced = placed.includes(r.id)}
      {@const lane = round?.kind === 'orbit' ? round.ids.indexOf(r.id) : -1}
      {@const slot = round?.kind === 'size' ? sizeRank(round.ids).indexOf(r.id) : -1}
      {@const s = isPlaced && round?.kind === 'orbit' ? 0.75 : 1}
      {@const w = Math.round(r.w * s)}
      {@const h = Math.round(r.h * s)}
      <div
        class="loose"
        class:placed={isPlaced}
        style:left="{(isPlaced ? (lane >= 0 ? laneX(lane) : slotCx(slot)) : r.cx) - w / 2}px"
        style:top="{(isPlaced ? (lane >= 0 ? ROW_Y : 310) : 870) - h / 2}px"
        style:width="{w}px"
        style:height="{h}px"
        data-testid="planet-{r.id}"
        data-placed={isPlaced}
        data-lane={lane}
        data-slot={slot}
        use:speakOn={[`planets.say.${r.id}`]}
        use:draggable={{ onDrop: (z) => (round?.kind === 'orbit' ? dropOrbit(r.id, z) : dropSize(r.id, z)), disabled: isPlaced || busy }}
      ><Planet id={r.id} size={h} /></div>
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
  .sun, .sunimg { position: absolute; padding: 0; background: transparent; border-radius: 50%; }
  .sun img, .sunimg { width: 100%; height: 100%; }
  .sun img { pointer-events: none; }
  .planet { position: absolute; padding: 0; background: transparent; border-radius: 50%; display: grid; place-items: center; }
  .planet :global(svg), .loose :global(svg) { pointer-events: none; display: block; }
  .planet.picked, .sun.picked { transform: scale(1.1); }
  .planet.glow { animation: pulse 0.9s ease-in-out infinite; filter: drop-shadow(0 0 14px #ffd84a) drop-shadow(0 0 6px #ffd84a); }
  .loose { position: absolute; cursor: grab; user-select: none; transition: left 0.25s, top 0.25s, width 0.25s, height 0.25s; }
  .loose.placed { cursor: default; pointer-events: none; }
  .orbits { position: absolute; inset: 0; width: 1600px; height: 1000px; pointer-events: none; }
  .orbits circle { fill: none; stroke: var(--brand-soft); stroke-width: 4; stroke-dasharray: 3 14; stroke-linecap: round; }
  .lane { position: absolute; width: 132px; height: 420px; border-radius: 66px; background: rgba(255, 255, 255, 0.35); }
  .lane.glow, .slot.glow { background: rgba(255, 227, 138, 0.8); animation: pulse 0.9s ease-in-out infinite; }
  .slot { position: absolute; width: 260px; height: 250px; border-radius: 40px; background: rgba(255, 255, 255, 0.6); box-shadow: inset 0 0 0 6px var(--brand-soft); }
  :global(.loose.dragging) { filter: drop-shadow(0 14px 14px rgba(0, 0, 0, 0.3)); cursor: grabbing; }
  @keyframes pulse { 50% { transform: scale(1.06); } }
</style>
