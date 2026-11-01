<script lang="ts">
  import type { Snippet } from 'svelte'
  import { fitScale, STAGE_H, STAGE_W } from './fit'

  let { children }: { children: Snippet } = $props()
  let w = $state(window.innerWidth)
  let h = $state(window.innerHeight)
  const fit = $derived(fitScale(w, h))
</script>

<svelte:window bind:innerWidth={w} bind:innerHeight={h} />

<div class="viewport">
  <div
    class="stage"
    style:width="{STAGE_W}px"
    style:height="{STAGE_H}px"
    style:transform="translate({fit.offsetX}px, {fit.offsetY}px) scale({fit.scale})"
  >
    {@render children()}
  </div>
</div>

<style>
  .viewport {
    position: fixed;
    inset: 0;
    overflow: hidden;
    background: var(--frame, var(--brand-soft, #ffd6e8));
  }
  .stage {
    position: absolute;
    top: 0;
    left: 0;
    transform-origin: 0 0;
    background: var(--bg, #fff);
    color: var(--on-bg);
    overflow: hidden;
  }
</style>
