<script lang="ts">
  import type { Snippet } from 'svelte'
  import { CLEF_BOUNDS, CLEF_PATH } from './clef'
  import { STAVE, needsLedger, noteY } from './logic'

  /** One staff space (`STAVE.step * 2`, the distance between two lines) is 250 font units. */
  const CLEF_SCALE = (STAVE.step * 2) / 250

  /** A treble clef stave with notes. `halo`: a pulsing ring behind the note, `faded`: already played. */
  export interface StaveNote { x: number; d: number; color: string; halo?: boolean; faded?: boolean }
  let { notes, children }: { notes: StaveNote[]; children?: Snippet } = $props()
  const stemDown = (d: number) => noteY(d) < STAVE.bottom - 2 * STAVE.step * 2
</script>

<svg class="stave" viewBox="0 0 1600 1000" aria-hidden="true">
  {#each [0, 1, 2, 3, 4] as i}<line x1={STAVE.left} x2={STAVE.right} y1={STAVE.bottom - i * STAVE.step * 2} y2={STAVE.bottom - i * STAVE.step * 2} stroke="#333" stroke-width="4" />{/each}
  <line x1={STAVE.left} x2={STAVE.left} y1={STAVE.bottom - 160} y2={STAVE.bottom} stroke="#333" stroke-width="6" />
  <!-- treble clef: a font outline, its origin sits on the G line (the second line from the bottom); a staff space is 250 font units -->
  <path d={CLEF_PATH} transform="translate({STAVE.left + 28 - CLEF_BOUNDS.x * CLEF_SCALE} {STAVE.bottom - 2 * STAVE.step * 1}) scale({CLEF_SCALE} {-CLEF_SCALE})" fill="#333" />
  {#each notes as n, i (i)}
    <g opacity={n.faded ? 0.45 : 1}>
      {#if n.halo}<circle cx={n.x} cy={noteY(n.d)} r="46" fill="#ffd84a" opacity="0.8" class="pulse" />{/if}
      {#if needsLedger(n.d)}<line x1={n.x - 40} x2={n.x + 40} y1={noteY(n.d)} y2={noteY(n.d)} stroke="#333" stroke-width="5" />{/if}
      {#if stemDown(n.d)}
        <line x1={n.x - 25} x2={n.x - 25} y1={noteY(n.d)} y2={noteY(n.d) + 110} stroke="#333" stroke-width="6" />
      {:else}
        <line x1={n.x + 25} x2={n.x + 25} y1={noteY(n.d)} y2={noteY(n.d) - 110} stroke="#333" stroke-width="6" />
      {/if}
      <ellipse cx={n.x} cy={noteY(n.d)} rx="28" ry="20" transform="rotate(-20 {n.x} {noteY(n.d)})" fill={n.color} stroke="#333" stroke-width="5" />
    </g>
  {/each}
  {@render children?.()}
</svg>

<style>
  .stave { position: absolute; inset: 0; width: 1600px; height: 1000px; pointer-events: none; }
  :global(.pulse) { animation: halo 0.9s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
  @keyframes halo { 50% { transform: scale(1.18); } }
</style>
