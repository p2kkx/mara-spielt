<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { speakOn } from '../../app/speakOn'
  import { icon } from '../../core/img'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import { praiseKey } from '../shared/praise'
  import type { GameApi } from '../types'
  import {
    COLS, GOAL, LEVELS, ROWS, clearCells, emptyField, fall, findMatches, lock, move, newPiece, rotate, sinkAway, topReached,
    type Field, type Piece,
  } from './logic'
  import { ASK_SPEECH, HOW_SPEECH, SINK_SPEECH } from './speech'
  import { sleep } from '../../core/sleep'

  let { level, api }: { level: number; api: GameApi } = $props()

  // test parameters: ?fallMs= (row step), ?colors= (number of colours), ?goal= (hexes per star)
  const L = untrack(() => LEVELS[level - 1])
  const fallMs = untrack(() => Number(api.param('fallMs') ?? L.fallMs))
  const nColors = untrack(() => Number(api.param('colors') ?? L.colors))
  const goal = untrack(() => Number(api.param('goal') ?? GOAL))

  // geometry: flat-topped hexes, odd columns half a cell lower
  const H = 92
  const R = H / Math.sqrt(3)
  const FW = R * 2 + (COLS - 1) * 1.5 * R
  const FH = ROWS * H + H / 2
  const FX = 800 - FW / 2
  const FY = 200
  const cx = (c: number) => R + c * 1.5 * R
  const cy = (c: number, r: number) => H / 2 + r * H + (c % 2 ? H / 2 : 0)
  const HEX = [0, 60, 120, 180, 240, 300].map((a) => `${(R - 3) * Math.cos((a * Math.PI) / 180)},${(R - 3) * Math.sin((a * Math.PI) / 180)}`).join(' ')

  // colours plus a white mark each, so the colours can be told apart without seeing colour
  const COLORS = ['#ef476f', '#ffc43d', '#1b8fd6', '#1fc28f', '#9b5de5']
  const DARK = ['#b8264a', '#d99a10', '#106aa3', '#14916a', '#6e36b5']
  const MARKS = [
    'M0,-14 a14,14 0 1,0 0.1,0 Z', // circle
    'M0,-16 L14,11 L-14,11 Z', // triangle
    'M-12,-12 H12 V12 H-12 Z', // square
    'M0,-17 L13,0 L0,17 L-13,0 Z', // diamond
    'M0,-16 L4,-5 L16,-5 L6,2 L10,14 L0,7 L-10,14 L-6,2 L-16,-5 L-4,-5 Z', // star
  ]

  let field = $state<Field>(emptyField())
  let piece = $state<Piece | null>(untrack(() => newPiece(nColors, api.rng)))
  let popping = $state<Set<string>>(new Set())
  let sinking = $state(false)
  let bump = $state(false)
  let cleared = $state(0)
  let celebrations = $state(0)
  let offer = $state(false)
  let busy = false
  let alive = true
  let timer: ReturnType<typeof setTimeout> | undefined
  let svg: SVGSVGElement | undefined

  const progress = $derived(cleared % goal)
  const fieldCode = $derived(Array.from({ length: ROWS }, (_, r) => field.map((col) => (col[r] === null ? '.' : String(col[r]))).join('')).join('/'))

  // The goal first (one short line); how to steer only if the child has not touched anything after a while.
  let touched = false
  let howTimer: ReturnType<typeof setTimeout> | undefined
  onMount(() => {
    api.speak(ASK_SPEECH)
    howTimer = setTimeout(() => { if (alive && !touched) api.speak(HOW_SPEECH) }, 6000)
    schedule()
  })
  onDestroy(() => { alive = false; clearTimeout(timer); clearTimeout(howTimer) })

  function schedule() {
    clearTimeout(timer)
    timer = setTimeout(tick, fallMs)
  }
  function tick() {
    if (!alive) return
    if (!busy && !offer) drop()
    schedule()
  }

  /** One row down; lands the piece when it cannot fall any more. */
  function drop() {
    if (!piece) return
    const p = fall(field, piece)
    if (p) piece = p
    else void land(piece)
  }

  async function land(p: Piece) {
    busy = true
    const locked = lock(field, p)
    field = locked.field
    piece = null
    for (;;) {
      const m = findMatches(field)
      if (m.length === 0) break
      popping = new Set(m.map(([c, r]) => `${c},${r}`))
      api.jingle('pop')
      await sleep(320)
      if (!alive) return
      field = clearCells(field, m)
      popping = new Set()
      const before = cleared
      cleared += m.length
      for (let n = Math.floor(before / goal); n < Math.floor(cleared / goal); n++) star()
      await sleep(120)
      if (!alive) return
    }
    if (locked.overflow || topReached(field)) {
      const said = api.speak(SINK_SPEECH)
      sinking = true
      await Promise.all([said, sleep(700)])
      if (!alive) return
      field = sinkAway(field)
      sinking = false
    }
    piece = newPiece(nColors, api.rng)
    busy = false
  }

  function star() {
    celebrations++
    const { offerNextLevel } = api.success()
    api.speak([praiseKey(api.rng)])
    if (offerNextLevel && level < LEVELS.length) offer = true
  }

  function shift(dx: -1 | 1) {
    touched = true
    if (busy || offer || !piece) return
    const p = move(field, piece, dx)
    if (p === piece) {
      api.jingle('gentle')
      bump = true
      setTimeout(() => { bump = false }, 300)
    } else piece = p
  }
  function turn() {
    touched = true
    if (busy || offer || !piece) return
    piece = rotate(piece)
    api.jingle('pop')
  }
  function down() {
    touched = true
    if (busy || offer || !piece) return
    drop()
    schedule()
  }

  function onKey(e: KeyboardEvent) {
    const actions: Record<string, () => void> = { ArrowLeft: () => shift(-1), ArrowRight: () => shift(1), ArrowDown: down, ArrowUp: turn, ' ': turn }
    const a = actions[e.key]
    if (!a) return
    e.preventDefault()
    if (e.repeat && (e.key === 'ArrowUp' || e.key === ' ')) return
    a()
  }

  /** Mouse: a tap left or right of the piece moves it there by one column, a tap on its column turns the colours. */
  function onFieldClick(e: MouseEvent) {
    if (!svg || !piece) return
    const b = svg.getBoundingClientRect()
    const x = ((e.clientX - b.left) / b.width) * FW
    const col = Math.max(0, Math.min(COLS - 1, Math.round((x - R) / (1.5 * R))))
    if (col < piece.c) shift(-1)
    else if (col > piece.c) shift(1)
    else turn()
  }
