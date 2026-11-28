<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { icon } from '../../core/img'
  import type { GameApi } from '../types'
  import { dirFromKey, type Dir } from '../dig/logic'
  import { COLS, GOAL, ROWS, canMove, facing, newSnake, speedMs, steer, step, tailAngle } from './snake'
  import { praiseKey } from '../shared/praise'
  import { sleep } from '../../core/sleep'

  let { level, api, auto }: { level: number; api: GameApi; auto: boolean } = $props()

  const CELL = 90
  const LEFT = 80
  const TOP = 200
  /** A star for every this many apples. The game never ends by itself: the snake keeps growing. */
  const base = untrack(() => Number(api.param('apples') ?? GOAL))
  const baseMs = untrack(() => Number(api.param('snakeMs') ?? 1300))
  const ARROWS: { dir: Dir; rot: number }[] = [
    { dir: 'up', rot: 90 },
    { dir: 'left', rot: 0 },
    { dir: 'down', rot: -90 },
    { dir: 'right', rot: 180 },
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
    // The new snake starts only after the voice has finished ("... gleich startet eine neue Schlange"), and not before a short pause.
    await Promise.all([api.speak(['snake.over']), sleep(2800)])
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
    <img class="apple" src={icon('1F34E')} alt="" style:left="{snake.apple.x * CELL}px" style:top="{snake.apple.y * CELL}px" />
    {#each snake.body as c, i (i)}
      {#if i === 0}
        <div class="head" class:bump class:crashed data-testid="vehicle" style:left="{c.x * CELL}px" style:top="{c.y * CELL}px" style:transform="rotate({face}deg)">
          <span class="eye top"></span><span class="eye bottom"></span><span class="cheek" style="top: 31px"></span><span class="cheek" style="bottom: 31px"></span><span class="tongue"></span>
        </div>
      {:else}
        {@const isTail = i === snake.body.length - 1}
        <span class="seg" class:alt={i % 2 === 0} class:tail={isTail} style:left="{c.x * CELL}px" style:top="{c.y * CELL}px" style:--tail="{isTail ? tailAngle(snake) : 0}deg" data-testid={isTail ? 'tail' : undefined}></span>
      {/if}
    {/each}
  </div>
  <div class="count" data-testid="count">{snake.eaten} <img src={icon('1F34E')} alt="" /></div>
  {#if crashed}<div class="over" data-testid="snake-over">{snake.eaten} <img src={icon('1F34E')} alt="" /></div>{/if}

  <div class="pad">
    {#each ARROWS as a (a.dir)}
      <button class="arrow {a.dir}" data-testid="pad-{a.dir}" aria-label={a.dir} onclick={() => press(a.dir)}>
        <img src={icon('2B05')} alt="" style:transform="rotate({a.rot}deg)" />
      </button>
    {/each}
  </div>

</main>

<style>
  main { position: absolute; inset: 0; }
  .field { position: absolute; background: #eaf7e4; border-radius: 20px; box-shadow: 0 0 0 8px var(--brand), 0 12px 0 8px var(--brand-soft); overflow: hidden; }
  .apple { position: absolute; width: 90px; height: 90px; padding: 4px; box-sizing: border-box; }
  /* A soft green body: round segments with a light top, a darker belly shade and a lighter spot in the middle, in two alternating greens (like a pattern on the skin). */
  .seg { position: absolute; width: 90px; height: 90px; border-radius: 40%; box-sizing: border-box; border: 4px solid #eaf7e4; background: radial-gradient(circle at 36% 28%, #8eea9b 0 14%, transparent 15%), radial-gradient(circle at 50% 56%, rgba(255, 255, 255, 0.28) 0 26%, transparent 28%), linear-gradient(160deg, #55c966, #35a548); box-shadow: inset 0 -7px 0 rgba(0, 70, 20, 0.2); transition: left 0.15s, top 0.15s; }
  .seg.alt { background: radial-gradient(circle at 36% 28%, #a4ee9b 0 14%, transparent 15%), radial-gradient(circle at 50% 56%, rgba(255, 255, 255, 0.28) 0 26%, transparent 28%), linear-gradient(160deg, #6fd35f, #4aae3c); }
  /* rounded and narrowing towards its tip, turned to point away from the body */
  .seg.tail { border-radius: 40% 70% 70% 40%; transform: rotate(var(--tail)) scale(0.85); }
  /* The head: a bigger, friendlier face with big eyes (white with a pupil and a sparkle), rosy cheeks and a smile, turned to face the way it goes. */
  .head { position: absolute; width: 90px; height: 90px; border-radius: 34% 50% 50% 34%; background: radial-gradient(circle at 38% 26%, #7ee08c 0 12%, transparent 13%), linear-gradient(150deg, #3bbd50, #208b3a); border: 4px solid #eaf7e4; box-sizing: border-box; box-shadow: inset 0 -8px 0 rgba(0, 70, 20, 0.22); z-index: 2; transition: left 0.15s, top 0.15s, transform 0.15s; }
  .head::before { content: ''; position: absolute; right: 10px; top: 50%; width: 10px; height: 5px; margin-top: -2px; border-radius: 0 0 10px 10px; border-bottom: 3px solid #14562a; }
  .head.bump { animation: bump 0.35s; }
  .head.crashed { background: linear-gradient(150deg, #e26a55, #b8402e); }
  .eye { position: absolute; right: 14px; width: 24px; height: 26px; border-radius: 50%; background: #fff; box-shadow: inset 0 0 0 2px rgba(0, 0, 0, 0.12); }
  .eye::after { content: ''; position: absolute; right: 3px; top: 6px; width: 13px; height: 14px; border-radius: 50%; background: #1b1b2a; box-shadow: -3px -3px 0 -1px #fff; }
  .eye.top { top: 9px; }
  .eye.bottom { bottom: 9px; }
  .cheek { position: absolute; right: 22px; width: 12px; height: 8px; border-radius: 50%; background: rgba(255, 130, 150, 0.55); }
  /* A forked tongue that flicks out twice now and then, like a real snake's. */
  .tongue { position: absolute; right: -28px; top: 50%; width: 30px; height: 6px; margin-top: -3px; background: #e0457b; border-radius: 3px; transform-origin: left center; animation: flick 2.4s ease-in-out infinite; }
  .tongue::before, .tongue::after { content: ''; position: absolute; right: -8px; width: 12px; height: 5px; background: #e0457b; border-radius: 3px; }
  .tongue::before { top: -3px; transform: rotate(-32deg); }
  .tongue::after { bottom: -3px; transform: rotate(32deg); }
  @keyframes flick { 0%, 58%, 100% { transform: scaleX(0.12); } 64% { transform: scaleX(1); } 70% { transform: scaleX(0.5); } 76% { transform: scaleX(1); } 84% { transform: scaleX(0.12); } }
  .over img { width: 160px; height: 160px; margin-left: 20px; }
  .over { position: absolute; left: 80px; top: 200px; width: 1080px; height: 720px; display: flex; align-items: center; justify-content: center; font-size: 200px; font-weight: 600; color: var(--brand-text); background: rgba(255, 255, 255, 0.55); border-radius: 20px; }
  .count { position: absolute; left: 1240px; top: 230px; width: 330px; display: flex; align-items: center; justify-content: center; gap: 14px; font-size: 90px; font-weight: 600; color: var(--brand-text); }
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
