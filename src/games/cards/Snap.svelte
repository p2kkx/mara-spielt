<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { speakOn } from '../../app/speakOn'
  import { img } from '../../core/img'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import type { GameApi } from '../types'
  import CardView from './CardView.svelte'
  import Fox from './Fox.svelte'
  import { SNAP_CARDS, claim, finished, flip, makeSnapDeck, newSnap, type SnapState } from './snap'
  import { askSpeech, winSpeech } from './speech'

  let { level, api }: { level: number; api: GameApi } = $props()
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
  /** `?snapMs=` is the pause between cards, `?foxMs=` how long the fox waits before it snaps (tests make both short). */
  const flipMs = untrack(() => Number(api.param('snapMs') ?? 2200))
  const foxMs = untrack(() => Number(api.param('foxMs') ?? 2500))

  let s = $state<SnapState>(untrack(() => newSnap(makeSnapDeck(api.rng))))
  let foxHop = $state(0)
  let celebrations = $state(0)
  let offer = $state(false)
  let alive = true
  let resolveClaim: ((who: 'child' | 'fox') => void) | null = null
  let foxTimer: ReturnType<typeof setTimeout> | undefined
  let gameNo = 0

  onMount(() => { api.speak(askSpeech(level)); void run() })
  onDestroy(() => { alive = false; clearTimeout(foxTimer); resolveClaim?.('fox') })

  async function run() {
    const my = ++gameNo
    await sleep(Math.max(flipMs, 1500))
    while (alive && my === gameNo) {
      const next = flip(s)
      if (!next) break
      s = next
      api.jingle('pop')
      if (s.open) {
        const who = await new Promise<'child' | 'fox'>((res) => { resolveClaim = res; foxTimer = setTimeout(() => res('fox'), foxMs) })
        clearTimeout(foxTimer)
        resolveClaim = null
        if (!alive) return
        s = claim(s, who).s
        if (who === 'fox') foxHop++
        api.speak([who === 'child' ? 'cards.snap.child' : 'cards.snap.fox'])
        await sleep(Math.min(1400, flipMs))
      }
      await sleep(flipMs)
    }
    if (!alive || my !== gameNo || !finished(s)) return
    celebrations++
    const { offerNextLevel } = api.success()
    api.speak([...winSpeech(api.rng)])
    await sleep(2600)
    if (!alive) return
    if (offerNextLevel) offer = true
    else again()
  }

  function again() {
    s = newSnap(makeSnapDeck(api.rng))
    api.speak(askSpeech(level))
    void run()
  }

  /** The bell (or space bar). Without a pair nothing happens except a friendly word. */
  function bell() {
    if (offer) return
    if (resolveClaim && s.open) resolveClaim('child')
    else { api.jingle('gentle'); api.speak(['cards.nopair']) }
  }
  function key(e: KeyboardEvent) {
    if (e.code === 'Space' && !e.repeat) { e.preventDefault(); bell() }
  }
</script>

<svelte:window onkeydown={key} />
<main data-testid="cards" data-level={level} data-game="snap" data-open={s.open} data-child={s.child} data-fox={s.fox} data-flipped={s.flipped}>
  {#key foxHop}<Fox x={1330} y={150} bounce={foxHop > 0} />{/key}
  <div class="score fox">Fuchs {s.fox}</div>
  <div class="score you">Du {s.child}</div>

  {#each [0, 1] as p (p)}
    <div class="pile" style:left="{p === 0 ? 420 : 980}px" data-testid="pile-{p}" class:open={s.open}>
      {#if s.tops[p]}<CardView kind="pic" pic={s.tops[p]!} w={200} h={280} />{:else}<span class="empty"></span>{/if}
    </div>
  {/each}

  <button class="bell" class:glow={s.open} data-testid="bell" aria-label="Klingel" use:speakOn={['cards.bell']} onclick={bell}>
    <img src={img('1F6CE')} alt="" />
  </button>
  <div class="dots" aria-hidden="true">
    {#each Array.from({ length: SNAP_CARDS }, (_, i) => i) as i}<span class:on={i < s.flipped}></span>{/each}
  </div>

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
  {#if offer}
    <NextLevelOffer onstay={() => { offer = false; again() }} onharder={() => api.goLevel(level + 1)} />
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; }
  .score { position: absolute; font-size: 54px; font-weight: 700; color: var(--brand); }
  .score.fox { right: 140px; top: 330px; }
  .score.you { left: 140px; top: 420px; }
  .pile { position: absolute; top: 230px; width: 200px; height: 280px; }
  .pile .empty { display: block; width: 200px; height: 280px; border-radius: 18px; box-shadow: inset 0 0 0 6px var(--brand-soft); }
  .pile.open { animation: shake 0.5s ease-in-out infinite; }
  .bell { position: absolute; left: 640px; top: 640px; width: 320px; height: 190px; border-radius: 44px; background: var(--card); color: var(--ink); box-shadow: 0 10px 0 var(--brand); display: grid; place-items: center; }
  .bell img { width: 130px; height: 130px; pointer-events: none; }
  .bell.glow { background: #ffe38a; animation: pulse 0.5s ease-in-out infinite; }
  .bell:active { transform: translateY(6px); box-shadow: none; }
  .dots { position: absolute; left: 0; right: 0; top: 900px; display: flex; justify-content: center; gap: 12px; }
  .dots span { width: 22px; height: 22px; border-radius: 50%; background: var(--brand-soft); }
  .dots span.on { background: var(--brand); }
  @keyframes pulse { 50% { transform: scale(1.06); } }
  @keyframes shake { 25% { transform: rotate(-1.5deg); } 75% { transform: rotate(1.5deg); } }
</style>
