<script lang="ts">
  /** A number pad for PINs and answers: digits show as dots when `masked`. Typed digits work too; Enter confirms, Backspace deletes. */
  let { masked = false, max = 8, label = 'OK', onsubmit, testid = 'keypad' }: { masked?: boolean; max?: number; label?: string; onsubmit: (value: string) => void; testid?: string } = $props()
  let value = $state('')
  export function clear() { value = '' }
  const add = (d: string) => { if (value.length < max) value += d }
  function key(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (/^\d$/.test(e.key)) add(e.key)
    else if (e.key === 'Backspace') value = value.slice(0, -1)
    else if (e.key === 'Enter' && value) { e.preventDefault(); submit() }
    else return
    e.stopPropagation()
  }
  function submit() { const v = value; value = ''; onsubmit(v) }
</script>

<svelte:window onkeydown={key} />
<div class="pad" data-testid={testid}>
  <div class="shown" data-testid="{testid}-shown" aria-live="polite">{masked ? '●'.repeat(value.length) : value}&nbsp;</div>
  <div class="keys">
    {#each ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as d (d)}
      <button data-testid="{testid}-{d}" onclick={() => add(d)}>{d}</button>
    {/each}
    <button class="back" data-testid="{testid}-back" aria-label="⌫" onclick={() => (value = value.slice(0, -1))}>⌫</button>
    <button data-testid="{testid}-0" onclick={() => add('0')}>0</button>
    <button class="ok" data-testid="{testid}-ok" disabled={!value} onclick={submit}>{label}</button>
  </div>
</div>

<style>
  .pad { display: flex; flex-direction: column; align-items: center; gap: 18px; }
  .shown { min-width: 460px; text-align: center; font-size: 64px; font-weight: 700; letter-spacing: 0.15em; padding: 6px 24px; border-radius: 24px; background: var(--card); color: #111; border: 4px solid var(--brand); }
  .keys { display: grid; grid-template-columns: repeat(3, 130px); gap: 14px; }
  button { height: 110px; border-radius: 28px; background: var(--card); color: #111; font-size: 56px; font-weight: 700; box-shadow: 0 7px 0 var(--brand-soft); }
  button:active { transform: translateY(4px); box-shadow: none; }
  .ok { background: #7ee08a; font-size: 40px; }
  .back { font-size: 48px; }
  button:disabled { opacity: 0.4; }
</style>
