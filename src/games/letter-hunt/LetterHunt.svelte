<script lang="ts">
  import { onDestroy, onMount } from 'svelte'
  import { pickExample, type Example } from '../../content/letters'
  import { img } from '../../core/img'
  import type { GameApi } from '../types'
  import Balloon from './Balloon.svelte'
  import Celebration from './Celebration.svelte'
  import { discoverSpeech, evaluateKey, hintSpeech, nextTarget, normalizeKey, successSpeech } from './logic'
  import OnScreenKeyboard from './OnScreenKeyboard.svelte'

  let { level, api }: { level: number; api: GameApi } = $props()

  const balloonMs = $derived(Number(api.param('balloonMs') ?? 15000))
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

  let target = $state<string | null>(null)
  let shown = $state<string | null>(null)
  let example = $state<Example | null>(null)
  let glow = $state<string | null>(null)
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

  function startRound(prefix: string[] = []) {
    round++
    example = null
    flash = null
    target = nextTarget(api.rng, target ?? undefined)
    shown = target
    glow = level === 2 ? target : null
    const ask = level === 5 ? ['phrase.small_letter', `letter.${target}.name`] : ['phrase.find', `letter.${target}.name`]
    api.speak([...prefix, ...ask])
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
    api.speak(discoverSpeech(letter, example))
  }

  async function win(letter: string) {
    busy = true
    flash = { key: letter, kind: 'correct' }
    example = pickExample(letter, api.rng, lastWord)
    lastWord = example.word
    shown = letter
    celebrations++
    const { offerNextLevel } = api.success()
    await Promise.all([api.speak(successSpeech(letter, example, api.rng)), sleep(1600)])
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
    glow = target
    api.speak(hintSpeech(target!, pressed))
    setTimeout(() => { if (alive && flash?.kind === 'wrong') flash = null }, 700)
  }

  function balloonGone() {
    if (busy || offer) return
    api.jingle('gentle')
    startRound(['phrase.balloon_gone'])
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
    <div class="letter" data-testid="big-letter">{level === 5 && !example ? shown.toLowerCase() : shown}</div>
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
    <div class="offer" data-testid="offer">
      <button aria-label="weiter" onclick={() => { offer = false; startRound() }}><img src={img('1F501')} alt="" /></button>
      <button aria-label="schwerer" onclick={() => api.goLevel(level + 1)}><img src={img('1F680')} alt="" /></button>
    </div>
  {/if}

  <OnScreenKeyboard {glow} {flash} />
</main>

<style>
  main { position: absolute; inset: 0; }
  .letter { position: absolute; left: 330px; top: 40px; width: 500px; text-align: center; font-size: 460px; line-height: 1.05; font-weight: 600; color: var(--brand); }
  .idle { position: absolute; left: 600px; top: 120px; width: 400px; height: 400px; opacity: 0.8; }
  .example { position: absolute; left: 880px; top: 90px; width: 420px; display: flex; flex-direction: column; align-items: center; font-size: 64px; }
  .example img { width: 340px; height: 340px; }
  .offer { position: absolute; inset: 0; z-index: 5; background: rgba(255, 255, 255, 0.85); display: flex; gap: 100px; align-items: center; justify-content: center; }
  .offer button { width: 340px; height: 340px; border-radius: 60px; background: #fff; box-shadow: 0 12px 0 var(--brand); display: grid; place-items: center; }
  .offer img { width: 230px; height: 230px; }
</style>
