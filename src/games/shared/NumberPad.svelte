<script lang="ts">
  import { speakOn } from '../../app/speakOn'

  /** Big number tiles. Hover speaks the number; digit keys 0-9 answer too (10 only by tile). */
  let { values, onpick, glow = null, disabled = false, bottom = 40 }: { values: number[]; onpick: (n: number) => void; glow?: number | null; disabled?: boolean; bottom?: number } = $props()
  const size = $derived(Math.min(150, Math.floor((1500 - 14 * (values.length - 1)) / values.length)))

  function key(e: KeyboardEvent) {
    if (disabled || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !/^\d$/.test(e.key)) return
    const n = Number(e.key)
    if (values.includes(n)) onpick(n)
  }
</script>

<svelte:window onkeydown={key} />
<div class="pad" style:bottom="{bottom}px">
  {#each values as n (n)}
    <button
      class:glow={glow === n}
      style:width="{size}px"
      style:height="{Math.min(size, 120)}px"
      style:font-size="{Math.round(Math.min(size, 120) * 0.55)}px"
      data-testid="pad-{n}"
      {disabled}
      use:speakOn={[`numwin.${n}`]}
      onclick={() => onpick(n)}
    >{n}</button>
  {/each}
</div>

<style>
  .pad { position: absolute; left: 0; right: 0; display: flex; justify-content: center; gap: 14px; }
  button { border-radius: 26px; background: var(--card); color: var(--brand-ink); font-weight: 700; box-shadow: 0 7px 0 var(--brand-soft); display: grid; place-items: center; }
  button.glow { background: #ffd84a; animation: pulse 0.8s ease-in-out infinite; }
  button:active { transform: translateY(4px); box-shadow: none; }
  @keyframes pulse { 50% { transform: scale(1.1); } }
</style>
