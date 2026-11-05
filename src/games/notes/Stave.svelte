<script lang="ts">
  import type { Snippet } from 'svelte'
  import { STAVE, needsLedger, noteY } from './logic'

  /** A treble clef stave with notes. `halo`: a pulsing ring behind the note, `faded`: already played. */
  export interface StaveNote { x: number; d: number; color: string; halo?: boolean; faded?: boolean }
  let { notes, children }: { notes: StaveNote[]; children?: Snippet } = $props()
  const stemDown = (d: number) => noteY(d) < STAVE.bottom - 2 * STAVE.step * 2
</script>

<svg class="stave" viewBox="0 0 1600 1000" aria-hidden="true">
  {#each [0, 1, 2, 3, 4] as i}<line x1={STAVE.left} x2={STAVE.right} y1={STAVE.bottom - i * STAVE.step * 2} y2={STAVE.bottom - i * STAVE.step * 2} stroke="#333" stroke-width="4" />{/each}
  <line x1={STAVE.left} x2={STAVE.left} y1={STAVE.bottom - 160} y2={STAVE.bottom} stroke="#333" stroke-width="6" />
  <!-- treble clef, drawn as a path: it curls around the G line -->
  <g transform="translate(290 {STAVE.bottom - 205}) scale(1.35)" fill="none" stroke="#333" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M32 112 C 16 98 14 78 32 70 C 50 64 58 84 44 96 C 34 104 20 98 22 86" transform="translate(-4 4)" />
    <path d="M36 4 C 50 18 46 44 36 66 C 30 80 32 110 32 140 C 32 158 12 160 10 146 C 10 136 24 134 26 146" />
  </g>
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
