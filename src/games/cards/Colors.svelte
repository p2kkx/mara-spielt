<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import { SHOW_ANSWER_AFTER } from '../shared/hints'
  import type { GameApi } from '../types'
  import CardView from './CardView.svelte'
  import Fox from './Fox.svelte'
  import Hand from './Hand.svelte'
  import { canPlay, drawOne, foxMove, newColors, play, playableIndexes, type ColorsState } from './colors'
  import { askSpeech, winSpeech } from './speech'

  let { level, api }: { level: number; api: GameApi } = $props()
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
  const foxMs = untrack(() => Number(api.param('foxMs') ?? 1300))

  let st = $state<ColorsState>(untrack(() => newColors(api.rng)))
  let hintOn = $state(false) // the playable cards (or the draw pile) glow, from the third mistake in a turn
  let misses = 0
  let busy = $state(false)
  let celebrations = $state(0)
  let offer = $state(false)
  let alive = true

  const top = $derived(st.pile.at(-1)!)
  const playable = $derived(playableIndexes(st.child, top))
  const mustDraw = $derived(st.turn === 'child' && !st.winner && playable.length === 0)

  onMount(() => api.speak([...askSpeech(level), 'cards.yourturn']))
  onDestroy(() => { alive = false })

  async function after() {
    if (st.winner) return void (await end())
    if (st.turn === 'fox') await foxTurn()
    else {
      hintOn = false
      misses = 0
      api.speak([playableIndexes(st.child, st.pile.at(-1)!).length ? 'cards.yourturn' : 'cards.draw'])
      busy = false
    }
  }

  async function foxTurn() {
    await sleep(foxMs)
    if (!alive) return
    const m = foxMove(st, api.rng)
    st = m.kind === 'play' ? play(st, m.index) : drawOne(st, api.rng)
    api.jingle('pop')
    await sleep(Math.min(foxMs, 600))
    if (alive) await after()
  }

  async function end() {
    busy = true
    celebrations++
    const { offerNextLevel } = api.success() // the child gets the star even when the fox wins
    api.speak([st.winner === 'child' ? 'cards.child.win' : 'cards.fox.win', ...(st.winner === 'child' ? winSpeech(api.rng) : [])])
    await sleep(3200)
    if (!alive) return
    if (offerNextLevel) offer = true
    else again()
  }
  function again() {
    st = newColors(api.rng)
    hintOn = false
    misses = 0
    busy = false
    api.speak(['cards.yourturn'])
  }

  /** First only the rule is said; from the third mistake in a turn the right cards glow too. */
  function mistake() {
    api.jingle('gentle')
    misses++
    if (misses >= SHOW_ANSWER_AFTER) hintOn = true
    api.speak(hintOn ? ['hint.not_quite', 'cards.hint.play', 'hint.glow'] : ['hint.not_quite', 'cards.hint.play'])
  }

  function tapCard(i: number) {
    if (busy || offer || st.turn !== 'child') return
    if (!canPlay(st.child[i], top)) {
      mistake()
      return
    }
    busy = true
    st = play(st, i)
    api.jingle('pop')
    void after()
  }
  function tapDraw() {
    if (busy || offer || st.turn !== 'child') return
    if (playable.length > 0) {
      mistake()
      return
    }
    busy = true
    st = drawOne(st, api.rng)
    api.jingle('pop')
    void after()
  }

  const foxStep = $derived(Math.min(110, 1200 / Math.max(1, st.fox.length)))
  const youStep = $derived(Math.min(150, 1400 / Math.max(1, st.child.length)))
</script>

<main data-testid="cards" data-level={level} data-game="colors" data-top="{top.color}.{top.n}" data-turn={st.turn} data-winner={st.winner ?? ''} data-playable={playable.join(',')} data-child-count={st.child.length} data-fox-count={st.fox.length}>
  <Fox x={80} y={200} size={140} bounce={st.turn === 'fox' && !st.winner} />
  <Hand x={240} y={220} on={st.turn === 'fox' && !st.winner} />
  {#each st.fox as _c, i (i)}
    <span class="fcard" style:left="{800 - (st.fox.length * foxStep) / 2 + i * foxStep}px"><CardView kind="back" w={96} h={134} /></span>
  {/each}

  <button class="draw" class:glow={mustDraw && hintOn} data-testid="draw" aria-label="Karte ziehen" style:left="560px" onclick={tapDraw}>
    <CardView kind="back" w={150} h={210} glow={mustDraw && hintOn} />
    <span class="count">{st.draw.length}</span>
  </button>
  <div class="pile" style:left="860px" data-testid="pile">
    {#key st.pile.length}<CardView kind="num" color={top.color} n={top.n} w={150} h={210} />{/key}
  </div>

  <Hand x={90} y={760} on={st.turn === 'child' && !st.winner} />
  {#each st.child as c, i (`${c.color}.${c.n}`)}
    <button class="ycard" data-testid="hand-{i}" data-card="{c.color}.{c.n}" aria-label="Karte {c.n}" style:left="{800 - (st.child.length * youStep) / 2 + i * youStep}px" onclick={() => tapCard(i)}>
      <CardView kind="num" color={c.color} n={c.n} w={130} h={182} glow={hintOn && st.turn === 'child' && playable.includes(i)} />
    </button>
  {/each}

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
  {#if offer}
    <NextLevelOffer onstay={() => { offer = false; again() }} onharder={() => api.goLevel(level + 1)} />
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; }
  .fcard { position: absolute; top: 205px; }
  .draw { position: absolute; top: 420px; width: 150px; height: 210px; padding: 0; background: transparent; border-radius: 18px; }
  .count { position: absolute; right: -14px; bottom: -14px; min-width: 56px; height: 56px; border-radius: 28px; background: var(--card); color: var(--brand); font-size: 36px; font-weight: 700; display: grid; place-items: center; box-shadow: 0 3px 0 var(--brand-soft); }
  .pile { position: absolute; top: 420px; width: 150px; height: 210px; }
  .ycard { position: absolute; top: 740px; width: 130px; height: 190px; padding: 0; background: transparent; border-radius: 18px; }
  .ycard:hover { transform: translateY(-10px); }
</style>
