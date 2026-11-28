<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { speakOn } from '../../app/speakOn'
  import { icon } from '../../core/img'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import { INSTRUMENTS, NOTE_COLORS, noteName, playNote, scaleMidi, textOn, type Instrument } from '../shared/music'
  import type { GameApi } from '../types'
  import { CELL, COLS, GRID, ROWS, askSpeech, cellAt, countNotes, drawLine, emptyMelody, hintSpeech, nextNoteCol, nextTune, shouldReward, signature, toggleNote, tuneGhost, winSpeech, type Melody, type Tune } from './logic'
  import { sleep } from '../../core/sleep'

  let { level, api }: { level: number; api: GameApi } = $props()

  interface Saved { notes: Melody; instrument: Instrument; speed: number }
  const saved = untrack(() => (level < 3 ? api.loadState<Saved>() : undefined))
  const baseMs = untrack(() => Number(api.param('stepMs') ?? 320))
  const starGap = untrack(() => Number(api.param('starMs') ?? 60000))

  let notes = $state<Melody>(saved?.notes?.length === COLS ? saved.notes : emptyMelody())
  let instrument = $state<Instrument>(saved?.instrument ?? 'bell')
  let speed = $state<number>(saved?.speed ?? 1) // 1 normal, 1.7 snail, 0.6 rabbit
  let playing = $state(false)
  let playhead = $state<number | null>(null)
  let tune = $state<Tune | null>(untrack(() => (level === 3 ? nextTune(api.rng) : null)))
  let ghost = $derived(tune ? tuneGhost(tune) : null)
  let glowCol = $state<number | null>(null)
  let holding = $state(false)
  let celebrations = $state(0)
  let offer = $state(false)
  let busy = false
  let alive = true
  let lastSig: string | null = null
  let lastStarAt = -Infinity
  let timer: ReturnType<typeof setTimeout> | undefined
  let holdTimer: ReturnType<typeof setTimeout> | undefined
  let runId = 0
  let stepCol = $state(-1) // the column of the note played last by the step button

  // Levels 1 and 2 play from the start (after the task is said): every tap is heard in the running loop.
  onMount(() => { void api.speak(askSpeech(level)).then(() => { if (alive && level < 3 && !playing && stepCol < 0) startLoop() }) })
  onDestroy(() => { alive = false; clearTimeout(timer); clearTimeout(holdTimer) })

  const stepMs = () => baseMs * speed
  function persist() { if (level < 3) api.saveState({ ...(api.loadState<object>() ?? {}), notes: [...notes], instrument, speed }) }

  // ---- playing
  function startLoop() {
    if (playing) return stopLoop()
    stepCol = -1
    playing = true
    const my = ++runId
    let step = 0
    const tick = () => {
      if (!alive || my !== runId) return
      playhead = step
      const n = notes[step]
      if (n !== null) playNote(scaleMidi(n), { instrument, dur: Math.min(0.9, stepMs() / 1000) })
      step++
      if (step === COLS) {
        step = 0
        // Checked after every loop, as the loop may run from the start with an empty grid; shouldReward never pays twice for one melody.
        if (level < 3 && shouldReward(notes, lastSig, lastStarAt, Date.now(), starGap)) {
          lastSig = signature(notes)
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

  /** One note at a time: plays the next note to the right (empty columns are skipped) and starts again at the left after the last one. */
  function stepOnce() {
    if (playing) stopLoop()
    const next = nextNoteCol(notes, stepCol)
    if (next === null) return void api.jingle('gentle')
    stepCol = next
    playhead = next
    playNote(scaleMidi(notes[next]!), { instrument, dur: 0.6 })
  }

  /** Level 3: plays the finished tune once, from the first step to the last note. */
  async function playOnce(): Promise<void> {
    const t = tune!
    for (let i = 0; i < t.notes.length; i++) {
      if (!alive) return
      playhead = i
      playNote(scaleMidi(t.notes[i]), { instrument, dur: 0.35 })
      await sleep(Math.min(stepMs(), 450))
    }
    playhead = null
  }

  // ---- editing
  function set(col: number, row: number) {
    notes = toggleNote(notes, col, row)
    if (notes[col] !== null) playNote(scaleMidi(row), { instrument, dur: 0.4 })
    persist()
  }

  let pointer: number | null = null
  let last: { col: number; row: number } | null = null
  let wasSet = false
  let moved = false

  function down(e: PointerEvent) {
    if (pointer !== null || busy || offer || e.button > 0) return
    const c = pointFor(e)
    if (!c) return
    pointer = e.pointerId
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    last = c
    moved = false
    if (level === 3) return void tap3(c)
    wasSet = notes[c.col] === c.row
    if (level === 1) return void set(c.col, c.row)
    if (!wasSet) set(c.col, c.row)
  }
  function move(e: PointerEvent) {
    if (e.pointerId !== pointer || level !== 2 || !last) return
    const c = pointFor(e)
    if (!c || (c.col === last.col && c.row === last.row)) return
    moved = true
    notes = drawLine(notes, last, c)
    playNote(scaleMidi(c.row), { instrument, dur: 0.3 })
    last = c
    persist()
  }
  function up(e: PointerEvent) {
    if (e.pointerId !== pointer) return
    pointer = null
    if (level === 2 && !moved && wasSet && last) set(last.col, last.row) // a tap on a set note clears it
    last = null
  }
  function pointFor(e: PointerEvent) {
    const r = (e.currentTarget as HTMLElement).closest('.stage')!.getBoundingClientRect()
    const k = r.width / 1600
    return cellAt({ x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k })
  }

  async function tap3(c: { col: number; row: number }) {
    if (!ghost) return
    if (ghost[c.col] === c.row && notes[c.col] !== c.row) {
      notes = toggleNote(notes, c.col, c.row)
      glowCol = null
      playNote(scaleMidi(c.row), { instrument, dur: 0.4 })
      api.jingle('pop')
      if (ghost.every((g, i) => g === null || notes[i] === g)) await finish3()
    } else if (ghost[c.col] !== c.row) {
      api.jingle('gentle')
      api.speak(hintSpeech())
      glowCol = ghost.findIndex((g, i) => g !== null && notes[i] !== g)
    }
  }
  async function finish3() {
    busy = true
    await sleep(300)
    await playOnce()
    if (!alive) return
    celebrations++
    const { offerNextLevel } = api.success()
    await Promise.all([api.speak(winSpeech(tune!.id, api.rng)), sleep(2600)])
    if (!alive) return
    busy = false
    if (offerNextLevel) offer = true
    else next3()
  }
  function next3() {
    tune = nextTune(api.rng, tune?.id)
    notes = emptyMelody()
    glowCol = null
    api.speak(askSpeech(3))
  }

  // ---- controls
  function pickInstrument(i: Instrument) { instrument = i; playNote(scaleMidi(4), { instrument: i, dur: 0.4 }); persist() }
  function pickSpeed(s: number) { speed = speed === s ? 1 : s; persist() }
  function holdStart() {
    holding = true
    holdTimer = setTimeout(() => { notes = emptyMelody(); holding = false; persist() }, 1000)
  }
  function holdEnd() { holding = false; clearTimeout(holdTimer) }

  const ICON: Record<Instrument, string> = { bell: '1F514', flute: '1FA88', xylophone: '1F3B9' }
  const rows = Array.from({ length: ROWS }, (_, i) => ROWS - 1 - i)
</script>

<main data-testid="melody" data-level={level} data-playing={playing} data-notes={countNotes(notes)} data-tune={tune?.id ?? ''} data-step={stepCol}>
  {#each rows as r (r)}
    <div class="rowlabel" style:left="{GRID.x - 86}px" style:top="{GRID.y + (ROWS - 1 - r) * CELL.h + 4}px" style:height="{CELL.h - 8}px" style:background={NOTE_COLORS[noteName(r)]} style:color={textOn(NOTE_COLORS[noteName(r)])}>{noteName(r)}</div>
  {/each}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="grid" style:left="{GRID.x}px" style:top="{GRID.y}px" style:width="{GRID.w}px" style:height="{GRID.h}px" data-testid="grid" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
    {#each rows as r (r)}
      {#each Array.from({ length: COLS }, (_, c) => c) as c (c)}
        {@const on = notes[c] === r}
        {@const faint = ghost !== null && ghost[c] === r && !on}
        <div
          class="cell"
          class:on
          class:faint
          class:glow={faint && glowCol === c}
          class:beat={c % 4 === 0}
          style:left="{c * CELL.w}px"
          style:top="{(ROWS - 1 - r) * CELL.h}px"
          style:width="{CELL.w}px"
          style:height="{CELL.h}px"
          style:--col={NOTE_COLORS[noteName(r)]}
          data-testid="cell-{c}-{r}"
        ></div>
      {/each}
    {/each}
    {#if playhead !== null}
      <div class="head" style:left="{playhead * CELL.w}px" style:width="{CELL.w}px" data-testid="playhead"></div>
    {/if}
  </div>

  <div class="bar">
    {#if level < 3}
      <div class="group">
        <button class="play" class:on={playing} data-testid="play" aria-label="Abspielen" use:speakOn={[playing ? 'melody.stop' : 'melody.play']} onclick={startLoop}>
          <img src={icon(playing ? '23F9' : '25B6')} alt="" />
        </button>
        <button class="tool" data-testid="step" aria-label="Eine Note weiter" use:speakOn={['melody.step']} onclick={stepOnce}><img src={icon('23ED')} alt="" /></button>
      </div>
    {/if}
    <div class="group">
      {#each INSTRUMENTS as i (i)}
        <button class="tool" class:on={instrument === i} data-testid="instrument-{i}" aria-label={i} use:speakOn={[`melody.${i}`]} onclick={() => pickInstrument(i)}><img src={icon(ICON[i])} alt="" /></button>
      {/each}
    </div>
    {#if level < 3}
      <div class="group">
        <button class="tool" class:on={speed > 1} data-testid="speed-slow" aria-label="langsam" use:speakOn={['melody.slow']} onclick={() => pickSpeed(1.7)}><img src={icon('1F40C')} alt="" /></button>
        <button class="tool" class:on={speed < 1} data-testid="speed-fast" aria-label="schnell" use:speakOn={['melody.fast']} onclick={() => pickSpeed(0.6)}><img src={icon('1F407')} alt="" /></button>
      </div>
      <div class="group trash">
        <button class="tool clear" class:holding data-testid="clear" aria-label="löschen" use:speakOn={['melody.clear']} onpointerdown={holdStart} onpointerup={holdEnd} onpointerleave={holdEnd} onpointercancel={holdEnd}><img src={icon('1F5D1')} alt="" /><i></i></button>
      </div>
    {/if}
  </div>

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
  {#if offer}
    <NextLevelOffer onstay={() => { offer = false; next3() }} onharder={() => api.goLevel(level + 1)} />
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; touch-action: none; }
  .grid { position: absolute; background: var(--card); color: var(--ink); border-radius: 20px; box-shadow: 0 8px 0 var(--brand-soft); touch-action: none; overflow: hidden; }
  .cell { position: absolute; box-sizing: border-box; border: 2px solid #f0e6f2; pointer-events: none; }
  .cell.beat { border-left-color: #d9c6de; }
  .cell.on { background: var(--col); border-radius: 18px; border-color: #fff; transform: scale(0.92); box-shadow: inset 0 -6px 0 rgba(0, 0, 0, 0.15); }
  .cell.faint { background: var(--col); opacity: 0.3; border-radius: 18px; border-color: #fff; }
  .cell.glow { opacity: 0.95; animation: pulse 0.8s ease-in-out infinite; }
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
  @keyframes pulse { 50% { transform: scale(1.12); } }
</style>