</script>

<svelte:window onkeydown={onKey} />

<main
  data-testid="hexfall"
  data-level={level}
  data-field={fieldCode}
  data-piece={piece ? `${piece.c},${piece.r},${piece.colors.join('')}` : ''}
  data-cleared={cleared}
>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <svg
    bind:this={svg}
    class="field"
    class:sinking
    class:bump
    style:left="{FX}px"
    style:top="{FY}px"
    width={FW}
    height={FH}
    viewBox="0 0 {FW} {FH}"
    data-testid="field"
    onclick={onFieldClick}
  >
    {#each field as col, c (c)}
      {#each col as cell, r (r)}
        <g transform="translate({cx(c)},{cy(c, r)})">
          {#if cell === null}
            <polygon class="empty" points={HEX} />
          {:else}
            <g class="hex" class:pop={popping.has(`${c},${r}`)} data-testid="hex-{c}-{r}">
              <polygon points={HEX} fill={COLORS[cell]} stroke={DARK[cell]} />
              <path d={MARKS[cell]} class="mark" />
            </g>
          {/if}
        </g>
      {/each}
    {/each}
    {#if piece}
      {#each piece.colors as color, i (i)}
        {#if piece.r + i >= 0}
          <g class="piece" transform="translate({cx(piece.c)},{cy(piece.c, piece.r + i)})">
            <polygon points={HEX} fill={COLORS[color]} stroke={DARK[color]} />
            <path d={MARKS[color]} class="mark" />
          </g>
        {/if}
      {/each}
    {/if}
  </svg>

  <div class="progress" aria-hidden="true">
    {#each Array(goal) as _, i (i)}
      <span class:on={i < progress}></span>
    {/each}
  </div>

  <div class="pad">
    <button class="turn" data-testid="turn" aria-label="Drehen" use:speakOn={['hexfall.turn']} onclick={turn}><img src={icon('1F504')} alt="" /></button>
    <button class="left" data-testid="left" aria-label="Links" use:speakOn={['hexfall.left']} onclick={() => shift(-1)}><img src={icon('2B05')} alt="" /></button>
    <button class="right" data-testid="right" aria-label="Rechts" use:speakOn={['hexfall.right']} onclick={() => shift(1)}><img src={icon('2B05')} alt="" style="transform: scaleX(-1)" /></button>
    <button class="down" data-testid="down" aria-label="Runter" use:speakOn={['hexfall.down']} onclick={down}><img src={icon('2B05')} alt="" style="transform: rotate(90deg)" /></button>
  </div>

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
  {#if offer}
    <NextLevelOffer onstay={() => { offer = false }} onharder={() => api.goLevel(level + 1)} />
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; }
  .field { position: absolute; overflow: hidden; border-radius: 28px; background: rgba(255, 255, 255, 0.55); box-shadow: inset 0 0 0 6px rgba(255, 255, 255, 0.8); cursor: pointer; transition: transform 0.25s; }
  .field.bump { animation: bump 0.3s; }
  .field.sinking .hex { transform: translateY(500px); opacity: 0; transition: transform 0.7s ease-in, opacity 0.7s ease-in; }
  .empty { fill: rgba(255, 255, 255, 0.5); stroke: rgba(0, 0, 0, 0.06); stroke-width: 2; }
  polygon { stroke-width: 4; }
  .mark { fill: rgba(255, 255, 255, 0.85); }
  .hex { transition: transform 0.3s, opacity 0.3s; transform-box: fill-box; transform-origin: center; }
  .hex.pop { transform: scale(1.35); opacity: 0; }
  .piece polygon { filter: drop-shadow(0 4px 3px rgba(0, 0, 0, 0.25)); }
  .progress { position: absolute; left: 110px; top: 300px; width: 250px; display: flex; flex-wrap: wrap; gap: 14px; }
  .progress span { width: 36px; height: 36px; clip-path: polygon(25% 5%, 75% 5%, 100% 50%, 75% 95%, 25% 95%, 0 50%); background: rgba(255, 255, 255, 0.7); transition: background 0.3s; }
  .progress span.on { background: #ffc43d; }
  .pad { position: absolute; left: 1190px; top: 380px; width: 330px; height: 470px; }
  .pad button { position: absolute; width: 140px; height: 140px; border-radius: 36px; background: var(--card); color: var(--ink); box-shadow: 0 8px 0 var(--brand-soft); display: grid; place-items: center; }
  .pad img { width: 88px; height: 88px; pointer-events: none; }
  .turn { left: 95px; top: 0; }
  .left { left: 0; top: 165px; }
  .right { left: 190px; top: 165px; }
  .down { left: 95px; top: 330px; }
  @keyframes bump { 30% { transform: translateX(-10px); } 70% { transform: translateX(10px); } }
</style>
