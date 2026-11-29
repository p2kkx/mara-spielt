<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { speakOn } from '../../app/speakOn'
  import { icon } from '../../core/img'
  import Celebration from '../shared/Celebration.svelte'
  import { INSTRUMENTS, NOTE_COLORS, noteName, playNote, scaleMidi, textOn, type Instrument } from '../shared/music'
  import type { GameApi } from '../types'
  import { CELL, COLS, GRID, ROWS, askSpeech, blockAt, cellAt, dragLen, placeBlock, removeBlock, shouldReward, signature, type Block } from './logic'

  let { level, api }: { level: number; api: GameApi } = $props()

  interface Saved { blocks: Block[]; instrument: Instrument; speed: number }
  const saved = untrack(() => api.loadState<Saved>())
  const baseMs = untrack(() => Number(api.param('stepMs') ?? 320))
  const starGap = untrack(() => Number(api.param('starMs') ?? 60000))

  let blocks = $state<Block[]>(saved?.blocks ?? [])
  let instrument = $state<Instrument>(saved?.instrument ?? 'flute')
  let speed = $state<number>(saved?.speed ?? 1)
  let playing = $state(false)
  let playhead = $state<number | null>(null)
  let draft = $state<Block | null>(null) // the note being drawn right now
  let celebrations = $state(0)
  let holding = $state(false)
  let alive = true
  let lastSig: string | null = null
  let lastStarAt = -Infinity
  let timer: ReturnType<typeof setTimeout> | undefined
  let holdTimer: ReturnType<typeof setTimeout> | undefined
  let runId = 0

  onMount(() => { void api.speak(askSpeech()).then(() => { if (alive && !playing) startLoop() }) })
  onDestroy(() => { alive = false; clearTimeout(timer); clearTimeout(holdTimer) })

  const stepMs = () => baseMs * speed
  const persist = () => api.saveState<Saved>({ blocks: [...blocks], instrument, speed })
  const play = (b: Block) => playNote(scaleMidi(b.row), { instrument, dur: (b.len * stepMs()) / 1000, hold: true })

  function startLoop() {
    if (playing) return stopLoop()
    playing = true
    const my = ++runId
    let step = 0
    const tick = () => {
      if (!alive || my !== runId) return
      playhead = step
      for (const b of blocks) if (b.col === step) play(b)
      step++
      if (step === COLS) {
        step = 0
        if (shouldReward(blocks, lastSig, lastStarAt, Date.now(), starGap)) {
          lastSig = signature(blocks)
          lastStarAt = Date.now()
          celebrations++
          api.success()
        }
      }
      timer = setTimeout(tick, stepMs())
    }
    tick()
  }
  function stopLoop() {
    playing = false
    playhead = null
    runId++
    clearTimeout(timer)
  }

  // ---- drawing: press on a cell and drag to the right to make the note longer; a tap on a note removes it
  let pointer: number | null = null
  let startCell: { col: number; row: number } | null = null
  let tapped: Block | undefined
  let dragged = false

  const pointFor = (e: PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).closest('.stage')!.getBoundingClientRect()
    const k = r.width / 1600
    return cellAt({ x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k })
  }
  function down(e: PointerEvent) {
    if (pointer !== null || e.button > 0) return
    const c = pointFor(e)
    if (!c) return
    pointer = e.pointerId
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    startCell = c
    tapped = blockAt(blocks, c.col, c.row)
    dragged = false
    draft = tapped ? null : { col: c.col, row: c.row, len: 1 }
    if (draft) play(draft)
  }
  function move(e: PointerEvent) {
    if (e.pointerId !== pointer || !startCell) return
    const c = pointFor(e)
    if (!c) return
    if (c.col !== startCell.col || c.row !== startCell.row) dragged = true
    if (!draft) return
    const len = dragLen(startCell.col, c.col)
    if (len !== draft.len) draft = { ...draft, len }
  }
  function up(e: PointerEvent) {
    if (e.pointerId !== pointer) return
    pointer = null
    if (tapped) { if (!dragged) blocks = removeBlock(blocks, tapped) } // a tap removes a note; a drag that starts on one does nothing
    else if (draft) {
      blocks = placeBlock(blocks, draft)
      if (draft.len > 1) play(draft) // heard once more with its real length
    }
    draft = null
    startCell = null
    tapped = undefined
    persist()
  }

  // ---- controls
  function pickInstrument(i: Instrument) { instrument = i; playNote(scaleMidi(4), { instrument: i, dur: 0.6, hold: true }); persist() }
  function pickSpeed(s: number) { speed = speed === s ? 1 : s; persist() }
  function holdStart() { holding = true; holdTimer = setTimeout(() => { blocks = []; holding = false; persist() }, 1000) }
  function holdEnd() { holding = false; clearTimeout(holdTimer) }

  const ICON: Record<Instrument, string> = { bell: '1F514', flute: '1FA88', xylophone: 'XYLOPHONE' }
  const rows = Array.from({ length: ROWS }, (_, i) => ROWS - 1 - i)
  const shown = $derived(draft ? [...blocks, draft] : blocks)
</script>

