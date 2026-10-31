<script lang="ts">
  import { loadLocale } from './core/i18n/i18n'
  import SoundCheck from './app/SoundCheck.svelte'

  const ready = loadLocale('de')
</script>

{#await ready then}
  {#if location.hash.startsWith('#/dev/sounds')}
    <SoundCheck />
  {:else}
    <main><h1>Mara spielt</h1></main>
  {/if}
{/await}
