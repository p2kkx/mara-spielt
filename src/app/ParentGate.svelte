<script lang="ts">
  import type { Snippet } from 'svelte'
  import { t } from '../core/i18n/i18n'
  import BackButton from './BackButton.svelte'
  import HoldLock from './HoldLock.svelte'
  import { takeParentEntry } from './state.svelte'
  import type { Route } from './router'

  let { children }: { children: Snippet<[Route]> } = $props()
  const entry = takeParentEntry()
  let unlocked = $state(entry.opened)
</script>

{#if unlocked}
  {@render children(entry.back)}
{:else}
  <BackButton to={entry.back} />
  <main>
    <HoldLock onunlock={() => (unlocked = true)} />
    <p>{t('parent.hold')}</p>
  </main>
{/if}

<style>
  main { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 40px; }
  p { font-size: 40px; margin: 0; }
</style>
