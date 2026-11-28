<script lang="ts">
  import layout from '../../content/keyboard-layouts/de-qwertz.json'

  let { glow = null, flash = null }: { glow?: string | null; flash?: { key: string; kind: 'correct' | 'wrong' } | null } = $props()

  // A real keyboard: every key is one unit wide, the rows are pushed to the right by a fraction of a key (Q row 0, A row 1/4, Y row 3/4), so that
  // the keys of the rows below lie between those above (B between G and H). The space bar starts under the C and ends under the M.
  const GAP = 12
  const PITCH = 96 + GAP
  const WIDTH = Math.max(...layout.rows.map((r, i) => (layout.offsets[i] + r.length) * PITCH)) - GAP
</script>

<div class="keyboard" aria-hidden="true" style:width="{WIDTH}px">
  {#each layout.rows as row, i}
    <div class="row" style:margin-left="{layout.offsets[i] * PITCH}px">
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
  <div class="row" style:margin-left="{layout.space.offset * PITCH}px"><div class="key space" style:width="{layout.space.width * PITCH - GAP}px"></div></div>
</div>

<style>
  .keyboard { position: absolute; left: 0; right: 0; margin: 0 auto; bottom: 24px; display: flex; flex-direction: column; align-items: flex-start; gap: 12px; }
  .row { display: flex; gap: 12px; }
  .key { width: 96px; height: 84px; border-radius: 20px; background: var(--card); color: var(--ink); box-shadow: 0 6px 0 var(--brand-soft); display: grid; place-items: center; font-size: 44px; font-weight: 600; transition: background 0.15s; }
  .glow { background: #ffd84a; animation: pulse 0.8s ease-in-out infinite; }
  .correct { background: #7ee08a; }
  .wrong { background: var(--brand-soft); transform: translateY(4px); }
  @keyframes pulse { 50% { transform: scale(1.12); } }
</style>
