<script lang="ts">
  import type { Snippet } from 'svelte'
  import { t } from '../core/i18n/i18n'
  import BackButton from './BackButton.svelte'
  import HoldLock from './HoldLock.svelte'

  let { children }: { children: Snippet } = $props()
  let unlocked = $state(false)
</script>

{#if unlocked}
  {@render children()}
{:else}
  <BackButton to={{ name: 'home' }} />
  <main>
    <HoldLock onunlock={() => (unlocked = true)} />
    <p>{t('parent.hold')}</p>
  </main>
{/if}

<style>
  main { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 40px; }
  p { font-size: 40px; margin: 0; }
</style>
