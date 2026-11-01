<script lang="ts">
  import layout from '../../content/keyboard-layouts/de-qwertz.json'

  let { glow = null, flash = null }: { glow?: string | null; flash?: { key: string; kind: 'correct' | 'wrong' } | null } = $props()
</script>

<div class="keyboard" aria-hidden="true">
  {#each layout.rows as row, i}
    <div class="row" style:margin-left="{i * 36}px">
      {#each row as k}
        <div
          class="key"
          class:glow={glow === k}
          class:correct={flash?.key === k && flash.kind === 'correct'}
          class:wrong={flash?.key === k && flash.kind === 'wrong'}
          data-testid="key-{k}"
        >{k}</div>
      {/each}
    </div>
  {/each}
  <div class="row"><div class="key space"></div></div>
</div>

<style>
  .keyboard { position: absolute; left: 0; right: 0; bottom: 24px; display: flex; flex-direction: column; align-items: center; gap: 12px; }
  .row { display: flex; gap: 12px; }
  .key { width: 96px; height: 84px; border-radius: 20px; background: var(--card); color: var(--ink); box-shadow: 0 6px 0 var(--brand-soft); display: grid; place-items: center; font-size: 44px; font-weight: 600; transition: background 0.15s; }
  .space { width: 640px; }
  .glow { background: #ffd84a; animation: pulse 0.8s ease-in-out infinite; }
  .correct { background: #7ee08a; }
  .wrong { background: var(--brand-soft); transform: translateY(4px); }
  @keyframes pulse { 50% { transform: scale(1.12); } }
</style>
