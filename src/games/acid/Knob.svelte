<script lang="ts">
  import { speakOn } from '../../app/speakOn'

  /** A rotary knob (0 to 1): drag up or down to turn it, or use the arrow keys. */
  let { value, label, speech, testid, color = '#e53935', onchange }: { value: number; label: string; speech: string; testid: string; color?: string; onchange: (v: number) => void } = $props()
  const clamp = (v: number) => Math.max(0, Math.min(1, v))
  let startY = 0
  let startV = 0
  let dragging = $state(false)

  function down(e: PointerEvent) {
    dragging = true
    startY = e.clientY
    startV = value
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  function move(e: PointerEvent) {
    if (!dragging) return
    const stage = (e.currentTarget as HTMLElement).closest('.stage')!.getBoundingClientRect()
    const k = stage.width / 1600
    onchange(clamp(startV + (startY - e.clientY) / k / 220))
  }
  const up = () => { dragging = false }
  function key(e: KeyboardEvent) {
    const d = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 0.05 : e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? -0.05 : 0
    if (d) { e.preventDefault(); onchange(clamp(value + d)) }
  }
</script>

<div class="knob" use:speakOn={[speech]}>
  <button
    type="button"
    class="dial"
    class:dragging
    style:--c={color}
    style:--a="{-135 + value * 270}deg"
    role="slider"
    aria-label={label}
    aria-valuemin="0"
    aria-valuemax="100"
    aria-valuenow={Math.round(value * 100)}
    data-testid={testid}
    onpointerdown={down}
    onpointermove={move}
    onpointerup={up}
    onpointercancel={up}
    onkeydown={key}
  ><i></i></button>
  <span>{label}</span>
</div>

<style>
  .knob { display: flex; flex-direction: column; align-items: center; gap: 6px; width: 150px; }
  .dial { position: relative; width: 104px; height: 104px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #5a5a66, #222230); border: 6px solid var(--c); box-shadow: 0 7px 0 rgba(0, 0, 0, 0.25); touch-action: none; padding: 0; }
  .dial i { position: absolute; left: 50%; top: 50%; width: 8px; height: 42px; margin-left: -4px; margin-top: -42px; border-radius: 4px; background: #fff; transform-origin: 50% 42px; transform: rotate(var(--a)); }
  .dial.dragging { box-shadow: 0 3px 0 rgba(0, 0, 0, 0.25); }
  span { font-size: 28px; font-weight: 600; color: var(--on-bg); }
</style>
