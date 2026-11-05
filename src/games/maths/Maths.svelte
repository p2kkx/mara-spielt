<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { fade } from 'svelte/transition'
  import { img } from '../../core/img'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import NumberPad from '../shared/NumberPad.svelte'
  import { SHOW_ANSWER_AFTER } from '../shared/hints'
  import type { GameApi } from '../types'
  import { askSpeech, caption, hintSpeech, makeTask, winSpeech, type Task } from './logic'

  let { level, api }: { level: number; api: GameApi } = $props()
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

  let task = $state<Task>(untrack(() => makeTask(level, api.rng)))
  /** The second step of the picture has happened: new things rolled in, or some flew away. */
  let moved = $state(false)
  let aided = $state(0)
  let glowPad = $state<number | null>(null)
  let misses = 0
  let busy = $state(false)
  let celebrations = $state(0)
  let offer = $state(false)
  let alive = true

  const padValues = $derived(level === 1 ? [1, 2, 3, 4, 5] : level === 2 ? [0, 1, 2, 3, 4, 5] : Array.from({ length: 11 }, (_, i) => i))
  /** Item i of the add/sub scene: five per row. */
  const slot = (i: number) => ({ x: 330 + (i % 5) * 150, y: 230 + Math.floor(i / 5) * 160 })

  async function begin() {
    moved = false; aided = 0; glowPad = null; misses = 0
    api.speak(askSpeech(task))
    await sleep(900)
    if (alive) moved = true
  }
  onMount(() => void begin())
  onDestroy(() => { alive = false })

  async function solved() {
    busy = true
    celebrations++
    const { offerNextLevel } = api.success()
    api.speak(winSpeech(api.rng))
    await sleep(2200)
    if (!alive) return
    busy = false
    if (offerNextLevel) offer = true
    else next()
  }
  function next() {
    task = makeTask(level, api.rng, task.id)
    void begin()
  }

  function pick(n: number) {
    if (busy || offer) return
    if (n === task.answer) { glowPad = null; api.jingle('pop'); void solved() }
    else {
      misses++
      api.jingle('gentle')
      if (misses >= SHOW_ANSWER_AFTER) glowPad = task.answer
      api.speak(hintSpeech(task, misses))
    }
  }

  function aid() {
    if (busy || aided >= task.answer) return
    aided++
    api.speak([`numwin.${aided}`])
  }
</script>

<main data-testid="maths" data-level={level} data-kind={task.kind} data-answer={task.answer}>
  {#key task}
  <div class="swap" in:fade={{ delay: 300, duration: 300 }} out:fade={{ duration: 250 }}>
  {#if task.kind === 'add' || task.kind === 'sub'}
    <div class="scene" class:basket={task.kind === 'add'}></div>
    {#each Array.from({ length: task.kind === 'add' ? task.a + task.b : task.a }, (_, i) => i) as i (i)}
      {@const gone = task.kind === 'sub' && moved && i >= task.a - task.b}
      {@const waiting = task.kind === 'add' && !moved && i >= task.a}
      <img class="item" class:gone class:waiting src={img(task.picture)} alt="" style:left="{slot(i).x}px" style:top="{slot(i).y}px" data-testid="thing-{i}" data-gone={gone} />
    {/each}
  {:else if task.kind === 'bond'}
    {#each Array.from({ length: 10 }, (_, i) => i) as i (i)}
      {@const x = 340 + (i % 5) * 160}
      {@const y = 250 + Math.floor(i / 5) * 160}
      {#if i < task.a}
        <div class="cell full" style:left="{x}px" style:top="{y}px"></div>
      {:else if i - task.a < aided}
        <div class="cell aided" style:left="{x}px" style:top="{y}px"></div>
      {:else}
        <button class="cell empty" style:left="{x}px" style:top="{y}px" data-testid="cell-{i}" aria-label="leer" onclick={aid}></button>
      {/if}
    {/each}
  {:else}
    {#each Array.from({ length: task.a }, (_, p) => p) as p (p)}
      {@const px = 800 - (task.a * 380 - 40) / 2 + p * 380}
      <div class="plate" style:left="{px}px" data-testid="plate-{p}">
        {#each Array.from({ length: task.b }, (_, c) => c) as c (c)}
          <img src={img(task.picture)} alt="" style:left="{task.b === 2 ? 40 + c * 140 : 14 + c * 108}px" style:top="{c % 2 === 0 ? 50 : 100}px" />
        {/each}
      </div>
    {/each}
  {/if}

  <div class="sum" data-testid="sum">{caption(task)}</div>
  </div>
  {/key}
  <NumberPad values={padValues} onpick={pick} glow={glowPad} disabled={busy} />

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
  {#if offer}
    <NextLevelOffer onstay={() => { offer = false; next() }} onharder={() => api.goLevel(level + 1)} />
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; }
  .swap { position: absolute; inset: 0; }
  .scene { position: absolute; left: 280px; top: 190px; width: 820px; height: 330px; border-radius: 48px; background: var(--card); color: var(--ink); box-shadow: 0 10px 0 var(--brand-soft); }
  .scene.basket { background: #f3dcb4; box-shadow: 0 10px 0 #c99a55; }
  .item { position: absolute; width: 120px; height: 120px; transition: transform 0.9s ease-in, opacity 0.9s; }
  .item.waiting { transform: translateX(480px); }
  .item.gone { transform: translate(700px, -420px); opacity: 0; }
  .cell { position: absolute; width: 140px; height: 140px; border-radius: 28px; background: var(--card); color: var(--ink); box-shadow: inset 0 0 0 6px var(--brand-soft); padding: 0; }
  .cell.full, .cell.aided { background: radial-gradient(circle at 50% 50%, var(--brand) 0 44px, #fff 46px); }
  .cell.aided { background: radial-gradient(circle at 50% 50%, #f5a000 0 44px, #fff 46px); }
  .cell.empty { background: #fff7d6; }
  .plate { position: absolute; top: 280px; width: 340px; height: 240px; border-radius: 50%; background: radial-gradient(circle at 50% 50%, #fff 0 62%, #e9e4f0 64% 100%); box-shadow: 0 10px 0 var(--brand-soft); }
  .plate img { position: absolute; width: 110px; height: 110px; }
  .sum { position: absolute; left: 0; right: 0; top: 590px; text-align: center; font-size: 110px; font-weight: 700; color: var(--brand); }
</style>
