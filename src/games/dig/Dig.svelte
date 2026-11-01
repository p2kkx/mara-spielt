<script lang="ts">
  import type { GameApi } from '../types'
  import DigMaze from './DigMaze.svelte'
  import Snake from './Snake.svelte'
  import { LEVEL_KINDS } from './logic'

  let { level, api }: { level: number; api: GameApi } = $props()
  const kind = LEVEL_KINDS[level - 1]
</script>

{#if kind === 'maze'}
  <DigMaze {level} {api} />
{:else}
  <Snake {level} {api} auto={kind === 'snake-auto'} />
{/if}
