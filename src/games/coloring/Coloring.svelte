<script lang="ts">
  import { praiseKey } from '../shared/praise'
  import { onDestroy, onMount, untrack } from 'svelte'
  import { spokenText } from '../../core/i18n/i18n'
  import { icon } from '../../core/img'
  import { rasterizeImage, rasterizeSvg } from '../../core/svgImage'
  import { speakOn } from '../../app/speakOn'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import type { GameApi } from '../types'
  import { dilate, fillSmart } from './fill'
  import { categoriesFor } from './pictures'
  import { isPngDataUrl } from './saved'
  import { shuffle } from '../../core/random'
  import { sleep } from '../../core/sleep'
  import { paletteFor } from './palette'

  let { level, api }: { level: number; api: GameApi } = $props()

  const SIZE = 1000
  const COLORS = untrack(() => paletteFor(level))
  /** The pictures of this level, by category. */
  const categories = untrack(() => categoriesFor(level))
  /** Gaps in the outline up to 2×GAP pixels (of 1000) are closed when filling. Finely drawn pages (levels 3 and 4) get less, or narrow places would split areas. */
  const GAP = untrack(() => (level >= 3 ? 2 : 4))

  /** The pictures come in a random order: one shuffled deck per category, walked forwards and back (no repeat until the deck is through). */
  const decks = untrack(() => categories.map((c) => shuffle(c.pictures.map((_, i) => i), api.rng)))
  const deckPos = categories.map(() => 0)
  const startCat = untrack(() => Math.floor(api.rng() * categories.length))
  let catIdx = $state(startCat)
  let picIdx = $state(decks[startCat][0])
  let color = $state(COLORS[1])
  let clearing = $state(false) // the "clear everything" button is being held
  let clearTimer: ReturnType<typeof setTimeout> | undefined
  let ready = $state(false)
  let actions = $state(0)
  let celebrations = $state(0)
  let offer = $state(false)
  let paint: HTMLCanvasElement
  let lines: HTMLCanvasElement
  let wrap: HTMLDivElement
  let barrier: Uint8Array = new Uint8Array(SIZE * SIZE)
  let closed: Uint8Array = new Uint8Array(SIZE * SIZE)
  /** The lines grown by 1 pixel: the exact fill, without pinholes from anti-aliasing. */
  let tight: Uint8Array = new Uint8Array(SIZE * SIZE)
  let saveTimer: ReturnType<typeof setTimeout> | undefined
  let alive = true

  const picture = $derived(categories[catIdx].pictures[picIdx])
  /** `?svg=dev/image.svg`: try out any black-on-white colouring page (e.g. a traced one) in place of the level's pictures. Nothing is saved. */
  const testSvg = untrack(() => api.param('svg'))

  /** The paint layer is read back on every fill: ask the browser to keep it in memory, not on the GPU. */
  const paintCtx = () => paint.getContext('2d', { willReadFrequently: true })!
  const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

  /** Draws the outline layer of the picture (black on white) and builds the barrier mask for filling. */
  async function loadPicture(restore?: string) {
    ready = false
    const hex = picture
    /** A page given by `?svg=` or the page of the chosen picture. */
    const page = testSvg ?? categories[catIdx].urls[picIdx]
    const raster = /\.svg(\?|$)/.test(page) ? await rasterizeSvg(page, SIZE) : await rasterizeImage(page, SIZE, 'contain')
    if (!alive || hex !== picture) return
    const lctx = lines.getContext('2d', { willReadFrequently: true })!
    lctx.clearRect(0, 0, SIZE, SIZE)
    lctx.drawImage(raster, 0, 0)
    // Black on white: dark becomes the line, white becomes see-through.
    const px = lctx.getImageData(0, 0, SIZE, SIZE)
    for (let i = 0; i < px.data.length; i += 4) {
      const opacity = px.data[i + 3] / 255 // see-through counts as white
      const lum = ((px.data[i] + px.data[i + 1] + px.data[i + 2]) / 3) * opacity + 255 * (1 - opacity)
      px.data[i] = px.data[i + 1] = px.data[i + 2] = 0
      px.data[i + 3] = 255 - lum
    }
    lctx.putImageData(px, 0, 0)
    const a = lctx.getImageData(0, 0, SIZE, SIZE).data
    barrier = new Uint8Array(SIZE * SIZE)
    for (let i = 0; i < barrier.length; i++) barrier[i] = a[i * 4 + 3] >= 128 ? 1 : 0
    tight = dilate(barrier, SIZE, SIZE, 1)
    closed = dilate(barrier, SIZE, SIZE, GAP)
    const pctx = paintCtx()
    pctx.fillStyle = '#ffffff'
    pctx.fillRect(0, 0, SIZE, SIZE)
    if (isPngDataUrl(restore)) {
      try {
        const image = new Image()
        image.src = restore
        await image.decode()
        pctx.drawImage(image, 0, 0)
      } catch { /* an unreadable save simply starts with a blank picture */ }
    }
    ready = true
  }

  onMount(() => {
    const saved = testSvg ? undefined : api.loadState<{ level?: number; cat: number; pic: number; png: string }>()
    let restore = saved?.png
    if (saved && saved.level === level && categories[saved.cat]?.pictures[saved.pic]) {
      catIdx = saved.cat
      picIdx = saved.pic
      deckPos[catIdx] = Math.max(0, decks[catIdx].indexOf(picIdx))
    } else if (saved) restore = undefined // removed pages no longer match the saved canvas
    api.speak(['coloring.start'])
    void loadPicture(restore).catch((e) => { console.warn('[coloring] could not load the picture', e); ready = true })
  })
  /** A pending save is written at once when the game or the page is left (reload, tab closed). */
  function flush() {
    if (saveTimer) { clearTimeout(saveTimer); save() }
  }
  onMount(() => {
    window.addEventListener('pagehide', flush)
    return () => window.removeEventListener('pagehide', flush)
  })
  onDestroy(() => {
    alive = false
    clearTimeout(clearTimer)
    flush()
  })

  function save() {
    saveTimer = undefined
    if (paint && !testSvg) api.saveState({ level, cat: catIdx, pic: picIdx, png: paint.toDataURL('image/png') })
  }
  function scheduleSave() {
    clearTimeout(saveTimer)
    saveTimer = setTimeout(save, 1500) // a PNG of the whole picture is costly: save after a pause, and on leaving
  }

  function pos(e: PointerEvent) {
    const r = wrap.getBoundingClientRect()
    return { x: Math.floor(((e.clientX - r.left) / r.width) * SIZE), y: Math.floor(((e.clientY - r.top) / r.height) * SIZE) }
  }

  function fillAt(p: { x: number; y: number }) {
    const res = fillSmart(barrier, tight, closed, SIZE, SIZE, p.x, p.y, GAP)
    if (!res) return
    const { mask, box } = res
    const bw = box.x1 - box.x0 + 1
    const bh = box.y1 - box.y0 + 1
    const ctx = paintCtx()
    const image = ctx.getImageData(box.x0, box.y0, bw, bh) // only the region's box, not the whole picture
    const [r, g, b] = rgb(color)
    for (let y = 0; y < bh; y++) {
      for (let x = 0; x < bw; x++) {
        if (!mask[(box.y0 + y) * SIZE + box.x0 + x]) continue
        const j = (y * bw + x) * 4
        image.data[j] = r
        image.data[j + 1] = g
        image.data[j + 2] = b
        image.data[j + 3] = 255
      }
    }
    ctx.putImageData(image, box.x0, box.y0)
    actions++
    api.jingle('pop')
    scheduleSave()
  }

  function down(e: PointerEvent) {
    if (!ready || offer) return
    fillAt(pos(e))
  }

  /** "Clear everything" has to be held for a second, so that no child wipes a finished picture by accident. */
  const CLEAR_MS = 1200
  function clearStart() {
    if (!ready) return
    clearing = true
    clearTimer = setTimeout(() => {
      clearing = false
      const ctx = paintCtx()
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, SIZE, SIZE)
      actions = 0
      api.jingle('gentle')
      scheduleSave()
    }, CLEAR_MS)
  }
  function clearEnd() { clearing = false; clearTimeout(clearTimer) }

  function choose(cat: number, pic: number) {
    catIdx = cat
    picIdx = pic
    actions = 0
    void loadPicture().then(save).catch(() => { ready = true })
  }
  /** Another picture of a category in the deck's order. */
  const stepIn = (cat: number, d: number) => {
    const n = decks[cat].length
    deckPos[cat] = (deckPos[cat] + d + n) % n
    choose(cat, decks[cat][deckPos[cat]])
  }
  const step = (d: number) => {
    stepIn(catIdx, d)
  }

  let finishing = false
  async function finish() {
    if (!ready || offer || finishing) return
    if (actions < 3) { api.jingle('gentle'); return }
    finishing = true
    celebrations++
    const { offerNextLevel } = api.success()
    api.speak([praiseKey(api.rng)])
    await sleep(2500)
    finishing = false
    if (!alive) return
    if (offerNextLevel) offer = true
    else step(1)
  }
