<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { img } from '../../core/img'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import type { GameApi } from '../types'
  import { LEVELS, dirFromKey, hintSpeech, newState, parseMaze, pickMaze, solve, startSpeech, stepFor, winSpeech, type Dir } from './logic'

  let { level, api }: { level: number; api: GameApi } = $props()

  const def = untrack(() => LEVELS[level - 1])
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
  const ARROWS: { dir: Dir; icon: string }[] = [
    { dir: 'up', icon: '2B06' },
    { dir: 'left', icon: '2B05' },
    { dir: 'down', icon: '2B07' },
    { dir: 'right', icon: '27A1' },
  ]

  let mazeIndex = $state(untrack(() => pickMaze(level, api.rng)))
  const maze = $derived(parseMaze(def.mazes[mazeIndex]))
  let pos = $state(untrack(() => newState(parseMaze(def.mazes[mazeIndex]))))
  let busy = $state(false)
  let bump = $state(false)
  let celebrations = $state(0)
  let offer = $state(false)
  let alive = true

  const blocked = $derived(def.allowed.filter((d) => stepFor(pos, maze, d, def.allowed).result === 'blocked'))
  const cell = $derived(Math.floor(Math.min(1080 / maze.cols, 700 / maze.rows, 150)))
  const left = $derived(60 + (1120 - maze.cols * cell) / 2)
  const top = $derived(170 + (780 - maze.rows * cell) / 2)

  onMount(() => { api.speak(startSpeech()) })
  onDestroy(() => { alive = false })

  async function go(dir: Dir) {
    if (busy || offer) return
    const r = stepFor(pos, maze, dir, def.allowed)
    pos = r.state
    if (r.result === 'ignored') {
      api.jingle('gentle')
      api.speak(hintSpeech())
    } else if (r.result === 'blocked') {
      api.jingle('gentle')
      bump = true
      setTimeout(() => { bump = false }, 350)
    } else if (r.result === 'goal') {
      busy = true
      celebrations++
      const { offerNextLevel } = api.success()
      api.speak(winSpeech(api.rng))
      await sleep(2200)
      if (!alive) return
      if (offerNextLevel) offer = true
      else next()
    } else {
      api.jingle('pop')
    }
  }

  function next() {
    mazeIndex = pickMaze(level, api.rng, mazeIndex)
    pos = newState(parseMaze(def.mazes[mazeIndex]))
    busy = false
    api.speak(startSpeech())
  }

  function onKey(e: KeyboardEvent) {
    const dir = dirFromKey(e.key)
    if (dir === null) return
    e.preventDefault()
    if (!e.repeat) void go(dir)
  }
</script>

<svelte:window onkeydown={onKey} />

<main
  data-testid="dig"
  data-level={level}
  data-maze={mazeIndex}
  data-x={pos.x}
  data-y={pos.y}
  data-bumps={pos.bumps}
  data-blocked={blocked.join(',')}
  data-solution={(solve(maze, def.allowed) ?? []).join(',')}
>
  <div class="maze" data-testid="maze" style:left="{left}px" style:top="{top}px" style:width="{maze.cols * cell}px" style:height="{maze.rows * cell}px">
    {#each maze.walls as row, y}
      {#each row as wall, x}
        <div class="cell" class:stone={wall} style:left="{x * cell}px" style:top="{y * cell}px" style:width="{cell}px" style:height="{cell}px">
          {#if wall}<img src={img('1FAA8')} alt="" />{/if}
        </div>
      {/each}
    {/each}
    <img class="goal" src={img('1F3C1')} alt="" style:left="{maze.goal.x * cell}px" style:top="{maze.goal.y * cell}px" style:width="{cell}px" style:height="{cell}px" style:padding="{Math.round(cell * 0.06)}px" />
    <img class="vehicle" class:bump src={img('1F69C')} alt="" data-testid="vehicle" style:left="{pos.x * cell}px" style:top="{pos.y * cell}px" style:width="{cell}px" style:height="{cell}px" style:padding="{Math.round(cell * 0.06)}px" />
  </div>

  <div class="pad">
    {#each ARROWS as a (a.dir)}
      <button class="arrow {a.dir}" data-testid="pad-{a.dir}" aria-label={a.dir} onclick={() => go(a.dir)}>
        <img src={img(a.icon)} alt="" />
      </button>
    {/each}
  </div>

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
  {#if offer}
    <NextLevelOffer onstay={() => { offer = false; next() }} onharder={() => api.goLevel(level + 1)} />
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; }
  .maze { position: absolute; background: var(--card); color: var(--ink); border-radius: 20px; box-shadow: 0 0 0 8px var(--brand), 0 12px 0 8px var(--brand-soft); overflow: hidden; }
  .cell { position: absolute; box-sizing: border-box; border: 2px solid var(--brand-soft); display: grid; place-items: center; }
  .stone { background: #eee; }
  .cell img { width: 80%; height: 80%; }
  /* padding in px (set below): a percentage would refer to the width of the whole maze, not the cell */
  .goal, .vehicle { position: absolute; box-sizing: border-box; }
  .vehicle { transition: left 0.18s, top 0.18s; z-index: 2; }
  .vehicle.bump { animation: bump 0.35s; }
  .pad { position: absolute; left: 1240px; top: 380px; width: 330px; height: 300px; }
  .arrow { position: absolute; width: 120px; height: 120px; border-radius: 30px; background: var(--card); color: var(--ink); box-shadow: 0 8px 0 var(--brand-soft); display: grid; place-items: center; }
  .arrow img { width: 70px; height: 70px; }
  .up { left: 105px; top: 0; }
  .left { left: 0; top: 135px; }
  .down { left: 105px; top: 135px; }
  .right { left: 210px; top: 135px; }
  .glow { background: #ffd84a; animation: pulse 0.8s ease-in-out infinite; }
  @keyframes pulse { 50% { transform: scale(1.1); } }
  @keyframes bump { 25% { transform: translateX(-8px); } 60% { transform: translateX(8px); } }
</style>
