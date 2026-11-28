<script lang="ts">
  import type { Snippet } from 'svelte'
  import { t } from '../core/i18n/i18n'
  import BackButton from './BackButton.svelte'
  import ParentLock from './ParentLock.svelte'
  import { hasPin } from './pin.svelte'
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
    <ParentLock onunlock={() => (unlocked = true)} />
    {#if !hasPin()}<p>{t('parent.hold')}</p>{/if}
  </main>
{/if}

<style>
  main { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 40px; }
  p { font-size: 40px; margin: 0; }
</style>
