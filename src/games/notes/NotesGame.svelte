<script lang="ts">
  import type { GameApi } from '../types'
  import Notes from './Notes.svelte'
  import Race from './Race.svelte'

  /** Levels 1 to 4: discover, find and play notes with the voice guiding. Level 5: the silent note race. */
  let { level, api }: { level: number; api: GameApi } = $props()
</script>

{#if level < 5}<Notes {level} {api} />{:else}<Race {api} />{/if}
