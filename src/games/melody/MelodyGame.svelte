<script lang="ts">
  import type { GameApi } from '../types'
  import Acid from '../acid/Acid.svelte'
  import Lengths from '../lengths/Lengths.svelte'
  import Melody from './Melody.svelte'

  /** The melody maker and its sub-games: levels 1 to 3 are the melody grid, level 4 draws notes of any length, level 5 is the bass machine. */
  let { level, api }: { level: number; api: GameApi } = $props()

  // All levels share the one saved state of the game: the sub-games keep theirs under their own level key, the melody grid at the top.
  type Slot = Record<string, unknown>
  const scoped: GameApi = {
    ...api,
    loadState: <T,>() => (api.loadState<Slot>() as Slot | undefined)?.[`l${level}`] as T | undefined,
    saveState: <T,>(s: T) => api.saveState<Slot>({ ...(api.loadState<Slot>() ?? {}), [`l${level}`]: s }),
  }
</script>

{#if level === 4}
  <Lengths {level} api={scoped} />
{:else if level === 5}
  <Acid {level} api={scoped} />
{:else}
  <Melody {level} {api} />
{/if}
