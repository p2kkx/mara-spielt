<script lang="ts">
  import { onMount } from 'svelte'
  import { t } from '../core/i18n/i18n'
  import HoldLock from './HoldLock.svelte'
  import { clockLabel, pauseEndLabel } from './playTimer'
  import { play, remainingMs, resetTimer, tick } from './playTimer.svelte'
  import { app, img } from './state.svelte'

  const WARN_SHOWN_MS = 5000

  /** Small corner display for the parents: only where play time counts. */
  const left = $derived((play.s, play.phase, ['home', 'levels', 'game'].includes(app.route.name) ? remainingMs() : null))
  const until = $derived(app.save.pauseUntil)
  const end = $derived(until === undefined ? null : pauseEndLabel(until, Date.now()))

  // The hourglass only flashes up for a moment each time the warning or the grace time starts.
  let showWarn = $state(false)
  $effect(() => {
    if (play.phase !== 'warning' && play.phase !== 'grace') { showWarn = false; return }
    showWarn = true
    const id = setTimeout(() => { showWarn = false }, WARN_SHOWN_MS)
    return () => clearTimeout(id)
  })

  onMount(() => {
    let last = Date.now()
    const id = setInterval(() => {
      const now = Date.now()
      // A hidden tab does not count as play time.
      if (!document.hidden) tick(Math.min(now - last, 2000))
      last = now
    }, 1000)
    // While the pause screen is up, no key may reach a game.
    const block = (e: KeyboardEvent) => { if (play.phase === 'over') { e.stopImmediatePropagation(); e.preventDefault() } }
    window.addEventListener('keydown', block, { capture: true })
    return () => { clearInterval(id); window.removeEventListener('keydown', block, { capture: true }) }
  })
</script>

{#if left !== null}
  <div class="left" data-testid="time-left" class:low={play.phase !== 'playing'} aria-hidden="true"><img src={img('23F3')} alt="" />{clockLabel(left)}</div>
{/if}

{#if showWarn}
  <div class="warn" data-testid="timer-warning" aria-hidden="true"><img src={img('23F3')} alt="" /></div>
{/if}

{#if play.phase === 'over'}
  <div class="pause" data-testid="pause">
    <img class="moon" src={img('1F319')} alt="" />
    {#if end}
      <p class="until" data-testid="pause-until">{t(end.tomorrow ? 'timer.pause.untilTomorrow' : 'timer.pause.until', { time: end.time })}</p>
    {/if}
    <HoldLock testid="pause-lock" label={t('timer.pause.hold')} onunlock={resetTimer} />
    <p>{t('timer.pause.hold')}</p>
  </div>
{/if}

<style>
  .left { position: absolute; left: 24px; bottom: 20px; z-index: 30; display: flex; align-items: center; gap: 6px; padding: 4px 14px 4px 8px; border-radius: 30px; background: var(--card); color: var(--ink); font-size: 28px; font-weight: 600; opacity: 0.75; pointer-events: none; font-variant-numeric: tabular-nums; }
  .left img { width: 32px; height: 32px; }
  .left.low { opacity: 1; border: 3px solid var(--brand); }
  .warn { position: absolute; right: 37px; top: 180px; z-index: 40; width: 110px; height: 110px; border-radius: 50%; background: var(--card); color: var(--ink); border: 6px solid var(--brand); display: grid; place-items: center; animation: wobble 1.4s ease-in-out infinite; pointer-events: none; }
  .warn img { width: 70px; height: 70px; }
  .pause { position: absolute; inset: 0; z-index: 90; background: var(--brand-soft); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 30px; }
  .moon { width: 260px; height: 260px; }
  p { font-size: 40px; margin: 0; }
  .until { font-size: 56px; font-weight: 600; }
  @keyframes wobble { 25% { transform: rotate(-10deg); } 75% { transform: rotate(10deg); } }
</style>
