<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { img } from '../../core/img'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import type { GameApi } from '../types'
  import { SHOW_ANSWER_AFTER } from '../shared/hints'
  import { askSpeech, countSpeech, evaluateDigit, gridFor, hintSpeech, introSpeech, nextNumber, normalizeDigit, pickCountable, poolFor, winSpeech } from './logic'
  import NumberRow from './NumberRow.svelte'

  let { level, api }: { level: number; api: GameApi } = $props()

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
  /** Levels 3 and 4 hide the number: the child counts the objects and presses the digit. */
  const counting = untrack(() => level >= 3)

  let target = $state<string | null>(null) // the answer (a digit)
  let shown = $state<string | null>(null) // the digit shown big, or null while it is hidden
  let objects = $state<string | null>(null) // OpenMoji code of the things to count
  let count = $state(0)
  let glow = $state<string | null>(null)
  let misses = 0
  let flash = $state<{ key: string; kind: 'correct' | 'wrong' } | null>(null)
  let celebrations = $state(0)
  let busy = $state(false)
  let offer = $state(false)
  let alive = true
  const seen = new Set<string>()
  let lastObjects: string | undefined

  onMount(() => {
    if (level === 1) api.speak(['phrase.press_any'])
    else startRound()
  })
  onDestroy(() => { alive = false })

  function showObjects(digit: string) {
    count = Number(digit)
    lastObjects = objects = pickCountable(api.rng, lastObjects)
  }

  function startRound() {
    flash = null
    target = nextNumber(api.rng, target ?? undefined, poolFor(level))
    showObjects(target)
    shown = counting ? null : target
    glow = null
    misses = 0
    api.speak(counting ? countSpeech() : askSpeech(target))
  }

  function discover(digit: string) {
    shown = digit
    showObjects(digit)
    flash = { key: digit, kind: 'correct' }
    const isNew = !seen.has(digit)
    seen.add(digit)
    api.speak(introSpeech(digit))
    if (isNew && seen.size % 5 === 0) {
      celebrations++
      if (api.success().offerNextLevel) offer = true
    } else {
      api.jingle('pop')
    }
  }

  async function win(digit: string) {
    busy = true
    flash = { key: digit, kind: 'correct' }
    shown = digit
    celebrations++
    const { offerNextLevel } = api.success()
    await Promise.all([api.speak(winSpeech(digit, api.rng)), sleep(1600)])
    if (!alive) return
    busy = false
    if (offerNextLevel) offer = true
    else startRound()
  }

  function wrong() {
    misses++
    api.jingle('gentle')
    if (misses >= SHOW_ANSWER_AFTER) glow = target
    api.speak(hintSpeech(target!, misses))
  }

  function onKey(e: KeyboardEvent) {
    const digit = normalizeDigit(e)
    if (digit === null) return
    e.preventDefault()
    if (busy || offer) return
    if (level === 1) return discover(digit)
    if (target === null) return
    flash = { key: digit, kind: evaluateDigit(target, e) === 'correct' ? 'correct' : 'wrong' }
    if (evaluateDigit(target, e) === 'correct') void win(digit)
    else {
      wrong()
      setTimeout(() => { if (alive && flash?.kind === 'wrong') flash = null }, 700)
    }
  }

  const { cols: gridCols } = $derived(gridFor(count))
</script>

<svelte:window onkeydown={onKey} />

<main data-testid="numbers" data-level={level} data-target={target ?? ''} data-count={count}>
  {#if shown !== null}
    <div class="number" data-testid="big-number">{shown}</div>
  {:else if level === 1}
    <img class="idle" src={img('2328')} alt="" />
  {/if}

  {#if objects !== null && (level !== 1 || shown !== null)}
    <div class="things" style:grid-template-columns="repeat({gridCols}, 130px)">
      {#if count === 0}
        <div class="empty" data-testid="empty-tray"></div>
      {:else}
        {#each Array.from({ length: count }, (_, i) => i) as i (i)}
          <img src={img(objects)} alt="" data-testid="object-{i}" />
        {/each}
      {/if}
    </div>
  {/if}

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
  {#if offer}
    <NextLevelOffer onstay={() => { offer = false; startRound() }} onharder={() => api.goLevel(level + 1)} />
  {/if}

  <NumberRow {glow} {flash} />
</main>

<style>
  main { position: absolute; inset: 0; }
  .number { position: absolute; left: 150px; top: 120px; width: 520px; text-align: center; font-size: 520px; line-height: 1.05; font-weight: 600; color: var(--brand); }
  .idle { position: absolute; left: 600px; top: 170px; width: 400px; height: 400px; opacity: 0.8; }
  .things { position: absolute; left: 760px; top: 220px; width: 780px; min-height: 420px; display: grid; gap: 22px; align-content: center; justify-content: center; }
  .things img { width: 130px; height: 130px; }
  .empty { width: 260px; height: 260px; border-radius: 50%; border: 10px dashed var(--brand); opacity: 0.6; }
</style>
