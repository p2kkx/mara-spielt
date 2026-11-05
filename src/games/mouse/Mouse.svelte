<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { img } from '../../core/img'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import type { GameApi } from '../types'
  import { LEVELS, TARGET_SIZE, TRACK_STEPS, applyWheel, askSpeech, buttonOf, hintSpeech, placeTargets, wheelTarget, winSpeech, type Button, type Target, type Wheel } from './logic'

  let { level, api }: { level: number; api: GameApi } = $props()

  const kind = untrack(() => LEVELS[level - 1].kind)
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
  const COLOR: Record<Button, string> = { left: '#5ec8f2', right: '#ff9f43' }

  let targets = $state<Target[]>(kind === 'wheel' ? [] : untrack(() => placeTargets(kind, api.rng)))
  let wheel = $state<Wheel>({ pos: 0, acc: 0 })
  let wheelGoal = $state(untrack(() => wheelTarget(0, api.rng)))
  let glow = $state<Button | null>(null)
  let busy = false
  let celebrations = $state(0)
  let offer = $state(false)
  let alive = true

  onMount(() => { api.speak(askSpeech(kind)) })
  let glowTimer: ReturnType<typeof setTimeout> | undefined
  onDestroy(() => { alive = false; clearTimeout(glowTimer) })
  // Wheel listeners must not be passive, or the browser would scroll the page instead.
  onMount(() => {
    window.addEventListener('wheel', onWheel, { passive: false })
    return () => window.removeEventListener('wheel', onWheel)
  })

  function wrongButton(want: Button) {
    api.jingle('gentle')
    glow = want
    api.speak(hintSpeech(want))
    // a newer glow restarts the timer, so an older one cannot switch it off early
    clearTimeout(glowTimer)
    glowTimer = setTimeout(() => { if (alive) glow = null }, 2500)
  }

  function press(e: MouseEvent, t: Target) {
    e.preventDefault()
    e.stopPropagation()
    if (busy || offer) return
    const b = buttonOf(e.button)
    if (b === null) return
    if (b !== t.button) return wrongButton(t.button)
    targets = targets.filter((x) => x.id !== t.id)
    api.jingle('pop')
    if (targets.length === 0) void win()
  }

  /** Clicking next to the targets does nothing. In the wheel level it reminds of the wheel. */
  function background(e: MouseEvent) {
    if (kind === 'wheel' && !busy && !offer) {
      api.jingle('gentle')
      api.speak(hintSpeech('wheel'))
    }
  }

  function onWheel(e: WheelEvent) {
    if (kind !== 'wheel') return
    e.preventDefault()
    if (busy || offer) return
    wheel = applyWheel(wheel, e.deltaY, e.deltaMode)
    if (wheel.pos === wheelGoal) void win()
  }

  async function win() {
    busy = true
    celebrations++
    const { offerNextLevel } = api.success()
    api.speak(winSpeech(api.rng))
    await sleep(2200)
    if (!alive) return
    busy = false
    if (offerNextLevel) offer = true
    else next()
  }

  function next() {
    if (kind === 'wheel') wheelGoal = wheelTarget(wheel.pos, api.rng)
    else targets = placeTargets(kind, api.rng)
    api.speak(askSpeech(kind))
  }

  const STEP = 56
  const stepY = (i: number) => 400 + i * STEP
</script>

<svelte:window oncontextmenu={(e) => e.preventDefault()} />

<main data-testid="mouse" data-level={level} data-ball={wheel.pos} data-goal={wheelGoal} role="presentation" onpointerdown={background}>
  <svg class="mouse" viewBox="0 0 100 140" aria-hidden="true">
    <rect x="8" y="4" width="84" height="132" rx="42" fill="#fff" stroke="var(--brand)" stroke-width="5" />
    <path d="M50 4 V62" stroke="var(--brand)" stroke-width="4" />
    <path d="M8 62 H92" stroke="var(--brand)" stroke-width="4" />
    <path class="btn" class:glow={glow === 'left'} data-testid="mouse-left" d="M10 62 V46 A40 40 0 0 1 48 6 V62 Z" fill={kind === 'right' ? '#fff' : COLOR.left} />
    <path class="btn" class:glow={glow === 'right'} data-testid="mouse-right" d="M90 62 V46 A40 40 0 0 0 52 6 V62 Z" fill={kind === 'left' || kind === 'wheel' ? '#fff' : COLOR.right} />
    <rect class="wheelpic" class:spin={kind === 'wheel'} x="45" y="22" width="10" height="24" rx="5" fill={kind === 'wheel' ? 'var(--brand)' : '#ddd'} />
  </svg>

  {#each targets as t (t.id)}
    <button
      class="target"
      data-testid="target-{t.id}"
      data-button={t.button}
      aria-label="Stern"
      style:left="{t.x}px"
      style:top="{t.y}px"
      style:width="{TARGET_SIZE}px"
      style:height="{TARGET_SIZE}px"
      style:background={COLOR[t.button]}
      onmousedown={(e) => press(e, t)}
      oncontextmenu={(e) => e.preventDefault()}
    >
      <img src={img('2B50')} alt="" />
    </button>
  {/each}

  {#if kind === 'wheel'}
    <div class="track" style:top="{stepY(0) - 40}px" style:height="{(TRACK_STEPS - 1) * STEP + 80}px"></div>
    <img class="goal" data-testid="goal" src={img('2B50')} alt="" style:top="{stepY(wheelGoal) - 55}px" />
    <div class="ball" data-testid="ball" style:top="{stepY(wheel.pos) - 40}px"></div>
  {/if}

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
  {#if offer}
    <NextLevelOffer onstay={() => { offer = false; next() }} onharder={() => api.goLevel(level + 1)} />
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; user-select: none; }
  .mouse { position: absolute; left: 700px; top: 150px; width: 200px; height: 280px; }
  .btn { transition: transform 0.2s; transform-origin: 50px 34px; }
  .btn.glow { animation: pulse 0.7s ease-in-out infinite; stroke: #333; stroke-width: 4; }
  .wheelpic.spin { animation: pulse 1.2s ease-in-out infinite; transform-origin: 50px 34px; }
  .target { position: absolute; border-radius: 50%; display: grid; place-items: center; box-shadow: 0 10px 0 rgba(0, 0, 0, 0.18); padding: 0; }
  .target img { width: 90px; height: 90px; pointer-events: none; }
  .track { position: absolute; left: 1000px; width: 100px; border-radius: 50px; background: var(--brand-soft); }
  .goal { position: absolute; left: 1005px; width: 90px; height: 110px; object-fit: contain; }
  .ball { position: absolute; left: 1010px; width: 80px; height: 80px; border-radius: 50%; background: var(--brand); box-shadow: 0 6px 0 rgba(0, 0, 0, 0.25); transition: top 0.25s; }
  @keyframes pulse { 50% { transform: scale(1.1); } }
</style>
