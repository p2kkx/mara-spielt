<script lang="ts">
  import { onMount } from 'svelte'
  import { t } from '../core/i18n/i18n'
  import HoldLock from './HoldLock.svelte'
  import { app } from './state.svelte'

  /** Small exit button for full screen, bottom right, only on the very first page (the start screen, where there is no way back); like every parent control it needs a 3 second hold. */
  let full = $state(!!document.fullscreenElement)
  onMount(() => {
    const sync = () => { full = !!document.fullscreenElement }
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  })
</script>

{#if full && app.route.name === 'start'}
  <div class="exit">
    <HoldLock small symbol="FULLSCREEN-EXIT" testid="fullscreen-exit" label={t('fullscreen.exit')} onunlock={() => void document.exitFullscreen?.()} />
  </div>
{/if}

<style>
  .exit { position: absolute; right: 30px; bottom: 26px; z-index: 30; opacity: 0.8; }
</style>
