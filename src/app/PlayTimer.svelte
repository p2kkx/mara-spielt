<script lang="ts">
  import { onMount } from 'svelte'
  import { t } from '../core/i18n/i18n'
  import ParentLock from './ParentLock.svelte'
  import { hasPin } from './pin.svelte'
  import { MINUTE_CHOICES, clockLabel, pauseEndLabel } from './playTimer'
  import { play, remainingMs, resetTimer, switchOff, switchOn, switchedOff, tick } from './playTimer.svelte'
  import { app, icon } from './state.svelte'

  const WARN_SHOWN_MS = 5000

  /** Small corner display for the parents: only where play time counts. */
  const counts = $derived(['home', 'levels', 'game'].includes(app.route.name))
  const left = $derived((play.s, play.phase, counts ? remainingMs() : null))
  /** Switched off with the clock: a small "off" chip stays, so that a parent can switch it on again. */
  const off = $derived(counts && left === null && play.phase !== 'over' && (app.save.settings.playMinutes ?? 0) === 0 && switchedOff.minutes > 0)
  let panel = $state<'lock' | 'menu' | null>(null)
  const openPanel = () => { panel = off ? 'menu' : 'lock' }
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

{#if left !== null || off}
  <button class="left" data-testid="time-left" class:low={play.phase !== 'playing'} class:off aria-label={t('timer.corner')} onclick={openPanel}>
    <img src={icon('23F3')} alt="" />{left !== null ? clockLabel(left) : t('parent.timer.off')}
  </button>
{/if}

{#if panel === 'lock'}
  <div class="pause panel" data-testid="timer-panel">
    <ParentLock testid="timer-off-lock" label={t('timer.off.hold')} onunlock={() => { switchOff(); panel = null }} />
    {#if !hasPin()}<p>{t('timer.off.hold')}</p>{/if}
    <button class="cancel" data-testid="timer-cancel" onclick={() => (panel = null)}>{t('timer.cancel')}</button>
  </div>
{:else if panel === 'menu'}
  <div class="pause panel" data-testid="timer-menu">
    <p>{t('timer.menu.title')}</p>
    <div class="choices">
      {#each MINUTE_CHOICES.filter((n) => n > 0) as n}
        <button data-testid="timer-choice-{n}" onclick={() => { switchOn(n); panel = null }}>{t('parent.timer.minutes', { n: String(n) })}</button>
      {/each}
    </div>
    <button class="cancel" data-testid="timer-menu-cancel" onclick={() => (panel = null)}>{t('timer.cancel')}</button>
  </div>
{/if}

{#if showWarn}
  <div class="warn" data-testid="timer-warning" aria-hidden="true"><img src={icon('23F3')} alt="" /></div>
{/if}

{#if play.phase === 'over'}
  <div class="pause" data-testid="pause">
    <img class="moon" class:small={hasPin()} src={icon('1F319')} alt="" />
    {#if end}
      <p class="until" data-testid="pause-until">{t(end.tomorrow ? 'timer.pause.untilTomorrow' : 'timer.pause.until', { time: end.time })}</p>
    {/if}
    <ParentLock testid="pause-lock" label={t('timer.pause.hold')} onunlock={resetTimer} />
    {#if !hasPin()}<p>{t('timer.pause.hold')}</p>{/if}
  </div>
{/if}

<style>
  .left { position: absolute; left: 24px; bottom: 20px; z-index: 30; display: flex; align-items: center; gap: 6px; padding: 4px 14px 4px 8px; border-radius: 30px; background: var(--card); color: var(--ink); font-size: 28px; font-weight: 600; opacity: 0.75; font-variant-numeric: tabular-nums; border: 0; cursor: pointer; }
  .left img { width: 32px; height: 32px; }
  .left.low { opacity: 1; border: 3px solid var(--brand); }
  .warn { position: absolute; right: 37px; top: 180px; z-index: 40; width: 110px; height: 110px; border-radius: 50%; background: var(--card); color: var(--ink); border: 6px solid var(--brand); display: grid; place-items: center; animation: wobble 1.4s ease-in-out infinite; pointer-events: none; }
  .warn img { width: 70px; height: 70px; }
  .pause { position: absolute; inset: 0; z-index: 90; background: var(--brand-soft); color: #111; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 30px; }
  .panel { z-index: 95; }
  .choices { display: grid; grid-template-columns: repeat(3, 220px); gap: 24px; }
  .choices button, .cancel { font-size: 44px; padding: 22px 0; border-radius: 28px; background: var(--card); color: #111; box-shadow: 0 8px 0 var(--brand); }
  .cancel { padding: 22px 60px; background: var(--brand-soft); }
  .moon { width: 260px; height: 260px; }
  .moon.small { width: 110px; height: 110px; }
  p { font-size: 40px; margin: 0; color: #111; }
  .until { font-size: 56px; font-weight: 600; }
  @keyframes wobble { 25% { transform: rotate(-10deg); } 75% { transform: rotate(10deg); } }
</style>
