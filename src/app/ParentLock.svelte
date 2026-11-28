<script lang="ts">
  import { t } from '../core/i18n/i18n'
  import HoldLock from './HoldLock.svelte'
  import KeyPad from './KeyPad.svelte'
  import { makeChallenge } from './mathChallenge'
  import { checkPin, clearPin, hasPin } from './pin.svelte'

  /**
   * What a parent has to do to get past a lock: hold it for 3 seconds, or enter the PIN when one is set. Whoever forgot the PIN solves a
   * hard sum that is only written in words; then the PIN is deleted and holding works again.
   */
  let { onunlock, testid = 'parent-lock', label = t('parent.hold'), symbol = '1F512', small = false }: { onunlock: () => void; testid?: string; label?: string; symbol?: string; small?: boolean } = $props()
  let view = $state<'pin' | 'forgot'>('pin')
  let wrong = $state(false)
  let challenge = $state(makeChallenge(Math.random))
  let cleared = $state(false)

  function flashWrong() { wrong = true; setTimeout(() => (wrong = false), 1200) }
  function enter(code: string) { if (checkPin(code)) onunlock(); else flashWrong() }
  function solve(answer: string) {
    if (Number(answer) === challenge.answer) { clearPin(); cleared = true; view = 'pin' } else { flashWrong(); challenge = makeChallenge(Math.random) }
  }
</script>

{#if !hasPin()}
  {#if cleared}<p class="note" data-testid="pin-cleared">{t('parent.pin.cleared')}</p>{/if}
  <HoldLock {onunlock} {testid} {label} {symbol} {small} />
{:else if view === 'pin'}
  <div class="box" data-testid="pin-lock">
    <p>{t('parent.pin.enter')}</p>
    <KeyPad masked max={8} onsubmit={enter} testid="pin-pad" />
    {#if wrong}<p class="wrong" role="status" data-testid="pin-wrong">{t('parent.pin.wrong')}</p>{/if}
    <button class="forgot" data-testid="pin-forgot" onclick={() => { challenge = makeChallenge(Math.random); view = 'forgot' }}>{t('parent.pin.forgot')}</button>
  </div>
{:else}
  <div class="box" data-testid="pin-forgot-box">
    <p>{t('parent.pin.solve')}</p>
    <p class="sum" data-testid="pin-sum">{challenge.text}</p>
    <KeyPad max={8} onsubmit={solve} testid="pin-answer" />
    {#if wrong}<p class="wrong" role="status" data-testid="pin-wrong">{t('parent.pin.wrong')}</p>{/if}
    <button class="forgot" onclick={() => (view = 'pin')}>{t('parent.pin.back')}</button>
  </div>
{/if}

<style>
  .box { display: flex; flex-direction: column; align-items: center; gap: 12px; }
  p { font-size: 34px; margin: 0; color: inherit; text-align: center; max-width: 1000px; }
  .sum { font-size: 40px; font-weight: 700; }
  .wrong { color: #b71c1c; font-weight: 700; }
  :global(:root[data-dark='true']) .wrong { color: #ff8a80; }
  :global(:root[data-dark]) :global(.pause) .wrong { color: #b71c1c; }
  .note { font-weight: 600; }
  .forgot { font-size: 28px; padding: 10px 24px; border-radius: 22px; background: var(--brand-soft); color: #111; }
</style>
