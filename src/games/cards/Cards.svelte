<script lang="ts">
  import type { GameApi } from '../types'
  import Colors from './Colors.svelte'
  import Snap from './Snap.svelte'

  let { level, api }: { level: number; api: GameApi } = $props()
</script>

<!-- Level 1: Schnapp. Level 2: colour and number cards. -->
{#if level === 1}<Snap {level} {api} />{:else}<Colors {level} {api} />{/if}
