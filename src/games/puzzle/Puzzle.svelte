<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { LETTERS, findExampleByImage, pickExample, type Example } from '../../content/letters'
  import { img } from '../../core/img'
  import { rasterizeSvg } from '../../core/svgImage'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import type { GameApi } from '../types'
  import { t } from '../../core/i18n/i18n'
  import { BOARD, LEVELS, PREVIEW, hintFor, jigsawPath, tabMargin, classesFromSignatures, completionSpeech, isComplete, pieceSize, scatter, sliceSignature, slotFor, slotRect } from './logic'

  let { level, api }: { level: number; api: GameApi } = $props()

  // The level never changes while this component lives (GameHost remounts it per level).
  const spec = untrack(() => LEVELS[level - 1])
  const { w: pw, h: ph } = pieceSize(spec)
  const count = spec.cols * spec.rows
  /** Room around a jigsaw piece for its tabs (0 for plain rectangles). */
  const M = spec.jigsaw ? tabMargin(spec) : 0
  const shapes = spec.jigsaw ? Array.from({ length: count }, (_, i) => `path('${jigsawPath(spec, i, untrack(() => level))}')`) : []
  /** The reference picture stays hidden behind a "?" until the child taps it. */
  let showPreview = $state(false)
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

  /** `slot` is the board slot the piece sits in (not always its own: identical pieces are interchangeable). */
  interface Piece { i: number; x: number; y: number; slot: number | null }

  // `?picture=<OpenMoji code>` fixes the first picture (for tests and debugging).
  let forced = untrack(() => api.param('picture'))

  function newRound(): { picture: Example; pieces: Piece[] } {
    const fixed = forced ? findExampleByImage(forced) : undefined
    forced = null
    const letter = LETTERS[Math.floor(api.rng() * LETTERS.length)]
    const picture = fixed ?? pickExample(letter, api.rng)
    const spots = scatter(spec, api.rng)
    return { picture, pieces: spots.map((p, i) => ({ i, x: p.x, y: p.y, slot: null })) }
  }

  const first = untrack(newRound)
  let picture = $state(first.picture)
  let pieces = $state<Piece[]>(first.pieces)
  let order = $state<number[]>(Array.from({ length: count }, (_, i) => i)) // paint order, last on top
  let classes = $state<number[]>(Array.from({ length: count }, (_, i) => i))
  let ready = $state(false)
  let dragging = $state<number | null>(null)
  let grab = { dx: 0, dy: 0 }
  let celebrations = $state(0)
  let offer = $state(false)
  let root: HTMLElement
  /** After a while without progress one loose piece and its slot glow. */
  let tip = $state<{ slot: number; piece: number } | null>(null)
  const hintMs = untrack(() => Number(api.param('hintMs') ?? 15000))
  let idleTimer: ReturnType<typeof setTimeout> | undefined
  function armTip() {
    clearTimeout(idleTimer)
    tip = null
    if (offer || !alive) return
    idleTimer = setTimeout(() => {
      const h = hintFor(classes, pieces.map((p) => p.slot))
      if (!h || dragging !== null) return armTip()
      tip = h
      api.speak(['puzzle.tip'])
      idleTimer = setTimeout(armTip, hintMs)
    }, hintMs)
  }
  let alive = true

  /** Pieces whose part of the picture looks identical (empty margins, flat colour) get the same class. */
  async function findIdenticalPieces() {
    ready = false
    const shown = picture
    const canvas = await rasterizeSvg(img(shown.image), BOARD.w)
    if (!alive || shown !== picture) return
    const data = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data
    const signatures = Array.from({ length: count }, (_, slot) => {
      const r = slotRect(spec, slot)
      return sliceSignature(data, canvas.width, canvas.height, { x: r.x - BOARD.x, y: r.y - BOARD.y, w: r.w, h: r.h })
    })
    classes = classesFromSignatures(signatures)
    ready = true
  }

  onMount(() => {
    api.speak(['puzzle.start'])
    void findIdenticalPieces().catch((e) => { console.warn('[puzzle] could not compare pieces', e); ready = true })
    armTip()
  })
  onDestroy(() => { alive = false; clearTimeout(idleTimer) })

  /** Pointer position in stage coordinates (the stage is scaled to the window). */
  function toStage(e: PointerEvent): { x: number; y: number } {
    const r = root.getBoundingClientRect()
    const k = r.width / 1600
    return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }
  }

  function down(e: PointerEvent, i: number) {
    if (pieces[i].slot !== null || offer) return
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    const p = toStage(e)
    grab = { dx: p.x - pieces[i].x, dy: p.y - pieces[i].y }
    dragging = i
    armTip()
    order = [...order.filter((k) => k !== i), i]
  }

  function move(e: PointerEvent, i: number) {
    if (dragging !== i) return
    const p = toStage(e)
    pieces[i].x = Math.min(1600 - pw - M, Math.max(M, p.x - grab.dx))
    pieces[i].y = Math.min(1000 - ph - M, Math.max(M, p.y - grab.dy))
  }

  function up(i: number) {
    if (dragging !== i) return
    dragging = null
    armTip()
    const occupied = Array.from({ length: count }, (_, slot) => pieces.some((p) => p.slot === slot))
    const target = slotFor(spec, i, pieces[i], classes, occupied)
    if (target === null) return
    const slot = slotRect(spec, target)
    pieces[i].x = slot.x
    pieces[i].y = slot.y
    pieces[i].slot = target
    api.jingle('pop')
    if (isComplete(pieces.map((p) => p.slot !== null))) void finish()
  }

  async function finish() {
    clearTimeout(idleTimer)
    tip = null
    celebrations++
    const { offerNextLevel } = api.success()
    const spoken = api.speak(completionSpeech(picture.word, api.rng))
    await Promise.all([spoken, sleep(3000)])
    if (!alive) return
    if (offerNextLevel) offer = true
    else restart()
  }

  function restart() {
    const r = newRound()
    picture = r.picture
    pieces = r.pieces
    order = Array.from({ length: count }, (_, i) => i)
    showPreview = false
    api.speak(['puzzle.start'])
    void findIdenticalPieces().catch((e) => { console.warn('[puzzle] could not compare pieces', e); ready = true })
    armTip()
  }

  const slice = (i: number) => `${M - (i % spec.cols) * pw}px ${M - Math.floor(i / spec.cols) * ph}px`
