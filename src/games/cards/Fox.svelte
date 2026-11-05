<script lang="ts">
  import { img } from '../../core/img'

  /** The friendly opponent. `hand` shows a glowing hand next to the player whose turn it is. */
  let { x, y, size = 150, bounce = false }: { x: number; y: number; size?: number; bounce?: boolean } = $props()
</script>

<img class="fox" class:bounce src={img('1F98A')} alt="" style:left="{x}px" style:top="{y}px" style:width="{size}px" style:height="{size}px" data-testid="fox" />

<style>
  .fox { position: absolute; pointer-events: none; }
  .bounce { animation: hop 0.5s ease-in-out 2; }
  @keyframes hop { 50% { transform: translateY(-24px); } }
</style>
