<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { rasterizeImage, rasterizeSvg } from '../../core/svgImage'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import type { GameApi } from '../types'
  import { t } from '../../core/i18n/i18n'
  import { draggable } from '../shared/drag'
  import { findPicture, pickPicture, type PuzzlePicture } from './pictures'
  import { BOARD, HINT_BUTTON, ZOOM_BUTTON, LEVELS, PREVIEW, hintFor, jigsawPath, tabMargin, classesFromSignatures, completionSpeech, isComplete, pieceSize, scatter, sliceSignature, slotFor, slotRect } from './logic'
  import { sleep } from '../../core/sleep'
  import { icon } from '../../core/img'

  /** Layers inside the game (it is its own stacking context, so none of these can cover the app's back button or captions). */
  const Z = { placed: 10, loose: 20, dragging: 900 }

  let { level, api }: { level: number; api: GameApi } = $props()

  // The level never changes while this component lives (GameHost remounts it per level).
  const spec = untrack(() => LEVELS[level - 1])
  const { w: pw, h: ph } = pieceSize(spec)
  const count = spec.cols * spec.rows
  /** Room around a piece for its tabs. */
  const M = tabMargin(spec)
  const shapes = Array.from({ length: count }, (_, i) => `path('${jigsawPath(spec, i, untrack(() => level))}')`)
  /** The reference picture stays hidden behind a "?" until the child taps it. */
  let showPreview = $state(false)

  /** `slot` is the board slot the piece sits in (not always its own: identical pieces are interchangeable). */
  interface Piece { i: number; x: number; y: number; slot: number | null }

  // `?picture=<OpenMoji code or own/file>` fixes the first picture (for tests and debugging).
  let forced = untrack(() => api.param('picture'))

  function newRound(previous?: string): { picture: PuzzlePicture; pieces: Piece[] } {
    const fixed = forced ? findPicture(forced) : undefined
    forced = null
    const picture = fixed ?? pickPicture(api.rng, previous)
    const spots = scatter(spec, api.rng)
    return { picture, pieces: spots.map((p, i) => ({ i, x: p.x, y: p.y, slot: null })) }
  }

  const first = untrack(newRound)
  let picture = $state(first.picture)
  let pieces = $state<Piece[]>(first.pieces)
  let order = $state<number[]>(Array.from({ length: count }, (_, i) => i)) // paint order, last on top
  let classes = $state<number[]>(Array.from({ length: count }, (_, i) => i))
  let ready = $state(false)
  let bigPreview = $state(false) // the whole picture, big, over everything
  let dragging = $state<number | null>(null)
  let celebrations = $state(0)
  let offer = $state(false)
  /** A tip, only when the child presses the hint button: one loose piece and its slot glow. */
  let tip = $state<{ slot: number; piece: number } | null>(null)
  let tipTimer: ReturnType<typeof setTimeout> | undefined
  const clearTip = () => { clearTimeout(tipTimer); tip = null }
  function giveTip() {
    if (offer || !alive || !ready || dragging !== null) return
    clearTip()
    const h = hintFor(spec, classes, pieces.map((p) => p.slot), api.rng)
    if (!h) return
    tip = h
    api.speak(['puzzle.tip'])
    tipTimer = setTimeout(clearTip, 10000)
  }
  let alive = true
  let blobUrl: string | null = null

  /** Pieces whose part of the picture looks identical (empty margins, flat colour) get the same class. */
  async function findIdenticalPieces() {
    ready = false
    const shown = picture
    const own = shown.id.startsWith('own/')
    const canvas = own ? await rasterizeImage(shown.url, BOARD.w, 'cover') : await rasterizeSvg(shown.url, BOARD.w)
    if (!alive || shown !== picture) return
    if (own) {
      // The square the pieces are cut from. As a blob (JPEG) it is encoded in a fraction of the time of a PNG data URL, and the browser decodes
      // it once for all pieces; it is fully decoded before the pieces appear, so they never show up empty.
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.92))
      if (blob) {
        if (blobUrl) URL.revokeObjectURL(blobUrl)
        blobUrl = URL.createObjectURL(blob)
        const image = new Image()
        image.src = blobUrl
        await image.decode().catch(() => {})
        if (!alive || shown !== picture) return
        picture = { ...shown, url: blobUrl }
      }
    }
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
  })
  onDestroy(() => { alive = false; clearTimeout(tipTimer); if (blobUrl) URL.revokeObjectURL(blobUrl) })

  function start(i: number) {
    dragging = i
    clearTip()
    order = [...order.filter((k) => k !== i), i]
  }

  /** The shared drag helper reports how far the piece moved; it stays where it was dropped, or snaps into a slot. */
  function drop(i: number, d: { x: number; y: number }): boolean {
    dragging = null
    pieces[i].x = Math.min(1600 - pw - M, Math.max(M, pieces[i].x + d.x))
    pieces[i].y = Math.min(1000 - ph - M, Math.max(M, pieces[i].y + d.y))
    const occupied = Array.from({ length: count }, (_, slot) => pieces.some((p) => p.slot === slot))
    const target = slotFor(spec, i, pieces[i], classes, occupied)
    if (target === null) return true
    const slot = slotRect(spec, target)
    pieces[i].x = slot.x
    pieces[i].y = slot.y
    pieces[i].slot = target
    api.jingle('pop')
    if (isComplete(pieces.map((p) => p.slot !== null))) void finish()
    return true
  }

  async function finish() {
    clearTip()
    celebrations++
    const { offerNextLevel } = api.success()
    const spoken = api.speak(completionSpeech(picture.word, api.rng))
    await Promise.all([spoken, sleep(3000)])
    if (!alive) return
    if (offerNextLevel) offer = true
    else restart()
  }

  function restart() {
    const r = newRound(picture.id)
    picture = r.picture
    pieces = r.pieces
    order = Array.from({ length: count }, (_, i) => i)
    showPreview = false
    api.speak(['puzzle.start'])
    clearTip()
    void findIdenticalPieces().catch((e) => { console.warn('[puzzle] could not compare pieces', e); ready = true })
  }

  const slice = (i: number) => `${M - (i % spec.cols) * pw}px ${M - Math.floor(i / spec.cols) * ph}px`
