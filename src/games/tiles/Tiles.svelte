<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { speakOn } from '../../app/speakOn'
  import { icon } from '../../core/img'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import { praiseKey } from '../shared/praise'
  import type { GameApi } from '../types'
  import { LAYOUTS, askSpeech, freePairs, freeTiles, hintPair, hintSpeech, makeBoard, pairPraise, pairsUntilPraise, remove, shuffleRest, type Board } from './logic'
  import { sleep } from '../../core/sleep'

  let { level, api }: { level: number; api: GameApi } = $props()
  const L = untrack(() => LAYOUTS[level - 1])

  let board = $state<Board>(untrack(() => makeBoard(level - 1, api.rng)))
  let selected = $state<number | null>(null) // tile id
  let leaving = $state<number[]>([])
  let hinted = $state<number[]>([])
  let shaking = $state<number | null>(null)
  let wiggle = $state(false)
  let busy = false
  let celebrations = $state(0)
  let offer = $state(false)
  let alive = true
  let pairs = 0 // right pairs since the last spoken praise
  let praiseAt = untrack(() => pairsUntilPraise(api.rng))
  let hintTimer: ReturnType<typeof setTimeout> | undefined

  const free = $derived(new Set(freeTiles(board).map((i) => board.tiles[i].id)))
  const idx = (id: number) => board.tiles.findIndex((t) => t.id === id)

  onMount(() => api.speak(askSpeech(level)))
  onDestroy(() => { alive = false; clearTimeout(hintTimer) })

  async function tap(id: number) {
    if (busy || offer || leaving.length) return
    hinted = []
    if (!free.has(id)) {
      api.jingle('gentle')
      api.speak(hintSpeech('blocked'))
      shaking = id
      setTimeout(() => { if (shaking === id) shaking = null }, 500)
      return
    }
    if (selected === null) { selected = id; api.jingle('pop'); return }
    if (selected === id) { selected = null; return }
    const first = selected
    selected = null
    if (board.tiles[idx(first)].pic !== board.tiles[idx(id)].pic) {
      api.jingle('gentle')
      api.speak(hintSpeech('different'))
      return
    }
    busy = true
    leaving = [first, id]
    api.jingle('match') // usually only a sparkle; every 5th to 12th pair a spoken praise as well
    if (++pairs >= praiseAt) { pairs = 0; praiseAt = pairsUntilPraise(api.rng); api.speak(pairPraise(api.rng)) }
    await sleep(320)
    if (!alive) return
    board = remove(board, idx(first), idx(id))
    leaving = []
    if (board.tiles.length === 0) return void (await solved())
    if (freePairs(board).length === 0) {
      const said = api.speak(['tiles.shuffle'])
      wiggle = true
      await Promise.all([said, sleep(500)]) // the stones are mixed after the voice has said so
      if (!alive) return
      board = shuffleRest(board, api.rng)
      wiggle = false
    }
    busy = false
  }

  async function solved() {
    celebrations++
    const { offerNextLevel } = api.success()
    api.speak([praiseKey(api.rng)])
    await sleep(2400)
    if (!alive) return
    if (offerNextLevel) offer = true
    else again()
  }
  function again() {
    board = makeBoard(level - 1, api.rng)
    selected = null
    busy = false
    api.speak(askSpeech(level))
  }

  function hint() {
    if (busy || offer) return
    const p = hintPair(board)
    if (!p) return
    hinted = [board.tiles[p[0]].id, board.tiles[p[1]].id]
    api.speak(['tiles.hint.show'])
    clearTimeout(hintTimer)
    hintTimer = setTimeout(() => { hinted = [] }, 3500)
  }
</script>

<main data-testid="tiles" data-level={level} data-remaining={board.tiles.length}>
  {#each board.tiles as t (t.id)}
    {@const isFree = free.has(t.id)}
    <button
      class="tile"
      class:free={isFree}
      class:sel={selected === t.id}
      class:leaving={leaving.includes(t.id)}
      class:hint={hinted.includes(t.id)}
      class:shake={shaking === t.id}
      class:wiggle
      class:l1={t.z === 1}
      class:l2={t.z === 2}
      style:left="{L.ox + t.x * L.ux - t.z * L.shift}px"
      style:top="{L.oy + t.y * L.uy - t.z * L.lift}px"
      style:width="{2 * L.ux - 4}px"
      style:height="{2 * L.uy - 4}px"
      style:z-index={t.z * 100 + t.y}
      data-testid="tile-{t.id}"
      data-free={isFree}
      data-pic={t.pic}
      aria-label="Stein"
      onclick={() => tap(t.id)}
    >
      <img src={icon(t.pic)} alt="" />
    </button>
  {/each}

  <button class="hintbtn" data-testid="hint" aria-label="Tipp" use:speakOn={['tiles.hint']} onclick={hint}>
    <img src={icon('1F4A1')} alt="" />
  </button>

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
  {#if offer}
    <NextLevelOffer onstay={() => { offer = false; again() }} onharder={() => api.goLevel(level + 1)} />
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; }
  /* A tile is a block with a visible thickness; every layer up has a lighter face, a thicker side and a longer shadow on what lies below. */
  /* A Mahjong stone: ivory face, a green back that shows as the thickness, the picture on a framed plate. Every layer up is lighter, thicker and casts a longer shadow. */
  .tile { --face: #f3ead0; --face2: #e2d6b0; --side: #2f7d4f; --lift: 14px; position: absolute; padding: 0; border-radius: 16px; border: 3px solid #fffdf2; background: linear-gradient(160deg, var(--face), var(--face2)); box-shadow: 0 var(--lift) 0 var(--side), 0 calc(var(--lift) + 6px) 14px rgba(0, 0, 0, 0.35), inset 0 0 0 5px rgba(120, 90, 40, 0.18); display: grid; place-items: center; filter: brightness(0.82); transition: transform 0.2s, opacity 0.3s; }
  .tile.l1 { --face: #f9f2dc; --face2: #eadfbc; --side: #3a9462; --lift: 18px; }
  .tile.l2 { --face: #fffdf0; --face2: #f4e9c8; --side: #47a874; --lift: 22px; }
  .tile.free { filter: none; transform: translateY(-5px); box-shadow: 0 calc(var(--lift) + 5px) 0 var(--side), 0 calc(var(--lift) + 14px) 16px rgba(0, 0, 0, 0.3); }
  .tile img { width: 76%; height: 76%; padding: 4%; border-radius: 12px; background: #fff; box-shadow: inset 0 0 0 3px #c8b88e; pointer-events: none; }
  .tile.sel { background: linear-gradient(160deg, #fff3b0, #ffe070); animation: pulse 0.8s ease-in-out infinite; }
  .tile.hint { animation: pulse 0.7s ease-in-out infinite; outline: 8px solid #ffe38a; }
  .tile.leaving { transform: scale(0.2) rotate(18deg); opacity: 0; }
  .tile.shake { animation: shake 0.45s; }
  .tile.wiggle { animation: wiggle 0.5s; }
  .hintbtn { position: absolute; left: 1390px; top: 800px; width: 140px; height: 140px; border-radius: 36px; background: var(--card); color: var(--ink); box-shadow: 0 8px 0 var(--brand-soft); display: grid; place-items: center; }
  .hintbtn img { width: 90px; height: 90px; pointer-events: none; }
  @keyframes pulse { 50% { transform: translateY(-5px) scale(1.06); } }
  @keyframes shake { 20% { transform: translateX(-8px); } 60% { transform: translateX(8px); } }
  @keyframes wiggle { 25% { transform: rotate(-4deg); } 75% { transform: rotate(4deg); } }
</style>
