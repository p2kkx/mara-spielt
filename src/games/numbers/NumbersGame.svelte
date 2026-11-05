<script lang="ts">
  import type { GameApi } from '../types'
  import Numbers from './Numbers.svelte'
  import SixNine from './SixNine.svelte'

  /** Levels 1 to 4: digits on the keyboard. From level 5: telling 6 and 9 apart by tapping (its own levels 1 to 3). */
  let { level, api }: { level: number; api: GameApi } = $props()
  const SIX_NINE_FROM = 5
  const sixNineApi: GameApi = $derived({ ...api, goLevel: (l) => api.goLevel(l + SIX_NINE_FROM - 1) })
</script>

{#if level < SIX_NINE_FROM}<Numbers {level} {api} />{:else}<SixNine level={level - SIX_NINE_FROM + 1} api={sixNineApi} />{/if}
