<script lang="ts">
  let { glow = null, flash = null }: { glow?: string | null; flash?: { key: string; kind: 'correct' | 'wrong' } | null } = $props()
  const ROW = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']
</script>

<div class="row" aria-hidden="true">
  {#each ROW as k}
    <div
      class="key"
      class:glow={glow === k}
      class:correct={flash?.key === k && flash.kind === 'correct'}
      class:wrong={flash?.key === k && flash.kind === 'wrong'}
      data-testid="key-{k}"
    >{k}</div>
  {/each}
</div>

<style>
  .row { position: absolute; left: 0; right: 0; bottom: 70px; display: flex; justify-content: center; gap: 14px; }
  .key { width: 120px; height: 110px; border-radius: 24px; background: var(--card); color: var(--ink); box-shadow: 0 7px 0 var(--brand-soft); display: grid; place-items: center; font-size: 60px; font-weight: 600; transition: background 0.15s; }
  .glow { background: #ffd84a; animation: pulse 0.8s ease-in-out infinite; }
  .correct { background: #7ee08a; }
  .wrong { background: var(--brand-soft); transform: translateY(4px); }
  @keyframes pulse { 50% { transform: scale(1.12); } }
</style>