</script>

<main bind:this={root} data-testid="puzzle" data-level={level} data-ready={ready}>
  <div class="board" style:left="{BOARD.x}px" style:top="{BOARD.y}px" style:width="{BOARD.w}px" style:height="{BOARD.h}px">
    {#if spec.ghost}
      <img class="ghost" data-testid="ghost" src={img(picture.image)} alt="" />
    {/if}
  </div>
  <button
    class="preview"
    class:open={showPreview}
    data-testid="preview-toggle"
    aria-label={t('puzzle.preview')}
    aria-pressed={showPreview}
    style:left="{PREVIEW.x}px"
    style:top="{PREVIEW.y}px"
    style:width="{PREVIEW.w}px"
    style:height="{PREVIEW.h}px"
    onclick={() => (showPreview = !showPreview)}
  >
    {#if showPreview}
      <img data-testid="preview" src={img(picture.image)} alt="" />
    {:else}
      <span>?</span>
    {/if}
  </button>
  {#each pieces as p (p.i)}
    {@const r = slotRect(spec, p.i)}
    <div class="slot" class:tip={tip?.slot === p.i} data-testid="slot-{p.i}" style:left="{r.x}px" style:top="{r.y}px" style:width="{r.w}px" style:height="{r.h}px"></div>
  {/each}

  {#each pieces as p (p.i)}
    <div
      class="piece"
      class:placed={p.slot !== null}
      class:dragging={dragging === p.i}
      class:tip={tip?.piece === p.i}
      class:jigsaw={spec.jigsaw}
      data-testid="piece-{p.i}"
      data-placed={p.slot !== null}
      data-slot={p.slot ?? ''}
      data-class={classes[p.i]}
      style:left="{p.x - M}px"
      style:top="{p.y - M}px"
      style:width="{pw + 2 * M}px"
      style:height="{ph + 2 * M}px"
      style:z-index={p.slot !== null ? 1 : 2 + order.indexOf(p.i)}
    >
      <div
        class="face"
        role="presentation"
        style:clip-path={spec.jigsaw ? shapes[p.i] : undefined}
        style:background-image="url({img(picture.image)})"
        style:background-size="{BOARD.w}px {BOARD.h}px"
        style:background-position={slice(p.i)}
        onpointerdown={(e) => down(e, p.i)}
        onpointermove={(e) => move(e, p.i)}
        onpointerup={() => up(p.i)}
        onpointercancel={() => up(p.i)}
      ></div>
    </div>
  {/each}

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
  {#if offer}
    <NextLevelOffer onstay={() => { offer = false; restart() }} onharder={() => api.goLevel(level + 1)} />
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; touch-action: none; }
  .board { position: absolute; background: #fff; box-shadow: 0 0 0 8px var(--brand), 0 12px 0 8px var(--brand-soft); }
  .preview { position: absolute; box-sizing: border-box; padding: 8px; display: grid; place-items: center; background: #fff3c4; border: 8px solid #f5a000; border-radius: 36px; box-shadow: 0 8px 0 #c47f00; transform: rotate(3deg); }
  .preview span { font-size: 110px; font-weight: 700; color: #c47f00; line-height: 1; }
  .preview.open { background: #fff; }
  .preview img { width: 100%; height: 100%; object-fit: contain; }
  .slot.tip { opacity: 1; border-color: #f5a000; animation: pulse 0.9s ease-in-out infinite; }
  .piece.tip { filter: drop-shadow(0 0 8px #f5a000) drop-shadow(0 0 4px #f5a000); animation: pulse 0.9s ease-in-out infinite; }
  @keyframes pulse { 50% { transform: scale(1.06); } }
  .ghost { width: 100%; height: 100%; opacity: 0.2; }
  .slot { position: absolute; box-sizing: border-box; border: 3px dashed var(--brand); opacity: 0.5; }
  .piece { position: absolute; pointer-events: none; filter: drop-shadow(0 6px 8px rgba(0, 0, 0, 0.3)); }
  .piece.dragging { filter: drop-shadow(0 14px 14px rgba(0, 0, 0, 0.35)); }
  .piece.jigsaw { filter: drop-shadow(0 0 1.5px rgba(0, 0, 0, 0.7)) drop-shadow(0 6px 6px rgba(0, 0, 0, 0.25)); }
  .piece.placed { filter: none; }
  .face { position: absolute; inset: 0; pointer-events: auto; background-repeat: no-repeat; background-color: #fff; border-radius: 6px; cursor: grab; touch-action: none; }
  .piece.jigsaw .face { border-radius: 0; }
  .piece.dragging .face { cursor: grabbing; }
  .piece.placed .face { border-radius: 0; cursor: default; pointer-events: none; }
</style>
