<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { speakOn } from '../../app/speakOn'
  import { icon } from '../../core/img'
  import { getContext } from '../../core/audio/context'
  import Celebration from '../shared/Celebration.svelte'
  import { playNote } from '../shared/music'
  import type { GameApi } from '../types'
  import { dragLen } from '../lengths/logic'
  import Knob from './Knob.svelte'
  import { BEATS, CELL, DEFAULT_KNOBS, GRID, KNOB_IDS, ROWS, ROW_COLORS, ROW_MIDI, ROW_NAMES, STEPS, askSpeech, bpmFor, countNotes, emptyPattern, hits, noteAt, normalizePattern, placeNote, removeNote, shouldReward, signature, stepSeconds, type Beat, type Drum, type KnobId, type Knobs, type Step, type Wave } from './logic'
  import { createVoice, type Voice303 } from './synth303'

  let { level, api }: { level: number; api: GameApi } = $props()

  interface Saved { pattern: Step[]; knobs: Knobs; wave: Wave; beat: string | null; speed: number; beatVol?: number }
  const saved = untrack(() => api.loadState<Saved>())
  const starGap = untrack(() => Number(api.param('starMs') ?? 60000))
  const KNOB_COLORS: Record<KnobId, string> = { cutoff: '#e53935', resonance: '#fb8c00', envmod: '#43a047', decay: '#1e88e5' }

  let pattern = $state<Step[]>(saved?.pattern?.length === STEPS ? normalizePattern(saved.pattern) : emptyPattern())
  let beatVol = $state(saved?.beatVol ?? 0.5)
  let beatMenu = $state(false)
  let draft = $state<{ col: number; row: number; len: number } | null>(null) // the note being drawn right now
  let knobs = $state<Knobs>({ ...DEFAULT_KNOBS, ...saved?.knobs })
  let wave = $state<Wave>(saved?.wave ?? 'saw')
  let beat = $state<string | null>(saved?.beat ?? null)
  let speed = $state<number>(saved?.speed ?? 1)
  let playing = $state(false)
  let playhead = $state<number | null>(null)
  let celebrations = $state(0)
  let holding = $state(false)
  let alive = true
  let voice: Voice303 | null = null
  let ticker: ReturnType<typeof setInterval> | undefined
  let holdTimer: ReturnType<typeof setTimeout> | undefined
  const visual = new Set<ReturnType<typeof setTimeout>>()
  let lastSig: string | null = null
  let lastStarAt = -Infinity

  const bpm = $derived(bpmFor(speed))
  const persist = () => api.saveState<Saved>({ pattern: [...pattern], knobs: { ...knobs }, wave, beat, speed, beatVol })

  onMount(() => { void api.speak(askSpeech()) })
  onDestroy(() => { alive = false; halt() })

  const DRUMS: Drum[] = ['kick', 'snare', 'clap', 'hat', 'open']
  const beatOf = (): Beat | undefined => BEATS.find((b) => b.id === beat)

  function startLoop() {
    if (playing) return stopLoop()
    voice = createVoice()
    voice.beatVolume(beatVol)
    const c = getContext()
    playing = true
    let step = 0
    let at = c.currentTime + 0.08
    ticker = setInterval(() => {
      // Look ahead a little: steps are placed on the audio clock, so the tempo never wobbles.
      while (at < c.currentTime + 0.12) {
        const col = step
        const s = pattern[col]
        const b = beatOf()
        if (b) for (const d of DRUMS) if (hits(b, d, col) && !(d === 'hat' && hits(b, 'open', col))) voice!.drum(at, d)
        if (s.row !== null) voice!.note(at, s.row, { accent: s.accent, slide: s.slide, len: s.len, next: pattern[(col + s.len) % STEPS].row !== null, stepSec: stepSeconds(bpm), knobs, wave })
        const delay = Math.max(0, (at - c.currentTime) * 1000)
        const t = setTimeout(() => { visual.delete(t); if (playing) playhead = col }, delay)
        visual.add(t)
        step = (step + 1) % STEPS
        at += stepSeconds(bpm)
        if (step === 0) rewardLoop()
      }
    }, 25)
  }
  function rewardLoop() {
    const sig = signature(pattern, knobs, wave)
    if (shouldReward(pattern, lastSig, sig, lastStarAt, Date.now(), starGap)) {
      lastSig = sig
      lastStarAt = Date.now()
      celebrations++
      api.success()
    }
  }
  function halt() {
    clearInterval(ticker)
    for (const t of visual) clearTimeout(t)
    visual.clear()
    voice?.stop()
    voice = null
    clearTimeout(holdTimer)
  }
  function stopLoop() {
    playing = false
    playhead = null
    halt()
  }

  // ---- the note grid: tap a cell for a note of one step, drag to the right for a longer one; a tap on a note removes it
  const rowMidi = (row: number) => ROW_MIDI[row] + 24
  let pointer: number | null = null
  let startCell: { col: number; row: number } | null = null
  let tappedStart: number | null = null
  let dragged = false

  const cellFor = (e: PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).closest('.stage')!.getBoundingClientRect()
    const k = r.width / 1600
    const x = (e.clientX - r.left) / k - GRID.x
    const y = (e.clientY - r.top) / k - GRID.y
    if (x < 0 || y < 0 || x >= GRID.w || y >= GRID.h) return null
    return { col: Math.floor(x / CELL.w), row: ROWS - 1 - Math.floor(y / CELL.h) }
  }
  function down(e: PointerEvent) {
    if (pointer !== null || e.button > 0) return
    const c = cellFor(e)
    if (!c) return
    pointer = e.pointerId
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    startCell = c
    dragged = false
    tappedStart = noteAt(pattern, c.col, c.row)
    draft = tappedStart === null ? { col: c.col, row: c.row, len: 1 } : null
    if (draft) playNote(rowMidi(c.row), { instrument: 'xylophone', dur: 0.3 })
  }
  function move(e: PointerEvent) {
    if (e.pointerId !== pointer || !startCell) return
    const c = cellFor(e)
    if (!c) return
    if (c.col !== startCell.col || c.row !== startCell.row) dragged = true
    if (draft) { const len = dragLen(startCell.col, c.col); if (len !== draft.len) draft = { ...draft, len } }
  }
  function up(e: PointerEvent) {
    if (e.pointerId !== pointer) return
    pointer = null
    if (tappedStart !== null) { if (!dragged) pattern = removeNote(pattern, tappedStart) } // a drag that starts on a note does nothing
    else if (draft) pattern = placeNote(pattern, draft.col, draft.row, draft.len)
    draft = null
    startCell = null
    tappedStart = null
    persist()
  }
  function toggleFlag(col: number, flag: 'accent' | 'slide') {
    if (pattern[col].row === null) return void api.jingle('gentle')
    pattern = pattern.map((s, i) => (i === col ? { ...s, [flag]: !s[flag] } : s))
    persist()
  }

  // ---- controls
  function setKnob(id: KnobId, v: number) { knobs = { ...knobs, [id]: v }; persist() }
  function pickWave(w: Wave) { wave = w; persist() }
  function pickBeat(id: string | null) {
    beat = id
    beatMenu = false
    if (beat && !playing) startLoop()
    persist()
  }
  function pickSpeed(s: number) { speed = speed === s ? 1 : s; persist() }
  function holdStart() { holding = true; holdTimer = setTimeout(() => { pattern = emptyPattern(); holding = false; persist() }, 1000) }
  function holdEnd() { holding = false; clearTimeout(holdTimer) }

  const BEAT_ICON: Record<string, string> = { techno: 'BEAT-TECHNO', electro: 'BEAT-ELECTRO', break: 'BEAT-BREAK', minimal: 'BEAT-MINIMAL' }
  const rows = Array.from({ length: ROWS }, (_, i) => ROWS - 1 - i)
  const cols = Array.from({ length: STEPS }, (_, i) => i)
