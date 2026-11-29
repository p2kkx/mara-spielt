<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { icon } from '../../core/img'
  import { speakOn } from '../../app/speakOn'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import type { GameApi } from '../types'
  import { LEVELS, TEMPLATES, beadCount, boardSize, fitRows, isValidBoard, cellsToFill, emptyBoard, isComplete, findMistake, nextTemplate, templateByName, paletteFor, place, progress, startSpeech, winSpeech, type Board, type Template } from './logic'
  import { sleep } from '../../core/sleep'

  let { level, api }: { level: number; api: GameApi } = $props()

  const spec = untrack(() => LEVELS[level - 1])

  let templateIndex = $state(untrack(() => (spec.template ? (templateByName(level, api.param('template')) ?? nextTemplate(level, api.rng)) : 0)))
  const raw = $derived(spec.template ? TEMPLATES[level][templateIndex] : null)
  /** An imported pattern may need a bigger board than the level's; the template sits in its middle. */
  const size = $derived(boardSize(level, raw))
  const template = $derived<Template | null>(raw ? { ...raw, rows: fitRows(raw.rows, size) } : null)
  /** Pegs are at least 64 px (a comfortable click target) on an 800 px board (the bigger levels have smaller pegs on purpose). */
  const PEG = $derived(Math.floor(800 / size))
  const COLORS = $derived(paletteFor(raw))
  /** Three columns of swatches; more colours (an imported pattern can bring up to 62) get a fourth column and smaller swatches. */
  const swatchCols = $derived(Object.keys(COLORS).length <= 24 ? 3 : 4)
  const swatch = $derived(Math.min(72, Math.floor((780 - 10 * (Math.ceil(Object.keys(COLORS).length / swatchCols) - 1)) / Math.ceil(Object.keys(COLORS).length / swatchCols)), Math.floor((250 - 10 * (swatchCols - 1)) / swatchCols)))
  const wants = $derived(new Map((template ? cellsToFill(template) : []).map((c) => [`${c.x},${c.y}`, c.color])))
  let board = $state<Board>(untrack(() => emptyBoard(size)))
  let color = $state(untrack(() => Object.keys(COLORS)[0]))
  let ironed = $state(false)
  /** The peg under the mouse, shown in the preview too. */
  let hover = $state<{ x: number; y: number } | null>(null)
  /** The peg the help button points at, for a few seconds. */
  let helpAt = $state<{ x: number; y: number } | null>(null)
  let helpTimer: ReturnType<typeof setTimeout> | undefined
  let celebrations = $state(0)
  let offer = $state(false)
  let busy = false
  /** Free mode: the board last ironed, so ironing the same board again gives no new star. */
  let lastIroned = ''
  let alive = true
  let saveTimer: ReturnType<typeof setTimeout> | undefined

  const prog = $derived(template ? progress(board, template) : { right: 0, total: 0 })
  /**
   * The ring in the preview turns red when the peg under the mouse holds a bead of another colour
   * than the template asks for, or (still empty) when the chosen colour is not the one it asks for.
   */
  const wrongHere = $derived.by(() => {
    if (!hover || !template) return false
    const bead = board[hover.y]?.[hover.x]
    const want = template.rows[hover.y][hover.x]
    return want !== '.' && (bead ?? color) !== want
  })

  onMount(() => {
    if (!spec.template) {
      const saved = api.loadState<{ board: Board }>()
      if (isValidBoard(saved?.board, size)) board = saved!.board
    }
    api.speak(startSpeech(level))
  })
  onDestroy(() => {
    alive = false
    clearTimeout(helpTimer)
    if (saveTimer) { clearTimeout(saveTimer); save() }
  })

  function save() {
    saveTimer = undefined
    if (!spec.template) api.saveState({ board })
  }

  /** Help: point at one mistake and say what is wrong with it. */
  function help() {
    if (busy || offer || !template) return
    const m = findMistake(board, template)
    if (!m) return
    helpAt = { x: m.x, y: m.y }
    api.speak([`beads.help.${m.kind}`])
    clearTimeout(helpTimer)
    helpTimer = setTimeout(() => (helpAt = null), 3500)
  }

  async function putBead(x: number, y: number) {
    if (busy || offer) return
    if (helpAt?.x === x && helpAt?.y === y) helpAt = null
    board = place(board, x, y, color)
    api.jingle('pop')
    if (!spec.template) {
      clearTimeout(saveTimer)
      saveTimer = setTimeout(save, 500)
    } else if (template && isComplete(board, template)) {
      await reward()
    }
  }

  /** Ironing: the beads melt into a flat picture, then a star and the next template. */
  async function reward() {
    busy = true
    ironed = true
    celebrations++
    const { offerNextLevel } = api.success()
    await Promise.all([api.speak(winSpeech(api.rng, template?.name)), sleep(3200)])
    if (!alive) return
    ironed = false
    busy = false
    if (offerNextLevel) offer = true
    else if (spec.template) nextRound()
  }

  function nextRound() {
    templateIndex = nextTemplate(level, api.rng, templateIndex)
    board = emptyBoard(size)
    if (!(color in COLORS)) color = Object.keys(COLORS)[0]
    api.speak(startSpeech(level))
  }

  async function finishFree() {
    if (busy || offer) return
    if (beadCount(board) === 0) { api.jingle('gentle'); return } // nothing to iron yet
    const key = JSON.stringify(board)
    if (key === lastIroned) { api.jingle('gentle'); return } // same picture as before: no new star
    lastIroned = key
    await reward()
  }

  function clear() {
    if (busy) return
    board = emptyBoard(size)
    save()
  }
