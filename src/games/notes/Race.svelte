<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { img } from '../../core/img'
  import Celebration from '../shared/Celebration.svelte'
  import { SHOW_ANSWER_AFTER } from '../shared/hints'
  import { NOTE_COLORS, degreeOfKey, noteName, playNote, scaleMidi } from '../shared/music'
  import type { GameApi } from '../types'
  import { keyMatches } from './logic'
  import Piano from './Piano.svelte'
  import { formatTime, isRecords, nextRaceTune, recordRun, type Records } from './race'
  import Stave from './Stave.svelte'

  /**
   * Play the shown note as fast as you can: one note of a tune at a time, the next one comes at once,
   * so playing fast makes the melody. No voice at all, only the notes; a stopwatch and a record per tune.
   */
  let { api }: { api: GameApi } = $props()
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

  let tune = $state(untrack(() => nextRaceTune(api.rng)))
  let progress = $state(0)
  let startedAt = 0
  let elapsed = $state(0)
  let finished = $state<{ ms: number; isRecord: boolean } | null>(null)
  let records = $state<Records>(untrack(() => { const s = api.loadState<Records>(); return isRecords(s) ? s : {} }))
  let misses = 0
  let glowName = $state<string | null>(null)
  let shake = $state<number | null>(null)
  let lit = $state<number | null>(null)
  let celebrations = $state(0)
  let alive = true
  let clock: ReturnType<typeof setInterval> | undefined

  const want = $derived(tune.notes[progress])
  const best = $derived(records[tune.id])

  onMount(() => { clock = setInterval(() => { if (startedAt && !finished) elapsed = Date.now() - startedAt }, 100) })
  onDestroy(() => { alive = false; clearInterval(clock) })

  function press(degree: number) {
    if (finished) return
    if (!startedAt) startedAt = Date.now() // the clock starts with the first key
    const right = keyMatches(want, degree)
    // a typed letter has one key only: it plays in the octave of the note that is asked for
    playNote(scaleMidi(right ? want : degree), { instrument: 'bell', dur: 0.5 })
    lit = degree
    setTimeout(() => { if (lit === degree) lit = null }, 180)
    if (!right) {
      shake = degree
      setTimeout(() => { if (shake === degree) shake = null }, 350)
      if (++misses >= SHOW_ANSWER_AFTER) glowName = noteName(want)
      return
    }
    misses = 0
    glowName = null
    if (++progress === tune.notes.length) void finish()
  }

  async function finish() {
    const ms = Date.now() - startedAt
    elapsed = ms
    const r = recordRun(records, tune.id, ms)
    records = r.records
    api.saveState(records)
    finished = { ms, isRecord: r.isRecord }
    celebrations++
    api.success()
    await sleep(3500)
    if (!alive) return
    tune = nextRaceTune(api.rng, tune.id)
    progress = 0
    startedAt = 0
    elapsed = 0
    finished = null
  }

  function keydown(e: KeyboardEvent) {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
    const d = degreeOfKey(e.key)
    if (d !== null) press(d)
  }
</script>

<svelte:window onkeydown={keydown} />
<main data-testid="race" data-tune={tune.id} data-next={finished ? '' : want} data-progress={progress} data-finished={!!finished}>
  <Stave notes={finished ? [] : [{ x: 800, d: want, color: NOTE_COLORS[noteName(want)] }]} />
  <div class="dots" aria-hidden="true">
    {#each tune.notes as _, i (i)}<span class:done={i < progress}></span>{/each}
  </div>
  <div class="clock" data-testid="clock">{formatTime(elapsed)}</div>
  {#if best !== undefined && !finished}<div class="best" data-testid="best"><img src={img('1F3C6')} alt="" /> {formatTime(best)}</div>{/if}
  {#if finished}
    <div class="result" data-testid="result" class:record={finished.isRecord}>
      <span>{formatTime(finished.ms)}</span>
      {#if finished.isRecord}<img class="cup" src={img('1F3C6')} alt="" />{/if}
    </div>
  {/if}
  <Piano onpress={press} {lit} {glowName} {shake} speak={false} />

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; }
  .dots { position: absolute; left: 0; right: 0; top: 190px; display: flex; justify-content: center; gap: 12px; }
  .dots span { width: 22px; height: 22px; border-radius: 50%; background: var(--brand-soft); }
  .dots span.done { background: var(--brand); }
  .clock { position: absolute; right: 70px; top: 330px; font-size: 64px; font-weight: 700; color: var(--on-bg, var(--ink)); font-variant-numeric: tabular-nums; }
  .best { position: absolute; right: 70px; top: 420px; font-size: 44px; font-weight: 600; color: var(--on-bg, var(--ink)); opacity: 0.8; }
  .result { position: absolute; left: 0; right: 0; top: 300px; display: flex; justify-content: center; align-items: center; gap: 30px; font-size: 150px; font-weight: 800; color: var(--brand); }
  .result.record { animation: pop 0.6s ease-out; }
  .cup { width: 150px; height: 150px; }
  .best { display: flex; align-items: center; gap: 10px; }
  .best img { width: 52px; height: 52px; }
  @keyframes pop { 0% { transform: scale(0.4); } 70% { transform: scale(1.15); } 100% { transform: scale(1); } }
</style>
