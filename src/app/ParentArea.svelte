<script lang="ts">
  import { t } from '../core/i18n/i18n'
  import { removeProfile } from '../core/storage/storage'
  import type { DarkMode } from '../core/storage/schema'
  import { MAX_FEEDBACK, feedbackWay, mailtoLink, postFeedback } from '../core/feedback'
  import { statsAvailable } from '../core/stats'
  import BackButton from './BackButton.svelte'
  import type { Route } from './router'
  import { MINUTE_CHOICES, PAUSE_CHOICES } from './playTimer'
  import { autoFullscreenOn, setAutoFullscreen } from './autoFullscreen'
  import KeyPad from './KeyPad.svelte'
  import { clearPin, hasPin, setPin } from './pin.svelte'
  import { lockNow, setPauseMinutes, setPlayMinutes } from './playTimer.svelte'
  import { acceptConsent, app, go, icon, revokeConsentAndDelete, store } from './state.svelte'

  let { back }: { back: Route } = $props()

  let message = $state('')

  function exportData() {
    const blob = new Blob([store.exportJson()], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `mara-spielt-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  async function importData(e: Event) {
    const input = e.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return
    const res = store.importJson(await file.text())
    message = res.ok
      ? t('parent.import.ok') + (app.consent === 'granted' ? '' : ' ' + t('parent.import.not_saved'))
      : t(`parent.import.${res.reason}`)
    input.value = ''
  }

  function rename(id: string, name: string) {
    store.update((s) => {
      const p = s.profiles.find((x) => x.id === id)
      if (p) p.name = name
    })
  }

  function remove(id: string) {
    if (confirm(t('parent.delete_confirm'))) removeProfile(store, id)
  }

  // A choice here counts for every player, so the players' own choices (made when they were created) are cleared.
  const setTheme = (theme: 'pink' | 'blue') => store.update((s) => { s.settings.theme = theme; for (const p of s.profiles) delete p.theme })
  const setDark = (dark: DarkMode) => store.update((s) => { s.settings.dark = dark })
  const dark = $derived(app.save.settings.dark ?? 'on')

  // Usage numbers and feedback exist only when the site was built with an address for them.
  const statsOn = statsAvailable(import.meta.env.VITE_STATS_URL)
  const fbWay = feedbackWay({ url: import.meta.env.VITE_FEEDBACK_URL, email: import.meta.env.VITE_FEEDBACK_EMAIL })
  let fbText = $state('')
  let fbState = $state<'idle' | 'sending' | 'sent' | 'failed'>('idle')
  async function sendFeedback() {
    if (!fbText.trim() || fbState === 'sending') return
    if (fbWay === 'mail') {
      location.href = mailtoLink(import.meta.env.VITE_FEEDBACK_EMAIL!, fbText, __APP_VERSION__)
      return
    }
    fbState = 'sending'
    const ok = await postFeedback(import.meta.env.VITE_FEEDBACK_URL!, fbText, { locale: app.save.settings.locale, version: __APP_VERSION__ })
    fbState = ok ? 'sent' : 'failed'
    if (ok) fbText = ''
  }
  let autoFull = $state(autoFullscreenOn())
  // setting a PIN: enter it twice
  let pinStep = $state<'idle' | 'new' | 'confirm'>('idle')
  let pinFirst = ''
  let pinMessage = $state('')
  function pinEntered(code: string) {
    if (pinStep === 'new') {
      if (code.length < 4) { pinMessage = t('parent.pin.short'); return }
      pinFirst = code
      pinMessage = ''
      pinStep = 'confirm'
    } else if (code === pinFirst) {
      setPin(code)
      pinStep = 'idle'
      pinMessage = t('parent.pin.saved')
    } else {
      pinMessage = t('parent.pin.mismatch')
      pinStep = 'new'
    }
  }
</script>

<BackButton to={back} />
<main data-testid="parent-area">
  <h1>{t('parent.title')}</h1>

  <section>
    <h2>{t('parent.theme')}</h2>
    <button data-testid="theme-pink" class:active={app.save.settings.theme === 'pink'} onclick={() => setTheme('pink')}>{t('parent.theme.pink')}</button>
    <button data-testid="theme-blue" class:active={app.save.settings.theme === 'blue'} onclick={() => setTheme('blue')}>{t('parent.theme.blue')}</button>
  </section>

  <section>
    <h2>{t('parent.dark')}</h2>
    {#each ['off', 'on', 'system'] as const as mode (mode)}
      <button data-testid="dark-{mode}" class:active={dark === mode} onclick={() => setDark(mode)}>{t(`parent.dark.${mode}`)}</button>
    {/each}
  </section>

  <section>
    <h2>{t('parent.icons')}</h2>
    {#each ['new', 'old'] as const as set (set)}
      <button data-testid="icons-{set}" class:active={(app.save.settings.iconSet ?? 'new') === set} onclick={() => store.update((s) => { s.settings.iconSet = set; for (const p of s.profiles) delete p.iconSet })}>{t(`parent.icons.${set}`)}</button>
    {/each}
  </section>

  <section data-testid="pin-section">
    <h2>{t('parent.pin')}</h2>
    {#if pinStep === 'idle'}
      <p data-testid="pin-state">{hasPin() ? t('parent.pin.on') : t('parent.pin.off')}</p>
      <button data-testid="pin-set" onclick={() => { pinStep = 'new'; pinMessage = '' }}>{hasPin() ? t('parent.pin.change') : t('parent.pin.set')}</button>
      {#if hasPin()}<button data-testid="pin-remove" onclick={() => { clearPin(); pinMessage = '' }}>{t('parent.pin.remove')}</button>{/if}
      <p class="note">{t('parent.pin.hint')}</p>
    {:else}
      <p>{pinStep === 'new' ? t('parent.pin.new') : t('parent.pin.confirm')}</p>
      <KeyPad masked max={8} onsubmit={pinEntered} testid="pin-new" />
      <button onclick={() => { pinStep = 'idle'; pinMessage = '' }}>{t('timer.cancel')}</button>
    {/if}
    {#if pinMessage}<p role="status" data-testid="pin-message">{pinMessage}</p>{/if}
  </section>

  <section>
    <h2>{t('parent.sound')}</h2>
    <button onclick={() => store.update((s) => { s.settings.muted = !s.settings.muted })}>
      {app.save.settings.muted ? t('parent.sound.off') : t('parent.sound.on')}
    </button>
    <button onclick={() => document.documentElement.requestFullscreen?.()}>{t('parent.fullscreen')}</button>
    <button data-testid="auto-fullscreen" class:active={autoFull} onclick={() => { autoFull = !autoFull; setAutoFullscreen(autoFull) }}>
      {t('parent.fullscreen.auto')}: {autoFull ? t('parent.timer.on') : t('parent.timer.off')}
    </button>
  </section>

  <section>
    <h2>{t('parent.timer')}</h2>
    {#each MINUTE_CHOICES as n}
      <button data-testid="timer-{n}" class:active={(app.save.settings.playMinutes ?? 0) === n} onclick={() => setPlayMinutes(n)}>
        {n === 0 ? t('parent.timer.off') : t('parent.timer.minutes', { n: String(n) })}
      </button>
    {/each}
    <button data-testid="lock-now" onclick={lockNow}>{t('parent.lockNow')}</button>
    <p class="note">{t('parent.timer.hint')}</p>
  </section>

  <section>
    <h2>{t('parent.pause')}</h2>
    {#each PAUSE_CHOICES as n}
      <button data-testid="pause-{n}" class:active={(app.save.settings.pauseMinutes ?? 0) === n} onclick={() => setPauseMinutes(n)}>
        {n === 0 ? t('parent.timer.off') : n < 60 ? t('parent.timer.minutes', { n: String(n) }) : t('parent.pause.hours', { n: String(n / 60) })}
      </button>
    {/each}
    <p class="note">{t('parent.pause.hint')}</p>
  </section>

  <section>
    <h2>{t('parent.storage')}</h2>
    {#if app.consent === 'granted'}
      <p data-testid="storage-status">{t('parent.storage.granted')}</p>
      <button data-testid="revoke" onclick={revokeConsentAndDelete}>{t('parent.storage.revoke')}</button>
    {:else}
      <p data-testid="storage-status">{t('parent.storage.denied')}</p>
      <button data-testid="grant" onclick={acceptConsent}>{t('parent.storage.grant')}</button>
    {/if}
  </section>

  <section>
    <h2>{t('parent.profiles')}</h2>
    {#each app.save.profiles as p (p.id)}
      <div class="profile">
        <img src={icon(p.avatar)} alt="" />
        <input aria-label="Name" value={p.name} onchange={(e) => rename(p.id, e.currentTarget.value)} />
        <button data-testid="delete-{p.name}" onclick={() => remove(p.id)}>{t('parent.delete')}</button>
      </div>
    {/each}
    <button onclick={exportData} data-testid="export">{t('parent.export')}</button>
    <label class="file">{t('parent.import')}
      <input type="file" data-testid="import" accept=".json,application/json" onchange={importData} />
    </label>
    {#if message}<p role="status" data-testid="import-message">{message}</p>{/if}
  </section>

  {#if statsOn}
    <section data-testid="stats-section">
      <h2>{t('parent.stats')}</h2>
      <button data-testid="stats-toggle" class:active={app.save.settings.stats !== false} onclick={() => store.update((s) => { s.settings.stats = s.settings.stats === false })}>
        {app.save.settings.stats === false ? t('parent.stats.off') : t('parent.stats.on')}
      </button>
      <p class="note">{t('parent.stats.note')}</p>
    </section>
  {/if}

  {#if fbWay !== 'none'}
    <section data-testid="feedback-section">
      <h2>{t('parent.feedback')}</h2>
      <p class="note">{t('parent.feedback.note')}</p>
      <textarea data-testid="feedback-text" maxlength={MAX_FEEDBACK} rows="4" bind:value={fbText} oninput={() => { if (fbState !== 'sending') fbState = 'idle' }}></textarea>
      <div>
        <button data-testid="feedback-send" disabled={!fbText.trim() || fbState === 'sending'} onclick={sendFeedback}>{t(fbWay === 'mail' ? 'parent.feedback.mail' : 'parent.feedback.send')}</button>
        {#if fbState === 'sent'}<span role="status">{t('parent.feedback.sent')}</span>{/if}
        {#if fbState === 'failed'}<span role="status">{t('parent.feedback.failed')}</span>{/if}
      </div>
    </section>
  {/if}

</main>

<style>
  main { height: 100%; box-sizing: border-box; padding: 40px 80px 40px 200px; overflow-y: auto; font-size: 30px; }
  h1 { margin: 0 0 16px; color: var(--brand-text); font-size: 64px; }
  h2 { margin: 24px 0 8px; font-size: 34px; }
  section { margin-bottom: 8px; }
  /* black text on the pink buttons, also on the chosen one (white on pink was hard to read) */
  button, .file { color: #111; font-size: 28px; padding: 12px 28px; border-radius: 24px; background: var(--brand-soft); margin: 4px 12px 4px 0; display: inline-block; cursor: pointer; }
  button.active { background: var(--brand); color: #111; }
  .profile { display: flex; align-items: center; gap: 16px; }
  .profile img { width: 64px; height: 64px; }
  .profile input { font: inherit; font-size: 28px; padding: 8px 16px; border-radius: 16px; border: 3px solid var(--brand-soft); }
  .file input { display: none; }
  p { margin: 4px 0; }
  .note { font-size: 24px; opacity: 0.75; }
  textarea { font: inherit; font-size: 26px; width: 100%; max-width: 1100px; box-sizing: border-box; padding: 12px 16px; border-radius: 16px; border: 3px solid var(--brand-soft); background: var(--card); color: var(--ink); }
  button:disabled { opacity: 0.5; cursor: default; }
</style>
