<script lang="ts">
  import { onDestroy, onMount } from 'svelte'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import type { GameApi } from '../types'
  import Digit from './Digit.svelte'
  import { askSpeech, hintSpeech, makeRound, winSpeech, type Card, type Digit as D, type Round } from './sixnine'

  let { level, api }: { level: number; api: GameApi } = $props()
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

  let round = $state<Round | null>(null)
  let found = $state<Set<number>>(new Set())
  /** The wrongly tapped card: its circle glows while the rhyme explains the difference. */
  let wrongId = $state<number | null>(null)
  let busy = $state(false)
  let celebrations = $state(0)
  let offer = $state(false)
  let alive = true
  const history: D[] = []

  onMount(startRound)
  onDestroy(() => { alive = false })

  function startRound() {
    round = makeRound(level, api.rng, history)
    history.push(round.want)
    found = new Set()
    wrongId = null
    busy = false
    api.speak(askSpeech(round, level))
  }

  async function pick(c: Card) {
    if (busy || offer || !round || found.has(c.id)) return
    if (c.digit !== round.want) {
      api.jingle('gentle')
      wrongId = c.id
      setTimeout(() => { if (wrongId === c.id) wrongId = null }, 2400)
      api.speak(hintSpeech(c.digit, round.want))
      return
    }
    found = new Set([...found, c.id])
    wrongId = null
    if (round.cards.some((x) => x.digit === round!.want && !found.has(x.id))) { api.jingle('pop'); return }
    busy = true
    celebrations++
    const { offerNextLevel } = api.success()
    await Promise.all([api.speak(winSpeech(api.rng)), sleep(1800)])
    if (!alive) return
    if (offerNextLevel) offer = true
    else startRound()
  }
</script>

<main data-testid="sixnine" data-level={level} data-want={round?.want ?? ''}>
  {#if round}
    <div class="ask" data-testid="want"><span>?</span><Digit digit={round.want} /></div>
    <div class="cards" class:two={round.cards.length === 2}>
      {#each round.cards as c (c.id)}
        <button
          class="card"
          class:ball={level === 3}
          class:found={found.has(c.id)}
          class:shake={wrongId === c.id}
          style:transform="rotate({c.rot}deg)"
          data-testid="card-{c.id}"
          data-digit={c.digit}
          data-found={found.has(c.id)}
          aria-label={String(c.digit)}
          onclick={() => pick(c)}
        >
          <span class="digit"><Digit digit={c.digit} glow={wrongId === c.id} /></span>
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
  .ask { position: absolute; left: 690px; top: 130px; width: 220px; height: 220px; border-radius: 50%; background: var(--card); color: var(--brand); box-shadow: 0 10px 0 var(--brand); display: grid; place-items: center; }
  .ask :global(svg) { width: 90px; height: 144px; }
  .ask span { display: none; }
  .cards { position: absolute; left: 430px; right: 430px; top: 410px; display: flex; flex-wrap: wrap; gap: 40px; justify-content: center; }
  .card { width: 190px; height: 230px; border-radius: 40px; background: var(--card); color: var(--ink); box-shadow: 0 10px 0 var(--brand-soft); display: grid; place-items: center; transition: background 0.3s; }
  .cards.two { left: 140px; right: 140px; top: 440px; gap: 120px; }
  .cards.two .card { width: 280px; height: 340px; }
  .digit { display: block; width: 45%; height: 62%; }
  .card.ball { border-radius: 50%; width: 220px; height: 220px; background: radial-gradient(circle at 35% 30%, #fff 0 18%, #ffd84a 60%, #f5a000 100%); }
  .card.found { background: #7ed492; color: #fff; }
  .card.ball.found { background: radial-gradient(circle at 35% 30%, #fff 0 18%, #7ed492 60%, #2fa24c 100%); }
  .shake { animation: shake 0.5s; }
  @keyframes shake { 20% { translate: -14px 0; } 50% { translate: 14px 0; } 80% { translate: -8px 0; } }
</style>
