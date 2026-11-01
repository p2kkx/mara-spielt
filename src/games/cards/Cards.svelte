<script lang="ts">
  import type { GameApi } from '../types'
  import Colors from './Colors.svelte'
  import Pairs from './Pairs.svelte'
  import Snap from './Snap.svelte'

  let { level, api }: { level: number; api: GameApi } = $props()
</script>

{#if level === 1}<Snap {level} {api} />{:else if level === 2}<Pairs {level} {api} />{:else}<Colors {level} {api} />{/if}