<main data-testid="lengths" data-level={level} data-playing={playing} data-blocks={blocks.length}>
  {#each rows as r (r)}
    <div class="rowlabel" style:left="{GRID.x - 86}px" style:top="{GRID.y + (ROWS - 1 - r) * CELL.h + 4}px" style:height="{CELL.h - 8}px" style:background={NOTE_COLORS[noteName(r)]} style:color={textOn(NOTE_COLORS[noteName(r)])}>{noteName(r)}</div>
  {/each}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="grid" style:left="{GRID.x}px" style:top="{GRID.y}px" style:width="{GRID.w}px" style:height="{GRID.h}px" data-testid="grid" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
    {#each rows as r (r)}
      {#each Array.from({ length: COLS }, (_, c) => c) as c (c)}
        <div class="cell" class:beat={c % 4 === 0} style:left="{c * CELL.w}px" style:top="{(ROWS - 1 - r) * CELL.h}px" style:width="{CELL.w}px" style:height="{CELL.h}px"></div>
      {/each}
    {/each}
    {#each shown as b, i (i)}
      <div
        class="block"
        class:draft={b === draft}
        style:left="{b.col * CELL.w + 3}px"
        style:top="{(ROWS - 1 - b.row) * CELL.h + 4}px"
        style:width="{b.len * CELL.w - 6}px"
        style:height="{CELL.h - 8}px"
        style:--col={NOTE_COLORS[noteName(b.row)]}
        data-testid="block-{b.col}-{b.row}"
        data-len={b.len}
      ></div>
    {/each}
    {#if playhead !== null}
      <div class="head" style:left="{playhead * CELL.w}px" style:width="{CELL.w}px" data-testid="playhead"></div>
    {/if}
  </div>

  <div class="bar">
    <div class="group">
      <button class="play" class:on={playing} data-testid="play" aria-label="Abspielen" use:speakOn={[playing ? 'melody.stop' : 'melody.play']} onclick={startLoop}>
        <img src={icon(playing ? '23F9' : '25B6')} alt="" />
      </button>
    </div>
    <div class="group">
      {#each INSTRUMENTS as i (i)}
        <button class="tool" class:on={instrument === i} data-testid="instrument-{i}" aria-label={i} use:speakOn={[`melody.${i}`]} onclick={() => pickInstrument(i)}><img src={icon(ICON[i])} alt="" /></button>
      {/each}
    </div>
    <div class="group">
      <button class="tool" class:on={speed > 1} data-testid="speed-slow" aria-label="langsam" use:speakOn={['melody.slow']} onclick={() => pickSpeed(1.7)}><img src={icon('1F40C')} alt="" /></button>
      <button class="tool" class:on={speed < 1} data-testid="speed-fast" aria-label="schnell" use:speakOn={['melody.fast']} onclick={() => pickSpeed(0.6)}><img src={icon('1F407')} alt="" /></button>
    </div>
    <div class="group trash">
      <button class="tool clear" class:holding data-testid="clear" aria-label="löschen" use:speakOn={['melody.clear']} onpointerdown={holdStart} onpointerup={holdEnd} onpointerleave={holdEnd} onpointercancel={holdEnd}><img src={icon('1F5D1')} alt="" /><i></i></button>
    </div>
  </div>

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; touch-action: none; }
  .grid { position: absolute; background: var(--card); color: var(--ink); border-radius: 20px; box-shadow: 0 8px 0 var(--brand-soft); touch-action: none; overflow: hidden; }
  .cell { position: absolute; box-sizing: border-box; border: 2px solid #f0e6f2; pointer-events: none; }
  .cell.beat { border-left-color: #d9c6de; }
  .block { position: absolute; box-sizing: border-box; background: var(--col); border-radius: 18px; border: 3px solid #fff; box-shadow: inset 0 -6px 0 rgba(0, 0, 0, 0.15); pointer-events: none; }
  .block.draft { opacity: 0.75; }
  .head { position: absolute; top: 0; bottom: 0; background: rgba(255, 216, 74, 0.35); border-left: 4px solid #f5a000; pointer-events: none; }
  .rowlabel { position: absolute; width: 74px; border-radius: 16px; display: grid; place-items: center; font-size: 40px; font-weight: 700;  pointer-events: none; }
  .bar { position: absolute; left: 130px; top: 850px; width: 1340px; display: flex; gap: 60px; align-items: center; }
  .group { display: flex; gap: 20px; }
  .trash { margin-left: auto; }
  .bar button { height: 120px; border-radius: 30px; background: var(--card); color: var(--ink); box-shadow: 0 7px 0 var(--brand-soft); display: grid; place-items: center; position: relative; overflow: hidden; }
  .play { width: 180px; }
  .tool { width: 120px; }
  .bar button.on { background: #ffe38a; box-shadow: 0 7px 0 #f5a000; }
  .bar img { width: 76px; height: 76px; pointer-events: none; }
  .clear i { position: absolute; left: 0; bottom: 0; height: 100%; width: 0; background: rgba(229, 57, 53, 0.35); transition: none; }
  .clear.holding i { width: 100%; transition: width 1s linear; }
</style>
