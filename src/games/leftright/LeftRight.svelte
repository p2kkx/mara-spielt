<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { icon } from '../../core/img'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import type { GameApi } from '../types'
  import { ROUND, askSpeech, hintSpeech, nextSide, viaKeys, winSpeech, type Side } from './logic'
  import { sleep } from '../../core/sleep'

  let { level, api }: { level: number; api: GameApi } = $props()

  const SIDES: { side: Side; word: string; icon: string }[] = [
    { side: 'left', word: 'links', icon: '1F449' }, // the one pointing right, mirrored
    { side: 'right', word: 'rechts', icon: '1F449' },
  ]

  let target = $state<Side>('left')
  let done = $state(0)
  let hop = $state<Side | null>(null)
  let glow = $state<Side | null>(null)
  let busy = $state(false)
  let celebrations = $state(0)
  let offer = $state(false)
  let alive = true
  const history: Side[] = []
  let prompts = 0
  let asking = $state<'click' | 'keys'>('click')

  function ask() {
    target = nextSide(api.rng, history)
    history.push(target)
    glow = null
    const keys = viaKeys(prompts++)
    asking = keys ? 'keys' : 'click'
    api.speak(askSpeech(keys, target))
  }

  onMount(ask)
  onDestroy(() => { alive = false })

  async function choose(side: Side) {
    if (busy || offer) return
    if (side !== target) {
      api.jingle('gentle')
      glow = target
      api.speak(hintSpeech(target))
      return
    }
    busy = true
    hop = side
    api.jingle('pop')
    done++
    if (done < ROUND) {
      await sleep(700)
      if (!alive) return
      hop = null
      busy = false
      ask()
      return
    }
    celebrations++
    const { offerNextLevel } = api.success()
    api.speak(winSpeech(api.rng))
    await sleep(2200)
    if (!alive) return
    hop = null
    done = 0
    busy = false
    if (offerNextLevel) offer = true
    else ask()
  }

  function onKey(e: KeyboardEvent) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    if (!e.repeat) void choose(e.key === 'ArrowLeft' ? 'left' : 'right')
  }
</script>

<svelte:window onkeydown={onKey} />

<main data-testid="leftright" data-level={level} data-target={target} data-asking={asking}>
  {#each SIDES as s (s.side)}
    <button class="panel {s.side}" class:glow={glow === s.side} data-testid="side-{s.side}" onclick={() => choose(s.side)}>
      <img class:mirror={s.side === 'left'} src={icon(s.icon)} alt="" />
      <span>{s.word}</span>
    </button>
  {/each}

  <img class="cat" class:left={hop === 'left'} class:right={hop === 'right'} src={icon('1F431')} alt="" />

  <div class="pips" data-testid="pips">
    {#each Array(ROUND) as _, i}<span class:on={i < done}></span>{/each}
  </div>

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
  {#if offer}
    <NextLevelOffer onstay={() => { offer = false; ask() }} onharder={() => api.goLevel(level + 1)} />
  {/if}
</main>

<style>
  .mirror { transform: scaleX(-1); }
  main { position: absolute; inset: 0; }
  .panel { position: absolute; top: 200px; width: 650px; height: 620px; border-radius: 60px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 20px; font-size: 90px; color: #1f1530; font-weight: 600; box-shadow: 0 14px 0 rgba(0, 0, 0, 0.18); }
  .panel.left { left: 60px; background: #5ec8f2; }
  .panel.right { right: 60px; background: #ff9f43; }
  .panel img { width: 260px; height: 260px; }
  .panel.glow { animation: pulse 0.9s ease-in-out infinite; will-change: transform; }
  .cat { position: absolute; left: 700px; top: 420px; width: 200px; height: 200px; z-index: 2; pointer-events: none; transition: transform 0.4s; }
  .cat.left { transform: translateX(-380px) translateY(-60px); }
  .cat.right { transform: translateX(380px) translateY(-60px); }
  .pips { position: absolute; left: 0; right: 0; top: 860px; display: flex; gap: 24px; justify-content: center; }
  .pips span { width: 40px; height: 40px; border-radius: 50%; background: var(--card); color: var(--ink); box-shadow: inset 0 0 0 6px var(--brand-soft); }
  .pips span.on { background: var(--brand); box-shadow: none; }
  @keyframes pulse { 50% { transform: scale(1.04); } }
</style>
