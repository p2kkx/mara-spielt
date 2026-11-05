<script lang="ts">
  import { praiseKey } from '../shared/praise'
  import { onDestroy, onMount, untrack } from 'svelte'
  import { img } from '../../core/img'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import type { GameApi } from '../types'
  import { LEVELS, buildDeck, flip, hideMismatch, isComplete, newGame } from './logic'

  let { level, api }: { level: number; api: GameApi } = $props()

  // The level never changes while this component lives (GameHost remounts it per level).
  const spec = untrack(() => LEVELS[level - 1])
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

  let game = $state(untrack(() => newGame(buildDeck(level, api.rng))))
  let offer = $state(false)
  let celebrations = $state(0)
  let alive = true

  // Cards fit below the caption band: region 1500×830 inside the 1600×1000 stage.
  const GAP = 24
  const size = Math.min(
    Math.floor((1500 - GAP * (spec.cols - 1)) / spec.cols),
    Math.floor((830 - GAP * (spec.rows - 1)) / spec.rows),
    260,
  )
  const boardW = spec.cols * size + GAP * (spec.cols - 1)
  const boardH = spec.rows * size + GAP * (spec.rows - 1)
  const left = (1600 - boardW) / 2
  const top = 140 + (830 - boardH) / 2

  onMount(() => { api.speak(['memory.start']) })
  onDestroy(() => { alive = false })

  const stateOf = (i: number) => (game.matched.includes(i) ? 'matched' : game.up.includes(i) ? 'up' : 'down')

  function click(i: number) {
    if (offer) return
    const r = flip(game, i)
    game = r.state
    if (r.result === 'match') void matched(r.pairId!)
    else if (r.result === 'mismatch') void mismatched()
  }

  async function matched(pairId: number) {
    const word = game.deck.find((c) => c.pairId === pairId)!.word
    api.jingle('pop')
    const said = api.speak(spec.mode !== 'picture' ? [`intro.${word}`] : [`pair.${word}`])
    if (isComplete(game)) await finish(said)
  }

  async function mismatched() {
    api.jingle('gentle')
    await sleep(1200)
    if (alive) game = hideMismatch(game)
  }

  async function finish(spoken: Promise<void>) {
    celebrations++
    const { offerNextLevel } = api.success()
    await Promise.all([spoken, sleep(1500)])
    if (!alive) return
    api.speak([praiseKey(api.rng)])
    await sleep(2500)
    if (!alive) return
    if (offerNextLevel) offer = true
    else newBoard()
  }

  function newBoard() {
    game = newGame(buildDeck(level, api.rng))
    api.speak(['memory.start'])
  }
</script>

<main data-testid="memory" data-level={level}>
  <div class="board" style:left="{left}px" style:top="{top}px" style:width="{boardW}px" style:height="{boardH}px"
    style:grid-template-columns="repeat({spec.cols}, {size}px)" style:grid-auto-rows="{size}px" style:gap="{GAP}px">
    {#each game.deck as c, i (c.id)}
      {@const st = stateOf(i)}
      <button
        class="card {st}"
        data-testid="card-{i}"
        data-pair={c.pairId}
        data-state={st}
        aria-label={st === 'down' ? 'Karte' : c.word}
        onclick={() => click(i)}
      >
        <span class="inner">
          <span class="back"><img src={img('2B50')} alt="" /></span>
          <span class="front">
            {#if c.kind === 'letter'}
              <span class="letter" style:font-size="{size * 0.62}px">{c.letter}</span>
            {:else}
              <img src={img(c.image!)} alt="" />
            {/if}
          </span>
        </span>
      </button>
    {/each}
  </div>

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
  {#if offer}
    <NextLevelOffer onstay={() => { offer = false; newBoard() }} onharder={() => api.goLevel(level + 1)} />
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; }
  .board { position: absolute; display: grid; }
  .card { padding: 0; background: none; perspective: 900px; }
  .inner { position: relative; display: block; width: 100%; height: 100%; transition: transform 0.35s; transform-style: preserve-3d; }
  .up .inner, .matched .inner { transform: rotateY(180deg); }
  .back, .front { position: absolute; inset: 0; border-radius: 28px; display: grid; place-items: center; backface-visibility: hidden; box-shadow: 0 8px 0 var(--brand-soft); }
  .back { background: var(--brand); }
  .back img { width: 55%; height: 55%; }
  .front { background: var(--card); color: var(--ink); transform: rotateY(180deg); }
  .front img { width: 80%; height: 80%; }
  .letter { font-weight: 600; color: var(--brand); line-height: 1; }
  .matched .front { background: #e4f9e6; box-shadow: 0 0 0 8px #7ee08a; }
  .card:hover .inner:not(:where(.up *, .matched *)) { transform: scale(1.04); }
</style>
