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
    previous = round.letter
    wrongWord = null
    busy = false
    api.speak(askSpeech(round.letter))
  }

  /** Hovering a picture reads its word (only on real pointer movement or keyboard focus). */
  function hover(node: HTMLElement, word: string) {
    return attachHoverSpeech(node, sayWord(word), { speak: (k) => void api.speak(k), stop: () => api.stopSpeech() })
  }

  /** Hovering the big letter asks the question again: "Was fängt mit U an?" */
  function hoverAsk(node: HTMLElement, keys: string[]) {
    return attachHoverSpeech(node, keys, { speak: (k) => void api.speak(k), stop: () => api.stopSpeech() })
  }

  async function pick(word: string, correct: boolean) {
    if (busy || offer || !round) return
    if (!correct) {
      api.jingle('gentle')
      wrongWord = word
      setTimeout(() => { if (wrongWord === word) wrongWord = null }, 600)
      api.speak(hintSpeech(round.letter))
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

<main data-testid="anlaut" data-level={level} data-letter={round?.letter ?? ''}>
  {#if round}
    {#key round.letter}
      <div class="letter" data-testid="big-letter" role="presentation" use:hoverAsk={askSpeech(round.letter)}>{round.letter}</div>
    {/key}
    <div class="options">
      {#each round.options as o (o.image)}
        <button
          class="option"
          class:shake={wrongWord === o.word}
          data-testid="option-{o.image}"
          data-correct={o.correct}
          data-word={o.word}
          aria-label={o.word}
          use:hover={o.word}
          onclick={() => pick(o.word, o.correct)}
        >
          <img src={img(o.image)} alt="" />
          <span class="word">{o.word}</span>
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
  .letter { position: absolute; left: 640px; top: 150px; width: 320px; height: 300px; border-radius: 60px; background: var(--card); box-shadow: 0 10px 0 var(--brand); display: grid; place-items: center; font-size: 250px; font-weight: 600; color: var(--brand); line-height: 1; }
  .options { position: absolute; left: 0; right: 0; top: 520px; display: flex; gap: 40px; justify-content: center; }
  .option { width: 330px; height: 400px; border-radius: 48px; background: var(--card); color: var(--ink); box-shadow: 0 10px 0 var(--brand-soft); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; }
  .option:hover { transform: scale(1.04); }
  .option img { width: 230px; height: 230px; }
  .word { font-size: 52px; font-weight: 600; }
  .shake { animation: shake 0.5s; }
  @keyframes shake { 20% { transform: translateX(-14px); } 50% { transform: translateX(14px); } 80% { transform: translateX(-8px); } }
</style>
