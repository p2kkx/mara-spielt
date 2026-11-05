<script lang="ts">
  import { onDestroy, onMount } from 'svelte'
  import { pickExample, type Example } from '../../content/letters'
  import { img } from '../../core/img'
  import type { GameApi } from '../types'
  import Balloon from './Balloon.svelte'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import { SHOW_ANSWER_AFTER } from '../shared/hints'
  import { askSpeech, balloonSpeech, discoverSpeech, evaluateKey, hintSpeech, nextTarget, normalizeKey, successSpeech } from './logic'
  import OnScreenKeyboard from './OnScreenKeyboard.svelte'

  let { level, api }: { level: number; api: GameApi } = $props()

  const balloonMs = $derived(Number(api.param('balloonMs') ?? 15000))
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

  let target = $state<string | null>(null)
  let shown = $state<string | null>(null)
  let example = $state<Example | null>(null)
  let glow = $state<string | null>(null)
  /** Level 5: after a mistake the capital letter is shown next to the small one as a tip. */
  let showCapital = $state(false)
  let misses = 0
  let flash = $state<{ key: string; kind: 'correct' | 'wrong' } | null>(null)
  let celebrations = $state(0)
  let busy = $state(false)
  let offer = $state(false)
  let round = $state(0)
  let alive = true
  const seen = new Set<string>()
  let lastWord: string | undefined

  onMount(() => {
    if (level === 1) api.speak(['phrase.press_any'])
    else startRound()
  })
  onDestroy(() => { alive = false })

  function startRound(afterBalloon = false) {
    round++
    example = null
    showCapital = false
    flash = null
    target = nextTarget(api.rng, target ?? undefined)
    shown = target
    glow = level === 2 ? target : null
    misses = 0
    api.speak(afterBalloon ? balloonSpeech(target) : askSpeech(target, level === 5))
  }

  function discover(letter: string) {
    shown = letter
    example = pickExample(letter, api.rng, lastWord)
    lastWord = example.word
    flash = { key: letter, kind: 'correct' }
    const isNew = !seen.has(letter)
    seen.add(letter)
    if (isNew && seen.size % 5 === 0) {
      celebrations++
      if (api.success().offerNextLevel) offer = true
    } else {
      api.jingle('pop')
    }
    api.speak(discoverSpeech(example))
  }

  async function win(letter: string) {
    busy = true
    flash = { key: letter, kind: 'correct' }
    example = pickExample(letter, api.rng, lastWord)
    lastWord = example.word
    shown = letter
    celebrations++
    const { offerNextLevel } = api.success()
    await Promise.all([api.speak(successSpeech(example, api.rng)), sleep(1600)])
    if (!alive) return
    busy = false
    if (offerNextLevel) {
      offer = true
      api.speak(['phrase.next_level'])
    } else {
      startRound()
    }
  }

  function wrong(pressed: string) {
    api.jingle('gentle')
    flash = { key: pressed, kind: 'wrong' }
    misses++
    if (misses >= SHOW_ANSWER_AFTER) glow = target
    if (level === 5) showCapital = true
    api.speak(hintSpeech(target!, misses >= SHOW_ANSWER_AFTER || level === 2))
    setTimeout(() => { if (alive && flash?.kind === 'wrong') flash = null }, 700)
  }

  function balloonGone() {
    if (busy || offer) return
    api.jingle('gentle')
    startRound(true)
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === 'Tab') e.preventDefault()
    const pressed = normalizeKey(e)
    if (pressed === null) return
    e.preventDefault()
    if (busy || offer) return
    if (level === 1) return discover(pressed)
    if (target === null) return
    if (evaluateKey(target, e) === 'correct') void win(pressed)
    else wrong(pressed)
  }
</script>

<svelte:window onkeydown={onKey} />

<main data-testid="letter-hunt" data-level={level} data-target={target ?? ''}>
  {#if level === 4 && target && !example}
    {#key round}
      <Balloon letter={target} ms={balloonMs} ongone={balloonGone} />
    {/key}
  {:else if shown}
    <div class="letter" data-testid="big-letter">{level === 5 && !example ? shown.toLowerCase() : shown}{#if level === 5 && showCapital && !example}<span class="cap" data-testid="capital-hint">{shown}</span>{/if}</div>
  {:else}
    <img class="idle" src={img('2328')} alt="" />
  {/if}

  {#if example}
    <div class="example" data-testid="example">
      <img src={img(example.image)} alt="" />
      <span>{example.word}</span>
    </div>
  {/if}

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}

  {#if offer}
    <NextLevelOffer onstay={() => { offer = false; startRound() }} onharder={() => api.goLevel(level + 1)} />
  {/if}

  <OnScreenKeyboard {glow} {flash} />
</main>

<style>
  main { position: absolute; inset: 0; }
  .letter { position: absolute; left: 230px; top: 120px; width: 700px; text-align: center; font-size: 400px; line-height: 1.05; font-weight: 600; color: var(--brand); }
  .cap { font-size: 0.6em; margin-left: 24px; opacity: 0.85; color: #e0457b; }
  .idle { position: absolute; left: 600px; top: 170px; width: 400px; height: 400px; opacity: 0.8; }
  .example { position: absolute; left: 880px; top: 150px; width: 420px; display: flex; flex-direction: column; align-items: center; font-size: 64px; }
  .example img { width: 340px; height: 340px; }
</style>