</script>

<main data-testid="coloring" data-level={level} data-ready={ready} data-picture={picture} data-category={categories[catIdx].id} data-actions={actions}>
  <div class="cats">
    {#each categories as c, k (c.id)}
      <button class="cat" class:active={k === catIdx} data-testid="cat-{c.id}" aria-label={spokenText(`category.${c.id}`)}
        onclick={() => { api.speak([`category.${c.id}`]); stepIn(k, 1) }}>
        <img src={icon(c.icon)} alt="" />
      </button>
    {/each}
  </div>

  <div class="canvas" bind:this={wrap} data-testid="canvas" role="presentation"
    onpointerdown={down}>
    <canvas bind:this={paint} width={SIZE} height={SIZE} data-testid="paint"></canvas>
    <canvas bind:this={lines} width={SIZE} height={SIZE} data-testid="lines"></canvas>
  </div>

  <div class="palette" data-count={COLORS.length} style:--cols={COLORS.length > 36 ? 8 : COLORS.length > 12 ? 6 : 4} style:--sw="{COLORS.length > 36 ? 52 : COLORS.length > 12 ? 66 : 100}px">
    {#each COLORS as c, i (c)}
      <button class="swatch" class:selected={color === c} data-testid="swatch-{i}" data-color={c} aria-label={c}
        style:background={c} onclick={() => (color = c)}></button>
    {/each}
  </div>

  <div class="tools">
    <button class="tool selected" data-testid="tool-fill" aria-label="Ausfüllen" use:speakOn={['coloring.fill']}><img src={icon('1FAA3')} alt="" /></button>
    <button class="tool clear" class:holding={clearing} data-testid="clear" aria-label="Alle Farben löschen" use:speakOn={['coloring.clear']}
      onpointerdown={clearStart} onpointerup={clearEnd} onpointerleave={clearEnd} onpointercancel={clearEnd}><img src={icon('1F5D1')} alt="" /><i></i></button>
  </div>

  <div class="controls">
    <button class="ctl" data-testid="prev" aria-label={spokenText('coloring.previous')} onclick={() => step(-1)}><img src={icon('2B05')} alt="" /></button>
    <button class="ctl" data-testid="next" aria-label={spokenText('coloring.next')} onclick={() => step(1)}><img src={icon('2B05')} alt="" style="transform: scaleX(-1)" /></button>
    <button class="ctl done" data-testid="done" aria-label={spokenText('coloring.done')} onclick={finish}><img src={icon('2705')} alt="" /></button>
  </div>

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
  {#if offer}
    <NextLevelOffer onstay={() => { offer = false; step(1) }} onharder={() => api.goLevel(level + 1)} />
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; }
  /* the categories sit in a row at the top, directly between the two arrows; the caption may cover them for a moment */
  .cats { position: absolute; left: 190px; right: 330px; top: 34px; display: flex; justify-content: center; gap: 10px; }
  .cat { width: 84px; height: 84px; border-radius: 50%; background: var(--card); color: var(--ink); box-shadow: 0 5px 0 var(--brand-soft); display: grid; place-items: center; }
  .cat img { width: 54px; height: 54px; }
  .cat.active { box-shadow: 0 0 0 6px var(--brand); }
  .canvas { position: absolute; left: 70px; top: 160px; width: 800px; height: 800px; border-radius: 24px; overflow: hidden; background: var(--card); color: var(--ink); box-shadow: 0 0 0 8px var(--brand), 0 12px 0 8px var(--brand-soft); touch-action: none; cursor: crosshair; }
  .canvas canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
  .canvas canvas:last-child { pointer-events: none; }
  .palette { position: absolute; left: 930px; top: 170px; display: grid; grid-template-columns: repeat(var(--cols), var(--sw)); gap: 8px; }
  .swatch { width: var(--sw); height: var(--sw); border-radius: 22%; box-shadow: 0 5px 0 rgba(0, 0, 0, 0.15); border: 4px solid #fff; }
  .swatch.selected { box-shadow: 0 0 0 6px var(--ink); }
  .tools { position: absolute; left: 930px; top: 810px; display: flex; gap: 24px; }
  .tool { width: 110px; height: 110px; border-radius: 30px; background: var(--card); color: var(--ink); display: grid; place-items: center; box-shadow: 0 6px 0 var(--brand-soft); position: relative; overflow: hidden; }
  .tool.selected { box-shadow: 0 0 0 6px var(--brand); }
  .tool img { width: 70px; height: 70px; pointer-events: none; }
  .clear i { position: absolute; left: 0; bottom: 0; height: 100%; width: 0; background: rgba(229, 57, 53, 0.35); }
  .clear.holding i { width: 100%; transition: width 1.2s linear; }
  .controls { position: absolute; left: 1420px; top: 170px; display: flex; flex-direction: column; gap: 24px; }
  .ctl { width: 130px; height: 130px; border-radius: 50%; background: var(--brand-soft); display: grid; place-items: center; }
  .ctl img { width: 80px; height: 80px; }
  .done { background: #7ee08a; }
</style>
