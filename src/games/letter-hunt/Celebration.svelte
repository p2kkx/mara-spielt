<script lang="ts">
  import { img } from '../../core/img'

  const stars = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2
    return { x: Math.cos(a) * (350 + (i % 3) * 120), y: Math.sin(a) * (260 + (i % 2) * 90), delay: (i % 4) * 40 }
  })
</script>

<div class="burst" aria-hidden="true">
  {#each stars as s}
    <img src={img('2B50')} alt="" style="--x:{s.x}px; --y:{s.y}px; animation-delay:{s.delay}ms" />
  {/each}
</div>

<style>
  .burst { position: absolute; left: 800px; top: 330px; pointer-events: none; }
  img { position: absolute; width: 90px; height: 90px; margin: -45px; animation: fly 1.2s ease-out forwards; opacity: 0; }
  @keyframes fly { 0% { transform: translate(0, 0) scale(0.2); opacity: 1; } 100% { transform: translate(var(--x), var(--y)) scale(1.1) rotate(200deg); opacity: 0; } }
</style>