</script>

<main data-testid="beads" data-level={level} data-template={template?.name ?? ''} data-progress="{prog.right}/{prog.total}">
  <div class="board" class:ironed data-testid="board" style:left="200px" style:top="180px" style:width="{PEG * size}px" style:height="{PEG * size}px"
    style:grid-template-columns="repeat({size}, {PEG}px)" style:grid-auto-rows="{PEG}px">
    {#each board as row, y}
      {#each row as bead, x}
        {@const want = wants.get(`${x},${y}`)}
        <button
          class="peg"
          class:helped={helpAt?.x === x && helpAt?.y === y}
          data-testid="peg-{x}-{y}"
          data-bead={bead ?? ''}
          data-want={spec.hint === 'marks' ? (want ?? '') : ''}
          aria-label="Steckplatz {x + 1},{y + 1}"
          onclick={() => putBead(x, y)}
          onpointerenter={() => (hover = { x, y })}
          onpointerleave={() => (hover = null)}
          onfocus={() => (hover = { x, y })}
          onblur={() => (hover = null)}
        >
          {#if spec.tint && want && !bead}<span class="tint" class:white={want === 'W'} data-testid="tint-{x}-{y}" style:background={COLORS[want]}></span>{/if}
          {#if bead}<span class="bead" style:background={COLORS[bead]}></span>{/if}
        </button>
      {/each}
    {/each}
  </div>

  <div class="palette" style:grid-template-columns="repeat({swatchCols}, {swatch}px)">
    {#each Object.entries(COLORS) as [code, hex] (code)}
      <button class="swatch" class:selected={color === code} data-testid="swatch-{code}" aria-label={code} style:background={hex} style:width="{swatch}px" style:height="{swatch}px" onclick={() => (color = code)}></button>
    {/each}
  </div>

  {#if spec.hint === 'preview' && template}
    <div class="preview" data-testid="preview" style:grid-template-columns="repeat({size}, {Math.floor(240 / size)}px)">
      {#each template.rows as row, y}
        {#each [...row] as c, x}<span class:here={hover?.x === x && hover?.y === y} class:wrong={wrongHere && hover?.x === x && hover?.y === y} data-testid={hover?.x === x && hover?.y === y ? 'preview-here' : undefined} style:width="{Math.floor(240 / size)}px" style:height="{Math.floor(240 / size)}px" style:background={c === '.' ? 'transparent' : COLORS[c]}></span>{/each}
      {/each}
    </div>
  {/if}

  {#if spec.template}
    <button class="ctl help" data-testid="help" aria-label="Hilfe" onclick={help} use:speakOn={['beads.help']}><img src={icon('2753')} alt="" /></button>
  {/if}

  {#if !spec.template}
    <div class="controls">
      <button class="ctl done" data-testid="done" aria-label="Fertig" onclick={finishFree}>
        <!-- Own iron drawing: OpenMoji has no iron. -->
        <svg viewBox="0 0 80 80" width="80" height="80" aria-hidden="true">
          <path d="M22 26 Q24 14 40 14 H58 Q64 14 63 22" fill="none" stroke="#3d3d3d" stroke-width="7" stroke-linecap="round" />
          <path d="M8 58 Q12 30 40 30 H70 L74 58 Z" fill="#e8f0ff" stroke="#3d3d3d" stroke-width="4" stroke-linejoin="round" />
          <rect x="6" y="56" width="70" height="9" rx="4" fill="#9aa4b2" stroke="#3d3d3d" stroke-width="4" />
          <circle cx="50" cy="44" r="5" fill="#ff6b6b" />
        </svg>
      </button>
      <button class="ctl" data-testid="clear" aria-label="Alles wegnehmen" onclick={clear}><img src={icon('1F5D1')} alt="" /></button>
    </div>
  {/if}

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
  {#if offer}
    <NextLevelOffer onstay={() => { offer = false; if (spec.template) nextRound() }} onharder={() => api.goLevel(level + 1)} />
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; }
  .board { position: absolute; display: grid; background: var(--card); color: var(--ink); border-radius: 24px; padding: 0; box-shadow: 0 0 0 8px var(--brand), 0 12px 0 8px var(--brand-soft); overflow: hidden; transition: gap 0.8s; }
  .peg { position: relative; padding: 0; background: none; display: grid; place-items: center; }
  .peg::before { content: ''; position: absolute; width: 22%; height: 22%; border-radius: 50%; background: var(--brand-soft); }
  .bead { position: relative; width: 84%; height: 84%; border-radius: 50%; border: 3px solid rgba(0, 0, 0, 0.15); box-sizing: border-box; box-shadow: inset 0 0 0 20px rgba(255, 255, 255, 0.0), 0 3px 0 rgba(0, 0, 0, 0.12); transition: border-radius 0.8s, width 0.8s, height 0.8s; }
  .bead::after { content: ''; position: absolute; inset: 38%; border-radius: 50%; background: rgba(255, 255, 255, 0.85); transition: opacity 0.8s; }
  .tint { position: absolute; width: 84%; height: 84%; border-radius: 50%; opacity: 0.4; }
  .tint.white { opacity: 1; background: #f1f1f1 !important; border: 3px dashed #bbb; box-sizing: border-box; }
  /* Ironed: the beads grow until they touch, but stay round with their little hole, like the preview. */
  .ironed .bead { width: 100%; height: 100%; border-radius: 50%; border-color: rgba(0, 0, 0, 0.2); box-shadow: none; }
  .palette { position: absolute; left: 1050px; top: 180px; display: grid; gap: 10px; }
  .swatch { border-radius: 50%; border: 4px solid #fff; box-shadow: 0 5px 0 rgba(0, 0, 0, 0.15); }
  .swatch.selected { box-shadow: 0 0 0 7px var(--ink); }
  .preview { position: absolute; left: 1320px; top: 180px; display: grid; gap: 0; background: var(--card); color: var(--ink); border-radius: 12px; padding: 8px; box-shadow: 0 6px 0 var(--brand-soft); }
  /* Round beads that touch each other, like a real bead picture after ironing. */
  .preview span { position: relative; width: 20px; height: 20px; display: block; border-radius: 50%; box-sizing: border-box; }
  .preview span:not([style*='transparent'])::before { content: ''; position: absolute; inset: 0; border-radius: 50%; box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.2); }
  .preview span:not([style*='transparent'])::after { content: ''; position: absolute; inset: 36%; border-radius: 50%; background: rgba(255, 255, 255, 0.8); }
  .preview span.here { z-index: 1; transform: scale(1.8); outline: 3px solid var(--ink); box-shadow: 0 0 0 5px #fff; }
  .preview span.here.wrong { outline-color: #e53935; box-shadow: 0 0 0 5px #ffd6d6, 0 0 12px 6px rgba(229, 57, 53, 0.7); animation: wrong 0.8s ease-in-out infinite; }
  @keyframes wrong { 50% { box-shadow: 0 0 0 5px #ffb3b3, 0 0 18px 10px rgba(229, 57, 53, 0.9); } }
  .controls { position: absolute; left: 1320px; top: 180px; display: flex; flex-direction: column; gap: 24px; }
  .ctl { width: 130px; height: 130px; border-radius: 50%; background: var(--brand-soft); display: grid; place-items: center; }
  .ctl img { width: 80px; height: 80px; }
  .done { background: #7ee08a; }
  .help { position: absolute; left: 1360px; top: 500px; background: #fff3c4; }
  /* The peg the help points at: a red pulsing ring. */
  .peg.helped { z-index: 2; border-radius: 50%; box-shadow: 0 0 0 4px #e53935, 0 0 14px 6px rgba(229, 57, 53, 0.6); animation: helped 0.8s ease-in-out infinite; }
  @keyframes helped { 50% { box-shadow: 0 0 0 6px #e53935, 0 0 22px 12px rgba(229, 57, 53, 0.8); } }
</style>