</script>

<main data-testid="acid" data-level={level} data-playing={playing} data-notes={countNotes(pattern)} data-beat={beat ?? ''} data-bpm={bpm} data-wave={wave}>
  {#each rows as r (r)}
    <div class="rowlabel" style:left="{GRID.x - 86}px" style:top="{GRID.y + (ROWS - 1 - r) * CELL.h + 3}px" style:height="{CELL.h - 6}px" style:background={ROW_COLORS[r]}>{ROW_NAMES[r]}</div>
  {/each}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="grid" style:left="{GRID.x}px" style:top="{GRID.y}px" style:width="{GRID.w}px" style:height="{GRID.h}px" data-testid="grid" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
    {#each rows as r (r)}
      {#each cols as c (c)}
        <div class="cell" class:beat={c % 4 === 0} style:left="{c * CELL.w}px" style:top="{(ROWS - 1 - r) * CELL.h}px" style:width="{CELL.w}px" style:height="{CELL.h}px" data-testid="cell-{c}-{r}"></div>
      {/each}
    {/each}
    {#each cols as c (c)}
      {#if pattern[c].row !== null}
        <div class="note" style:left="{c * CELL.w + 3}px" style:top="{(ROWS - 1 - pattern[c].row!) * CELL.h + 3}px" style:width="{pattern[c].len * CELL.w - 6}px" style:height="{CELL.h - 6}px" style:--col={ROW_COLORS[pattern[c].row!]} data-testid="note-{c}" data-len={pattern[c].len}></div>
      {/if}
    {/each}
    {#if draft}
      <div class="note draft" style:left="{draft.col * CELL.w + 3}px" style:top="{(ROWS - 1 - draft.row) * CELL.h + 3}px" style:width="{draft.len * CELL.w - 6}px" style:height="{CELL.h - 6}px" style:--col={ROW_COLORS[draft.row]}></div>
    {/if}
    {#if playhead !== null}
      <div class="head" style:left="{playhead * CELL.w}px" style:width="{CELL.w}px" data-testid="playhead"></div>
    {/if}
  </div>

  {#each [{ flag: 'accent', y: 498, key: 'acid.accent', text: '!' }, { flag: 'slide', y: 568, key: 'acid.slide', text: '~' }] as row (row.flag)}
    <button class="flaglabel" style:left="{GRID.x - 86}px" style:top="{row.y}px" use:speakOn={[row.key]} aria-label={row.key} tabindex="-1">{row.text}</button>
    {#each cols as c (c)}
      <button
        class="flag"
        class:on={pattern[c][row.flag as 'accent' | 'slide']}
        class:dim={pattern[c].row === null}
        style:left="{GRID.x + c * CELL.w + 6}px"
        style:top="{row.y}px"
        style:width="{CELL.w - 12}px"
        data-testid="{row.flag}-{c}"
        aria-label="{row.flag} {c + 1}"
        onclick={() => toggleFlag(c, row.flag as 'accent' | 'slide')}
      >{pattern[c][row.flag as 'accent' | 'slide'] ? row.text : ''}</button>
    {/each}
  {/each}

  <div class="knobs">
    {#each KNOB_IDS as id (id)}
      <Knob value={knobs[id]} label={{ cutoff: 'Klang', resonance: 'Quaken', envmod: 'Wabern', decay: 'Lang' }[id]} speech="acid.{id}" testid="knob-{id}" color={KNOB_COLORS[id]} onchange={(v) => setKnob(id, v)} />
    {/each}
    <Knob value={beatVol} label="Beat" speech="acid.beatvol" testid="knob-beat" color="#8e24aa" onchange={(v) => { beatVol = v; voice?.beatVolume(v); persist() }} />
    <div class="waves">
      <button class="wave" class:on={wave === 'saw'} data-testid="wave-saw" use:speakOn={['acid.saw']} onclick={() => pickWave('saw')}><svg viewBox="0 0 60 30"><path d="M4 26 L30 4 V26 L56 4 V26" /></svg></button>
      <button class="wave" class:on={wave === 'square'} data-testid="wave-square" use:speakOn={['acid.square']} onclick={() => pickWave('square')}><svg viewBox="0 0 60 30"><path d="M4 26 V6 H28 V26 H52 V6" /></svg></button>
    </div>
  </div>

  <div class="bar">
    <div class="group">
      <button class="play" class:on={playing} data-testid="play" aria-label="Abspielen" use:speakOn={[playing ? 'melody.stop' : 'melody.play']} onclick={startLoop}>
        <img src={icon(playing ? '23F9' : '25B6')} alt="" />
      </button>
    </div>
    <div class="group">
      <button class="tool" class:on={beat !== null} data-testid="beat-menu" aria-label="Beat" use:speakOn={['acid.beat.menu']} onclick={() => (beatMenu = !beatMenu)}><img src={icon('1F941')} alt="" /></button>
    </div>
    <div class="group">
      <button class="tool" class:on={speed > 1} data-testid="speed-slow" aria-label="langsam" use:speakOn={['melody.slow']} onclick={() => pickSpeed(1.7)}><img src={icon('1F40C')} alt="" /></button>
      <button class="tool" class:on={speed < 1} data-testid="speed-fast" aria-label="schnell" use:speakOn={['melody.fast']} onclick={() => pickSpeed(0.6)}><img src={icon('1F407')} alt="" /></button>
    </div>
    <div class="group trash">
      <button class="tool clear" class:holding data-testid="clear" aria-label="löschen" use:speakOn={['melody.clear']} onpointerdown={holdStart} onpointerup={holdEnd} onpointerleave={holdEnd} onpointercancel={holdEnd}><img src={icon('1F5D1')} alt="" /><i></i></button>
    </div>
  </div>

  {#if beatMenu}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="menu" data-testid="beat-popup" onclick={(e) => { if (e.target === e.currentTarget) beatMenu = false }}>
      <div class="sheet">
        <button class="beatbtn" class:on={beat === null} data-testid="beat-off" use:speakOn={['acid.beat.off']} onclick={() => pickBeat(null)}><img src={icon('1F507')} alt="" /><span>Aus</span></button>
        {#each BEATS as b (b.id)}
          <button class="beatbtn" class:on={beat === b.id} data-testid="beat-{b.id}" use:speakOn={[`acid.beat.${b.id}`]} onclick={() => pickBeat(b.id)}>
            <img src={icon(BEAT_ICON[b.id])} alt="" /><span>{{ techno: 'Techno', electro: 'Elektro', break: 'Break', minimal: 'Minimal' }[b.id]}</span>
          </button>
        {/each}
      </div>
    </div>
  {/if}

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; touch-action: none; }
  .grid { position: absolute; background: #1d1b26; border-radius: 20px; box-shadow: 0 8px 0 var(--brand-soft); overflow: hidden; }
  .cell { position: absolute; box-sizing: border-box; border: 2px solid #34314a; pointer-events: none; }
  .cell.beat { border-left-color: #5b5780; }
  .note { position: absolute; box-sizing: border-box; background: var(--col); border-radius: 14px; border: 3px solid #fff; box-shadow: inset 0 -5px 0 rgba(0, 0, 0, 0.2); pointer-events: none; }
  .note.draft { opacity: 0.75; }
  .head { position: absolute; top: 0; bottom: 0; background: rgba(255, 216, 74, 0.28); border-left: 4px solid #f5a000; pointer-events: none; }
  .rowlabel { position: absolute; width: 74px; border-radius: 14px; display: grid; place-items: center; font-size: 34px; font-weight: 700; color: #fff; text-shadow: 0 2px 0 rgba(0, 0, 0, 0.3); pointer-events: none; }
  .flaglabel { position: absolute; width: 74px; height: 64px; border-radius: 14px; background: var(--brand-soft); color: var(--ink); font-size: 34px; font-weight: 700; padding: 0; }
  .flag { position: absolute; height: 64px; border-radius: 12px; background: var(--card); color: var(--ink); border: 3px solid var(--brand-soft); font-size: 32px; font-weight: 700; padding: 0; }
  .flag.dim { opacity: 0.35; }
  .flag.on { background: #ffe38a; border-color: #f5a000; }
  .knobs { position: absolute; left: 200px; top: 646px; width: 1200px; display: flex; gap: 14px; align-items: flex-start; }
  .waves { margin-left: auto; display: flex; gap: 16px; padding-top: 14px; }
  .wave { width: 140px; height: 96px; border-radius: 26px; background: var(--card); box-shadow: 0 7px 0 var(--brand-soft); display: grid; place-items: center; padding: 0; }
  .wave.on { background: #ffe38a; box-shadow: 0 7px 0 #f5a000; }
  .wave svg { width: 100px; height: 50px; fill: none; stroke: var(--ink); stroke-width: 4; stroke-linejoin: round; stroke-linecap: round; }
  .bar { position: absolute; left: 130px; top: 850px; width: 1340px; display: flex; gap: 40px; align-items: center; }
  .group { display: flex; gap: 18px; }
  .trash { margin-left: auto; }
  .bar button { height: 120px; border-radius: 30px; background: var(--card); color: var(--ink); box-shadow: 0 7px 0 var(--brand-soft); display: grid; place-items: center; position: relative; overflow: hidden; }
  .play { width: 180px; }
  .tool { width: 120px; }
  .menu { position: absolute; inset: 0; z-index: 50; background: rgba(40, 20, 60, 0.45); }
  .sheet { position: absolute; left: 130px; top: 560px; width: 1340px; padding: 26px; box-sizing: border-box; border-radius: 40px; background: var(--card); box-shadow: 0 10px 0 var(--brand-soft); display: flex; gap: 22px; justify-content: center; }
  .sheet .beatbtn { width: 230px; height: 230px; flex-direction: column; display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 34px; font-weight: 600; border-radius: 34px; background: var(--card); color: var(--ink); box-shadow: 0 8px 0 var(--brand-soft); }
  .sheet .beatbtn img { width: 140px; height: 140px; }
  .sheet .beatbtn.on { background: #ffe38a; box-shadow: 0 8px 0 #f5a000; }
  .bar button.on { background: #ffe38a; box-shadow: 0 7px 0 #f5a000; }
  .bar img { width: 76px; height: 76px; pointer-events: none; }
  .clear i { position: absolute; left: 0; bottom: 0; height: 100%; width: 0; background: rgba(229, 57, 53, 0.35); transition: none; }
  .clear.holding i { width: 100%; transition: width 1s linear; }
</style>
