<script lang="ts">
  import { speakOn } from '../../app/speakOn'
  import { NOTE_COLORS, noteName } from '../shared/music'

  /** Eight coloured keys C to C. `lit`: the key that sounds; `glowName`: keys with this note name glow; `shake`: a key that was wrong. */
  let { onpress, lit = null, glowName = null, shake = null, speak = true }: { onpress: (degree: number) => void; lit?: number | null; glowName?: string | null; shake?: number | null; speak?: boolean } = $props()
  const KEYS = [0, 1, 2, 3, 4, 5, 6, 7]
  const keyX = (i: number) => 200 + i * 150
  /** Hovering a key says its name, unless the game is meant to be silent. */
  const say = (node: HTMLElement, keys: string[]) => (speak ? speakOn(node, keys) : undefined)
</script>

<div class="piano">
  {#each KEYS as d (d)}
    <button
      class="key"
      class:lit={lit === d}
      class:glow={glowName === noteName(d)}
      class:shake={shake === d}
      style:left="{keyX(d)}px"
      style:background={NOTE_COLORS[noteName(d)]}
      data-testid="key-{d}"
      aria-label={noteName(d)}
      use:say={[`notes.say.${noteName(d)}`]}
      onclick={() => onpress(d)}
    >{noteName(d)}</button>
  {/each}
</div>

<style>
  .piano { position: absolute; inset: 0; pointer-events: none; }
  .key { position: absolute; top: 700px; width: 144px; height: 230px; border-radius: 0 0 28px 28px; color: #fff; font-size: 72px; font-weight: 700; text-shadow: 0 3px 0 rgba(0, 0, 0, 0.3); box-shadow: inset 0 -14px 0 rgba(0, 0, 0, 0.18), 0 6px 0 rgba(0, 0, 0, 0.15); display: grid; align-items: end; justify-items: center; padding-bottom: 20px; pointer-events: auto; }
  .key:active { transform: translateY(6px); }
  .key.lit { filter: brightness(1.25) saturate(1.2); transform: translateY(6px); }
  .key.glow { animation: pulse 0.8s ease-in-out infinite; outline: 10px solid #ffe38a; z-index: 1; }
  .key.shake { animation: shake 0.35s; }
  @keyframes pulse { 50% { transform: scale(1.06); } }
  @keyframes shake { 25% { translate: -10px 0; } 75% { translate: 10px 0; } }
</style>
