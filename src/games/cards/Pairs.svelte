<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { img } from '../../core/img'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import type { GameApi } from '../types'
  import CardView from './CardView.svelte'
  import Fox from './Fox.svelte'
  import Hand from './Hand.svelte'
  import { ODD, ODD_ICON, drawFrom, finished, foxPick, hasOdd, newPairs, type PairsState } from './pairs'
  import { askSpeech, winSpeech } from './speech'

  let { level, api }: { level: number; api: GameApi } = $props()
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
  /** `?foxMs=` is the fox's thinking pause (tests make it short). */
  const foxMs = untrack(() => Number(api.param('foxMs') ?? 1300))

  let st = $state<PairsState>(untrack(() => newPairs(api.rng)))
  let picked = $state<number | null>(null) // the card of the child's hand the fox is taking
  let busy = $state(false)
  let celebrations = $state(0)
  let offer = $state(false)
  let alive = true
  let ended = $state<'child' | 'fox' | null>(null)

  onMount(() => api.speak([...askSpeech(level), 'cards.yourturn']))
  onDestroy(() => { alive = false })

  const pic = (p: string) => (p === ODD ? ODD_ICON : p)

  /** The child draws card `i` of the fox's hand. */
  async function take(i: number) {
    if (busy || offer || st.turn !== 'child') return
    busy = true
    const r = drawFrom(st, i)
    st = r.s
    api.jingle('pop')
    if (r.matched) api.speak(['cards.pair'])
    if (finished(st)) return void (await end())
    await sleep(foxMs)
    if (!alive) return
    // the fox takes a random card from the child's hand
    picked = foxPick(st, api.rng)
    await sleep(Math.min(foxMs, 800))
    if (!alive) return
    const f = drawFrom(st, picked)
    picked = null
    st = f.s
    api.jingle('pop')
    if (f.matched) api.speak(['cards.pair'])
    if (finished(st)) return void (await end())
    api.speak(['cards.yourturn'])
    busy = false
  }

  async function end() {
    ended = hasOdd(st.child) ? 'child' : 'fox'
    celebrations++
    const { offerNextLevel } = api.success() // both get a star on screen, the child's is the real one
    api.speak([ended === 'child' ? 'cards.pechvogel.child' : 'cards.pechvogel.fox', ...winSpeech(api.rng)])
    await sleep(3200)
    if (!alive) return
    if (offerNextLevel) offer = true
    else again()
  }

  function again() {
    st = newPairs(api.rng)
    ended = null
    busy = false
    api.speak(['cards.yourturn'])
  }

  const foxStep = $derived(Math.min(120, 1300 / Math.max(1, st.fox.length)))
  const youStep = $derived(Math.min(130, 1300 / Math.max(1, st.child.length)))
</script>

<main data-testid="cards" data-level={level} data-game="pairs" data-turn={st.turn} data-laid={st.laid.length} data-fox-count={st.fox.length} data-child-count={st.child.length} data-ended={ended ?? ''}>
  <Fox x={80} y={200} size={140} bounce={st.turn === 'fox'} />
  <Hand x={240} y={220} on={st.turn === 'fox' && !ended} />
  {#each st.fox as _c, i (i)}
    <button class="fcard" data-testid="fox-card-{i}" aria-label="Karte ziehen" style:left="{800 - (st.fox.length * foxStep) / 2 + i * foxStep}px" disabled={busy} onclick={() => take(i)}>
      <CardView kind="back" w={110} h={154} />
    </button>
  {/each}

  <div class="laid" data-testid="laid">
    {#each st.laid as l, i (i)}
      <span class="pair" class:fox={l.by === 'fox'} style:left="{60 + (i % 5) * 120}px" style:top="{Math.floor(i / 5) * 130}px">
        <CardView kind="pic" pic={l.pic} w={80} h={112} />
      </span>
    {/each}
  </div>

  <Hand x={90} y={800} on={st.turn === 'child' && !ended} />
  {#each st.child as c, i (c.pic)}
    <span class="ycard" class:lifted={picked === i} style:left="{800 - (st.child.length * youStep) / 2 + i * youStep}px">
      <CardView kind="pic" pic={pic(c.pic)} w={110} h={154} lifted={picked === i} />
    </span>
  {/each}

  {#if ended}
    <div class="stars" data-testid="end-stars">
      <span class:you={true}><img src={img('2B50')} alt="" />Du</span>
      <span><img src={img('2B50')} alt="" />Fuchs</span>
    </div>
  {/if}

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
  {#if offer}
    <NextLevelOffer onstay={() => { offer = false; again() }} onharder={() => api.goLevel(level + 1)} />
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; }
  .fcard { position: absolute; top: 205px; width: 110px; height: 154px; padding: 0; background: transparent; border-radius: 18px; }
  .fcard:hover:not(:disabled) { transform: translateY(8px); }
  .ycard { position: absolute; top: 780px; }
  .laid { position: absolute; left: 480px; top: 380px; width: 700px; height: 300px; }
  .pair { position: absolute; }
  .pair.fox { opacity: 0.85; }
  .stars { position: absolute; left: 0; right: 0; top: 340px; display: flex; justify-content: center; gap: 120px; font-size: 56px; font-weight: 700; color: var(--brand); pointer-events: none; }
  .stars span { display: flex; align-items: center; gap: 12px; }
  .stars img { width: 120px; height: 120px; }
</style>