</script>

<main data-testid="puzzle" data-level={level} data-ready={ready}>
  {#if !ready}<div class="loading" data-testid="puzzle-loading" role="status" aria-label="Laden"><span></span><span></span><span></span></div>{/if}
  <div class="board" style:left="{BOARD.x}px" style:top="{BOARD.y}px" style:width="{BOARD.w}px" style:height="{BOARD.h}px">
    {#if spec.ghost}
      <img class="ghost" data-testid="ghost" src={picture.url} alt="" />
    {/if}
  </div>
  <button
    class="hint"
    data-testid="hint"
    aria-label={t('puzzle.hint')}
    style:left="{HINT_BUTTON.x}px"
    style:top="{HINT_BUTTON.y}px"
    style:width="{HINT_BUTTON.w}px"
    style:height="{HINT_BUTTON.h}px"
    onclick={giveTip}
  >
    <img src={icon('1F4A1')} alt="" />
  </button>
  <button
    class="hint zoom"
    data-testid="zoom"
    aria-label={t('puzzle.zoom')}
    style:left="{ZOOM_BUTTON.x}px"
    style:top="{ZOOM_BUTTON.y}px"
    style:width="{ZOOM_BUTTON.w}px"
    style:height="{ZOOM_BUTTON.h}px"
    onclick={() => (bigPreview = true)}
  >
    <img src={icon('1F50D')} alt="" />
  </button>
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
      <img data-testid="preview" src={picture.url} alt="" />
    {:else}
      <span>?</span>
    {/if}
  </button>
  {#if bigPreview}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="big" data-testid="preview-big" onclick={() => (bigPreview = false)}><img src={picture.url} alt="" /></div>
  {/if}
  {#each pieces as p (p.i)}
    {@const r = slotRect(spec, p.i)}
    <div class="slot" class:tip={tip?.slot === p.i} data-testid="slot-{p.i}" style:left="{r.x}px" style:top="{r.y}px" style:width="{r.w}px" style:height="{r.h}px"></div>
  {/each}

  {#each pieces as p (p.i)}
    <div
      class="piece"
      style:visibility={ready ? 'visible' : 'hidden'}
      class:placed={p.slot !== null}
      class:dragging={dragging === p.i}
      class:tip={tip?.piece === p.i}
            data-testid="piece-{p.i}"
      data-placed={p.slot !== null}
      data-slot={p.slot ?? ''}
      data-class={classes[p.i]}
      style:left="{p.x - M}px"
      style:top="{p.y - M}px"
      style:width="{pw + 2 * M}px"
      style:height="{ph + 2 * M}px"
      style:z-index={p.slot !== null ? Z.placed : dragging === p.i ? Z.dragging : Z.loose + order.indexOf(p.i)}
    >
      <div
        class="face"
        role="presentation"
        style:clip-path={shapes[p.i]}
        style:background-image="url({picture.url})"
        style:background-size="{BOARD.w}px {BOARD.h}px"
        style:background-position={slice(p.i)}
        use:draggable={{ onStart: () => start(p.i), onDrop: (_z, _c, d) => drop(p.i, d), disabled: p.slot !== null || offer }}
      ></div>
    </div>
  {/each}

  <!-- Topmost layer, above every piece: the win animation and the offer for the next level. -->
  <div class="top">
    {#if celebrations > 0}
      {#key celebrations}<Celebration />{/key}
    {/if}
    {#if offer}
      <NextLevelOffer onstay={() => { offer = false; restart() }} onharder={() => api.goLevel(level + 1)} />
    {/if}
  </div>
</main>

<style>
  main { position: absolute; inset: 0; z-index: 0; isolation: isolate; touch-action: none; }
  .top { position: absolute; inset: 0; z-index: 1000; pointer-events: none; }
  .top :global(.offer) { pointer-events: auto; z-index: auto; }
  /* three bouncing dots while the picture is being cut into pieces */
  .loading { position: absolute; left: 720px; top: 322px; width: 840px; height: 608px; display: flex; align-items: center; justify-content: center; gap: 28px; z-index: 600; pointer-events: none; }
  .loading span { width: 56px; height: 56px; border-radius: 50%; background: var(--brand); animation: bounce 0.8s ease-in-out infinite; }
  .loading span:nth-child(2) { animation-delay: 0.15s; background: #ffd84a; }
  .loading span:nth-child(3) { animation-delay: 0.3s; background: #5ec8f2; }
  @keyframes bounce { 0%, 100% { transform: translateY(0) scale(0.8); } 50% { transform: translateY(-50px) scale(1.1); } }
  .big { position: absolute; inset: 0; z-index: 950; background: rgba(30, 15, 40, 0.8); display: grid; place-items: center; cursor: zoom-out; }
  .big img { height: 900px; max-width: 94%; object-fit: contain; background: #fff; border: 10px solid #f5a000; border-radius: 28px; box-sizing: content-box; }
  .hint { position: absolute; z-index: 500; box-sizing: border-box; border-radius: 50%; background: #fff3c4; border: 8px solid #f5a000; box-shadow: 0 8px 0 #c47f00; display: grid; place-items: center; padding: 0; }
  .hint img { width: 70%; height: 70%; }
  .board { position: absolute; background: var(--card); color: var(--ink); box-shadow: 0 0 0 8px var(--brand), 0 12px 0 8px var(--brand-soft); }
  .preview { position: absolute; box-sizing: border-box; padding: 8px; display: grid; place-items: center; background: #fff3c4; border: 8px solid #f5a000; border-radius: 36px; box-shadow: 0 8px 0 #c47f00; transform: rotate(3deg); }
  .preview span { font-size: 110px; font-weight: 700; color: #8a5200; line-height: 1; }
  .preview.open { background: var(--card); color: var(--ink); }
  .preview img { width: 100%; height: 100%; object-fit: contain; }
  /* The tip: a solid bright frame with a wide glow on the slot, and a strong glow around the piece. */
  .slot.tip { opacity: 1; border: 8px solid #ff8a00; background: rgba(255, 214, 0, 0.5); box-shadow: 0 0 0 6px rgba(255, 255, 255, 0.9), 0 0 30px 14px rgba(255, 160, 0, 0.9); z-index: 5; animation: pulse 0.9s ease-in-out infinite; }
  .piece.tip { filter: drop-shadow(0 0 6px #fff) drop-shadow(0 0 14px #ff8a00) drop-shadow(0 0 28px #ffd000); animation: pulse 0.9s ease-in-out infinite; }
  @keyframes pulse { 50% { transform: scale(1.08); } }
  .ghost { width: 100%; height: 100%; opacity: 0.2; }
  .slot { position: absolute; box-sizing: border-box; border: 3px dashed var(--brand); opacity: 0.5; }
  .piece { position: absolute; pointer-events: none; }
  .piece.dragging { filter: drop-shadow(0 0 1.5px rgba(0, 0, 0, 0.7)) drop-shadow(0 14px 14px rgba(0, 0, 0, 0.35)); }
  .piece { filter: drop-shadow(0 0 1.5px rgba(0, 0, 0, 0.7)) drop-shadow(0 6px 6px rgba(0, 0, 0, 0.25)); }
  .piece.placed { filter: none; }
  .piece.tip:not(.placed) { filter: drop-shadow(0 0 6px #fff) drop-shadow(0 0 14px #ff8a00) drop-shadow(0 0 28px #ffd000); }
  .face { position: absolute; inset: 0; pointer-events: auto; background-repeat: no-repeat; background-color: #fff; border-radius: 0; cursor: grab; touch-action: none; }
  .piece.dragging .face { cursor: grabbing; }
  .piece.placed .face { border-radius: 0; cursor: default; pointer-events: none; }
</style>
