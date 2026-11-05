<script lang="ts">
  import type { GameApi } from '../types'
  import Snake from './Snake.svelte'

  /** Level 1: one step per key press. Level 2: the snake creeps by itself. */
  let { level, api }: { level: number; api: GameApi } = $props()
</script>

<Snake {level} {api} auto={level === 2} />
