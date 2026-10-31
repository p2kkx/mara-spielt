<script lang="ts">
  import type { Snippet } from 'svelte'
  import { t } from '../core/i18n/i18n'
  import BackButton from './BackButton.svelte'
  import { img } from './state.svelte'

  let { children }: { children: Snippet } = $props()
  const HOLD_MS = 3000
  let unlocked = $state(false)
  let holding = $state(false)
  let wiggle = $state(false)
  let timer: ReturnType<typeof setTimeout> | undefined
  let startedAt = 0

  function press() {
    if (holding) return
    holding = true
    startedAt = Date.now()
    timer = setTimeout(() => { unlocked = true; holding = false }, HOLD_MS)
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

{#if unlocked}
  {@render children()}
{:else}
  <BackButton to={{ name: 'home' }} />
  <main>
    <button
      class="lock"
      class:holding
      class:wiggle
      aria-label={t('parent.hold')}
      data-testid="parent-lock"
      onpointerdown={press}
      onpointerup={release}
      onpointerleave={release}
      onkeydown={(e) => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) press() }}
      onkeyup={(e) => { if (e.key === ' ' || e.key === 'Enter') release() }}
    >
      <img src={img('1F512')} alt="" />
    </button>
    <p>{t('parent.hold')}</p>
  </main>
{/if}

<style>
  main { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 40px; }
  .lock { position: relative; width: 320px; height: 320px; border-radius: 50%; background: var(--brand-soft); display: grid; place-items: center; touch-action: none; }
  .lock img { width: 180px; height: 180px; }
  .lock::after { content: ''; position: absolute; inset: -16px; border-radius: 50%; border: 16px solid var(--brand); clip-path: inset(100% 0 0 0); }
  .holding::after { animation: fill 3s linear forwards; }
  .wiggle { animation: wiggle 0.4s; }
  @keyframes fill { to { clip-path: inset(0 0 0 0); } }
  @keyframes wiggle { 25% { transform: rotate(-6deg); } 75% { transform: rotate(6deg); } }
  p { font-size: 40px; margin: 0; }
</style>
