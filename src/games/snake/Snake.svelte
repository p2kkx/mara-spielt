<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { img } from '../../core/img'
  import type { GameApi } from '../types'
  import { dirFromKey, type Dir } from '../dig/logic'
  import { COLS, GOAL, ROWS, canMove, facing, newSnake, speedMs, steer, step, tailAngle } from './snake'
  import { praiseKey } from '../shared/praise'

  let { level, api, auto }: { level: number; api: GameApi; auto: boolean } = $props()

  const CELL = 90
  const LEFT = 80
  const TOP = 200
  /** A star for every this many apples. The game never ends by itself: the snake keeps growing. */
  const base = untrack(() => Number(api.param('apples') ?? GOAL))
  const baseMs = untrack(() => Number(api.param('snakeMs') ?? 1300))
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
  const ARROWS: { dir: Dir; icon: string }[] = [
    { dir: 'up', icon: '2B06' },
    { dir: 'left', icon: '2B05' },
    { dir: 'down', icon: '2B07' },
    { dir: 'right', icon: '27A1' },
  ]

  let crashed = $state(false)
  let snake = $state(untrack(() => newSnake(api.rng)))
  /** The creeping snake only moves once the child has chosen a direction, and waits when it cannot go on. */
  let dir = $state<Dir | null>(null)
  /** Which way the head looks (degrees, the drawing looks right). */
  const face = $derived({ right: 0, down: 90, left: 180, up: -90 }[facing(snake, dir)])
  let busy = false
  let bump = $state(false)
  let alive = true
  let timer: ReturnType<typeof setTimeout> | undefined
  let told = false
  /** Steps of the creeping snake in this round: it speeds up very slowly with them. */
  let steps = 0

  onMount(() => {
    api.speak([auto ? 'snake.start.auto' : 'snake.start.manual'])
    if (auto) schedule()
  })
  onDestroy(() => { alive = false; clearTimeout(timer) })

  function schedule() {
    clearTimeout(timer)
    timer = setTimeout(tick, speedMs(snake.eaten, steps, baseMs))
  }

  function tick() {
    if (!alive) return
    if (dir && !busy) {
      dir = steer(snake, dir) // turns away from a wall by itself
      void move(dir)
    }
    schedule()
  }

  async function move(d: Dir, fromKey = false) {
    const r = step(snake, d, api.rng, Infinity)
    if (r.result === 'ignored') {
      if (fromKey) hint()
      return
    }
    if (r.result === 'blocked') {
      bump = true
      setTimeout(() => { bump = false }, 350)
      api.jingle('gentle')
      // The creeping snake turns away from walls by itself, so this is its own body: it bit itself.
      if (auto) return void crash()
      // Step by step: it stops and waits for the next arrow; it only ends when it cannot go anywhere any more.
      if (!canMove(snake)) return void crash()
      if (fromKey) hint()
      return
    }
    snake = r.state
    steps++
    if (r.result === 'moved') return
    api.jingle('pop')
    if (snake.eaten % base === 0) {
      api.success() // a star for every few apples; no win animation over the running snake, it just goes on
      api.speak([praiseKey(api.rng)])
    }
  }

  function hint() {
    if (told) return
    told = true
    api.speak(['snake.hint'])
    setTimeout(() => { told = false }, 6000)
  }

  /** It cannot go on (bit itself, or stuck): praise for how far it came, then a new short snake. */
  async function crash() {
    busy = true
    crashed = true
    api.speak(['snake.over'])
    await sleep(2800)
    if (!alive) return
    crashed = false
    restart()
  }

  function restart() {
    snake = newSnake(api.rng)
    steps = 0
    dir = null
    busy = false
    api.speak([auto ? 'snake.start.auto' : 'snake.start.manual'])
  }

  function press(d: Dir) {
    if (busy) return
    if (auto) {
      const r = step(snake, d, api.rng, Infinity)
      if (r.result === 'ignored') return hint()
      dir = d
    } else void move(d, true)
  }

  function onKey(e: KeyboardEvent) {
    const d = dirFromKey(e.key)
    if (d === null) return
    e.preventDefault()
    if (!e.repeat) press(d)
  }
</script>

<svelte:window onkeydown={onKey} />

<main
  data-testid="snake"
  data-snake={auto ? 'auto' : 'manual'}
  data-level={level}
  data-head="{snake.body[0].x},{snake.body[0].y}"
  data-apple="{snake.apple.x},{snake.apple.y}"
  data-crashed={crashed}
  data-eaten={snake.eaten}
  data-length={snake.body.length}
  data-dir={dir ?? ''}
