<script lang="ts">
  import { t } from '../core/i18n/i18n'
  import { icon } from './state.svelte'

  /** A lock that opens when held for 3 seconds (children cannot do that by accident). */
  let { onunlock, testid = 'parent-lock', label = t('parent.hold'), symbol = '1F512', small = false }: { onunlock: () => void; testid?: string; label?: string; symbol?: string; small?: boolean } = $props()
  const HOLD_MS = 3000
  let holding = $state(false)
  let wiggle = $state(false)
  let timer: ReturnType<typeof setTimeout> | undefined
  let startedAt = 0

  function press() {
    if (holding) return
    holding = true
    startedAt = Date.now()
    timer = setTimeout(() => { holding = false; onunlock() }, HOLD_MS)
  }

  function release() {
    if (!holding) return
    clearTimeout(timer)
    holding = false
    if (Date.now() - startedAt < HOLD_MS) {
      wiggle = true
      setTimeout(() => (wiggle = false), 400)
    }
  }
</script>

<button
  class="lock"
  class:holding
  class:small
  class:wiggle
  aria-label={label}
  data-testid={testid}
  onpointerdown={press}
  onpointerup={release}
  onpointerleave={release}
  onkeydown={(e) => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) press() }}
  onkeyup={(e) => { if (e.key === ' ' || e.key === 'Enter') release() }}
>
  <img src={icon(symbol)} alt="" />
</button>

<style>
  .lock { position: relative; width: 320px; height: 320px; border-radius: 50%; background: var(--brand-soft); display: grid; place-items: center; touch-action: none; }
  .lock.small { width: 90px; height: 90px; }
  .lock.small img { width: 52px; height: 52px; }
  .lock.small::after { inset: -6px; border-width: 6px; }
  .lock img { width: 180px; height: 180px; }
  .lock::after { content: ''; position: absolute; inset: -16px; border-radius: 50%; border: 16px solid var(--brand); clip-path: inset(100% 0 0 0); }
  .holding::after { animation: fill 3s linear forwards; }
  .wiggle { animation: wiggle 0.4s; }
  @keyframes fill { to { clip-path: inset(0 0 0 0); } }
  @keyframes wiggle { 25% { transform: rotate(-6deg); } 75% { transform: rotate(6deg); } }
</style>
