<script lang="ts">
  import { onDestroy, onMount } from 'svelte'
  import { attachHoverSpeech } from '../../app/hoverSpeech'
  import { img } from '../../core/img'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import type { GameApi } from '../types'
  import { askSpeech, buildRound, hintSpeech, sayWord, winSpeech, type Round } from './logic'

  let { level, api }: { level: number; api: GameApi } = $props()

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

  let round = $state<Round | null>(null)
  let busy = $state(false)
  let wrongWord = $state<string | null>(null)
  let celebrations = $state(0)
  let offer = $state(false)
  let alive = true
  let previous: string | undefined

  onMount(startRound)
  onDestroy(() => { alive = false })

  function startRound() {
    round = buildRound(level, api.rng, previous)
    previous = round.thing.word
    wrongWord = null
    busy = false
    api.speak(askSpeech())
  }

  /** Hovering a field reads its word aloud (only on real pointer movement or keyboard focus). */
  function hover(node: HTMLElement, word: string) {
    return attachHoverSpeech(node, sayWord(word), { speak: (k) => void api.speak(k), stop: () => api.stopSpeech() })
  }

  async function pick(word: string, correct: boolean) {
    if (busy || offer || !round) return
    if (!correct) {
      api.jingle('gentle')
      wrongWord = word
      setTimeout(() => { if (wrongWord === word) wrongWord = null }, 600)
      api.speak(hintSpeech())
      return
    }
    busy = true
    celebrations++
    const { offerNextLevel } = api.success()
    await Promise.all([api.speak(winSpeech(word, api.rng)), sleep(1800)])
    if (!alive) return
    if (offerNextLevel) offer = true
    else startRound()
  }
</script>

<main data-testid="guess" data-level={level} data-word={round?.thing.word ?? ''} data-kind={round?.thing.kind ?? ''}>
  {#if round}
    <div class="picture" data-testid="picture"><img src={img(round.thing.image)} alt="" /></div>
    <div class="fields">
      {#each round.options as o (o.image)}
        <button
          class="field"
          class:shake={wrongWord === o.word}
          data-testid="field-{o.image}"
          data-correct={o.correct}
          data-word={o.word}
          data-kind={o.kind}
          aria-label="Feld"
          use:hover={o.word}
          onclick={() => pick(o.word, o.correct)}
        >
          <img src={img('1F50A')} alt="" />
        </button>
      {/each}
    </div>
  {/if}

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
  {#if offer}
    <NextLevelOffer onstay={() => { offer = false; startRound() }} onharder={() => api.goLevel(level + 1)} />
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; }
  .picture { position: absolute; left: 600px; top: 150px; width: 400px; height: 400px; border-radius: 60px; background: var(--card); color: var(--ink); box-shadow: 0 10px 0 var(--brand); display: grid; place-items: center; }
  .picture img { width: 320px; height: 320px; }
  .fields { position: absolute; left: 0; right: 0; top: 630px; display: flex; gap: 50px; justify-content: center; }
  .field { width: 280px; height: 260px; border-radius: 48px; background: var(--brand-soft); box-shadow: 0 10px 0 var(--brand); display: grid; place-items: center; }
  .field:hover { transform: scale(1.05); background: var(--card); color: var(--ink); }
  .field img { width: 130px; height: 130px; opacity: 0.8; }
  .shake { animation: shake 0.5s; }
  @keyframes shake { 20% { transform: translateX(-14px); } 50% { transform: translateX(14px); } 80% { transform: translateX(-8px); } }
</style>