>
  <div class="field" data-testid="maze" style:left="{LEFT}px" style:top="{TOP}px" style:width="{COLS * CELL}px" style:height="{ROWS * CELL}px">
    <img class="apple" src={img('1F34E')} alt="" style:left="{snake.apple.x * CELL}px" style:top="{snake.apple.y * CELL}px" />
    {#each snake.body as c, i (i)}
      {#if i === 0}
        <div class="head" class:bump class:crashed data-testid="vehicle" style:left="{c.x * CELL}px" style:top="{c.y * CELL}px" style:transform="rotate({face}deg)">
          <span class="eye top"></span><span class="eye bottom"></span><span class="tongue"></span>
        </div>
      {:else}
        {@const isTail = i === snake.body.length - 1}
        <span class="seg" class:alt={i % 2 === 0} class:tail={isTail} style:left="{c.x * CELL}px" style:top="{c.y * CELL}px" style:--tail="{isTail ? tailAngle(snake) : 0}deg" data-testid={isTail ? 'tail' : undefined}></span>
      {/if}
    {/each}
  </div>
  <div class="count" data-testid="count">{snake.eaten} <img src={img('1F34E')} alt="" /></div>
  {#if crashed}<div class="over" data-testid="snake-over">{snake.eaten} <img src={img('1F34E')} alt="" /></div>{/if}

  <div class="pad">
    {#each ARROWS as a (a.dir)}
      <button class="arrow {a.dir}" data-testid="pad-{a.dir}" aria-label={a.dir} onclick={() => press(a.dir)}>
        <img src={img(a.icon)} alt="" />
      </button>
    {/each}
  </div>

</main>

<style>
  main { position: absolute; inset: 0; }
  .field { position: absolute; background: #eaf7e4; border-radius: 20px; box-shadow: 0 0 0 8px var(--brand), 0 12px 0 8px var(--brand-soft); overflow: hidden; }
  .apple { position: absolute; width: 90px; height: 90px; padding: 4px; box-sizing: border-box; }
  .seg { position: absolute; width: 90px; height: 90px; border-radius: 28%; background: #43b852; border: 5px solid #eaf7e4; box-sizing: border-box; transition: left 0.15s, top 0.15s; }
  .seg.alt { background: #2f9e44; }
  /* rounded and narrowing towards its tip, turned to point away from the body */
  .seg.tail { border-radius: 28% 60% 60% 28%; transform: rotate(var(--tail)) scale(0.85); }
  .head { position: absolute; width: 90px; height: 90px; border-radius: 30% 48% 48% 30%; background: #1f8a3a; border: 4px solid #eaf7e4; box-sizing: border-box; z-index: 2; transition: left 0.15s, top 0.15s, transform 0.15s; }
  .head.bump { animation: bump 0.35s; }
  .head.crashed { background: #c9503c; }
  .eye { position: absolute; right: 16px; width: 20px; height: 20px; border-radius: 50%; background: var(--card); color: var(--ink); box-shadow: inset -4px 0 0 #222; }
  .eye.top { top: 14px; }
  .eye.bottom { bottom: 14px; }
  /* A forked tongue that flicks out twice now and then, like a real snake's. */
  .tongue { position: absolute; right: -28px; top: 50%; width: 30px; height: 6px; margin-top: -3px; background: #e0457b; border-radius: 3px; transform-origin: left center; animation: flick 2.4s ease-in-out infinite; }
  .tongue::before, .tongue::after { content: ''; position: absolute; right: -8px; width: 12px; height: 5px; background: #e0457b; border-radius: 3px; }
  .tongue::before { top: -3px; transform: rotate(-32deg); }
  .tongue::after { bottom: -3px; transform: rotate(32deg); }
  @keyframes flick { 0%, 58%, 100% { transform: scaleX(0.12); } 64% { transform: scaleX(1); } 70% { transform: scaleX(0.5); } 76% { transform: scaleX(1); } 84% { transform: scaleX(0.12); } }
  .over img { width: 160px; height: 160px; margin-left: 20px; }
  .over { position: absolute; left: 80px; top: 200px; width: 1080px; height: 720px; display: flex; align-items: center; justify-content: center; font-size: 200px; font-weight: 600; color: var(--brand); background: rgba(255, 255, 255, 0.55); border-radius: 20px; }
  .count { position: absolute; left: 1240px; top: 230px; width: 330px; display: flex; align-items: center; justify-content: center; gap: 14px; font-size: 90px; font-weight: 600; color: var(--brand); }
  .count img { width: 80px; height: 80px; }
  .pad { position: absolute; left: 1240px; top: 380px; width: 330px; height: 300px; }
  .arrow { position: absolute; width: 120px; height: 120px; border-radius: 30px; background: var(--card); color: var(--ink); box-shadow: 0 8px 0 var(--brand-soft); display: grid; place-items: center; }
  .arrow img { width: 70px; height: 70px; }
  .up { left: 105px; top: 0; }
  .left { left: 0; top: 135px; }
  .down { left: 105px; top: 135px; }
  .right { left: 210px; top: 135px; }
  @keyframes bump { 25% { transform: translateX(-8px); } 60% { transform: translateX(8px); } }
</style>
