<script lang="ts">
  import { icon } from '../../core/img'

  /** A glowing hand that shows whose turn it is. */
  let { x, y, on }: { x: number; y: number; on: boolean } = $props()
</script>

{#if on}<img class="hand" src={icon('270B')} alt="" style:left="{x}px" style:top="{y}px" data-testid="turn-hand" />{/if}

<style>
  .hand { position: absolute; width: 90px; height: 90px; pointer-events: none; filter: drop-shadow(0 0 14px #ffd84a) drop-shadow(0 0 6px #ffd84a); animation: pulse 0.9s ease-in-out infinite; }
  @keyframes pulse { 50% { transform: scale(1.15); } }
</style>
