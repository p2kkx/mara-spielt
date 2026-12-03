<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { icon } from '../../core/img'
  import type { GameApi } from '../types'
  import { dirFromKey, type Dir } from '../dig/logic'
  import { COLS, GOAL, ROWS, canMove, facing, newSnake, speedMs, snakePaths, steer, step } from './snake'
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
  const paths = $derived(snakePaths(snake.body))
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
    <svg class="body" class:crashed viewBox="0 0 {COLS} {ROWS}" aria-hidden="true">
      <path class="line" d={paths.spine} stroke="#1f6e34" stroke-width="0.66" />
      <path d={paths.tail} fill="#4cbf5c" stroke="#1f6e34" stroke-width="0.04" stroke-linejoin="round" data-testid={snake.body.length > 1 ? 'tail' : undefined} />
      <path class="line" d={paths.spine} stroke="#4cbf5c" stroke-width="0.58" />
      <path class="line" d={paths.spine} stroke="#86dc84" stroke-width="0.18" />
      <path class="line" d={paths.spine} stroke="#2e9446" stroke-width="0.14" stroke-dasharray="0 0.5" />
    </svg>
    <div class="head" class:bump class:crashed data-testid="vehicle" style:left="{snake.body[0].x * CELL}px" style:top="{snake.body[0].y * CELL}px" style:transform="rotate({face}deg)">
      <!-- drawn looking right: a round head a little wider than the body, big eyes, rosy cheeks, nostrils and a forked tongue -->
      <svg viewBox="-50 -50 100 100" aria-hidden="true">
        <path class="tongue" d="M36 0 H58 M58 0 l8 -6 M58 0 l8 6" stroke="#e0457b" stroke-width="5" stroke-linecap="round" fill="none" />
        <ellipse cx="2" cy="0" rx="43" ry="38" fill="#1f6e34" />
        <ellipse cx="2" cy="0" rx="39" ry="34" fill="#3fb553" />
        <ellipse cx="-8" cy="-12" rx="14" ry="8" fill="#8fe08a" opacity="0.7" />
        <circle cx="34" cy="-6" r="2.5" fill="#1f6e34" /><circle cx="34" cy="6" r="2.5" fill="#1f6e34" />
        {#each [-1, 1] as side (side)}
          <ellipse cx="22" cy={side * 25} rx="7" ry="4.5" fill="#ff8fa3" opacity="0.75" />
          <g class="eye">
            <circle cx="10" cy={side * 15} r="12" fill="#fff" stroke="#1f6e34" stroke-width="2.5" />
            <circle cx="14" cy={side * 15} r="7" fill="#1b1b2a" />
            <circle cx="11" cy={side * 15 - 3} r="2.6" fill="#fff" />
          </g>
        {/each}
      </svg>
    </div>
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
  .body { position: absolute; inset: 0; width: 100%; height: 100%; }
  .line { fill: none; stroke-linecap: round; stroke-linejoin: round; }
  .head { position: absolute; width: 90px; height: 90px; z-index: 2; transition: transform 0.15s; }
  .head svg { width: 100%; height: 100%; overflow: visible; }
  .head.bump { animation: bump 0.35s; }
  .crashed { filter: hue-rotate(-100deg) saturate(1.3); }
  /* the tongue flicks out twice now and then, like a real snake's */
  .tongue { transform-origin: 36px 0; animation: flick 2.4s ease-in-out infinite; }
  @keyframes flick { 0%, 58%, 100% { transform: scaleX(0); } 64% { transform: scaleX(1); } 70% { transform: scaleX(0.5); } 76% { transform: scaleX(1); } 84% { transform: scaleX(0); } }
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
