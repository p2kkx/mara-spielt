<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { icon } from '../../core/img'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import type { GameApi } from '../types'
  import { ALL_MOTIFS, AREA, LEVELS, SCALE, emojiOf, levelDots, nextMotif, startSpeech, strokesOf, winSpeech } from './logic'
  import { sleep } from '../../core/sleep'

  let { level, api }: { level: number; api: GameApi } = $props()

  const spec = untrack(() => LEVELS[level - 1])

  // `?motif=letter-S` fixes the first motif (tests and debugging).
  let motif = $state(untrack(() => (api.param('motif') && api.param('motif')! in ALL_MOTIFS ? api.param('motif')! : nextMotif(api.rng))))
  let punched = $state<boolean[]>([])
  let done = $state(false)
  let celebrations = $state(0)
  let offer = $state(false)
  let alive = true

  const dots = $derived(levelDots(ALL_MOTIFS[motif], spec))
  const paths = $derived(strokesOf(ALL_MOTIFS[motif]).map((s) => ({ closed: s.closed, points: s.pts.map((p) => `${AREA.x + p.x * SCALE},${AREA.y + p.y * SCALE}`).join(' ') })))
  /** The dot to prick next, along the outline (a gentle guide; any dot can be pricked). */
  const nextDot = $derived(punched.findIndex((p) => !p))

  function reset() {
    punched = Array.from({ length: dots.length }, () => false)
    done = false
  }
  reset()

  onMount(() => { api.speak(startSpeech()) })
  onDestroy(() => { alive = false })

  async function prick(i: number) {
    if (done || offer || punched[i]) return
    punched[i] = true
    api.jingle('pop')
    if (!punched.every(Boolean)) return
    done = true
    celebrations++
    const { offerNextLevel } = api.success()
    await Promise.all([api.speak(winSpeech(api.rng, motif)), sleep(3600)])
    if (!alive) return
    if (offerNextLevel) offer = true
    else next()
  }

  function next() {
    motif = nextMotif(api.rng, motif)
    reset()
    api.speak(startSpeech())
  }
</script>

<main data-testid="pricking" data-level={level} data-motif={motif}>
  <svg class="lines" viewBox="0 0 1600 1000" data-testid="outline">
    {#each paths as path}
      {#if path.closed}
        <polygon points={path.points} class:filled={done} />
      {:else}
        <polyline points={path.points} class:filled={done} />
      {/if}
    {/each}
  </svg>

  {#each dots as d, i (motif + i)}
    <button
      class="dot"
      class:next={i === nextDot && !done}
      data-testid="dot-{i}"
      data-state={punched[i] ? 'punched' : 'open'}
      aria-label="Punkt {i + 1}"
      style:left="{d.x - spec.radius}px"
      style:top="{d.y - spec.radius}px"
      style:width="{spec.radius * 2}px"
      style:height="{spec.radius * 2}px"
      onclick={() => prick(i)}
    ></button>
  {/each}

  {#if done && emojiOf(ALL_MOTIFS[motif])}
    <img class="alive" data-testid="alive" src={icon(emojiOf(ALL_MOTIFS[motif]))} alt="" style:left="{AREA.x + 100}px" style:top="{AREA.y + 100}px" style:width="{AREA.w - 200}px" style:height="{AREA.h - 200}px" />
  {/if}

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
  {#if offer}
    <NextLevelOffer onstay={() => { offer = false; next() }} onharder={() => api.goLevel(level + 1)} />
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; }
  .lines { position: absolute; inset: 0; width: 1600px; height: 1000px; pointer-events: none; }
  .lines polygon { fill: none; stroke: var(--brand); stroke-width: 6; stroke-dasharray: 4 14; stroke-linecap: round; opacity: 0.6; }
  .lines polyline { fill: none; stroke: var(--brand); stroke-width: 6; stroke-dasharray: 4 14; stroke-linecap: round; stroke-linejoin: round; opacity: 0.6; }
  .lines polyline.filled { stroke-dasharray: none; opacity: 1; }
  .lines polygon.filled { fill: var(--brand-soft); stroke-dasharray: none; opacity: 1; transition: fill 0.4s; }
  .dot { position: absolute; border-radius: 50%; background: var(--brand); border: 6px solid #fff; box-shadow: 0 6px 0 rgba(0, 0, 0, 0.18); padding: 0; z-index: 2; transition: transform 0.12s; }
  .dot:hover { transform: scale(1.12); }
  .dot.next { animation: pulse 0.9s ease-in-out infinite; will-change: transform; }
  .dot[data-state='punched'] { background: var(--card); color: var(--ink); border-color: var(--brand-soft); box-shadow: inset 0 6px 10px rgba(0, 0, 0, 0.35); cursor: default; animation: none; transform: none; }
  .alive { position: absolute; z-index: 3; animation: popout 0.7s cubic-bezier(0.3, 1.6, 0.5, 1), wiggle 1.2s 0.7s ease-in-out infinite; }
  @keyframes pulse { 50% { transform: scale(1.18); } }
  @keyframes popout { from { transform: scale(0.1) rotate(-30deg); opacity: 0; } to { transform: scale(1) rotate(0); opacity: 1; } }
  @keyframes wiggle { 25% { transform: rotate(-6deg); } 75% { transform: rotate(6deg); } }
</style>
