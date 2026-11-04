<script lang="ts">
  /** A 6 drawn as a circle with a curved stroke on top; the 9 is the same shape turned upside down. `glow` lights up the circle. */
  let { digit, glow = false }: { digit: 6 | 9; glow?: boolean } = $props()
</script>

<svg viewBox="0 0 100 160" class:nine={digit === 9} aria-hidden="true">
  <path class="stem" d="M76 22 C58 6 26 12 18 50 C14 70 14 90 18 104" />
  <circle class="loop" class:glow cx="50" cy="110" r="32" />
</svg>

<style>
  svg { width: 100%; height: 100%; overflow: visible; }
  .nine { transform: rotate(180deg); }
  path, circle { fill: none; stroke: currentColor; stroke-width: 15; stroke-linecap: round; }
  .loop.glow { stroke: #f5a000; animation: glow 0.7s ease-in-out 3; }
  @keyframes glow { 50% { stroke-width: 24; } }
</style>
