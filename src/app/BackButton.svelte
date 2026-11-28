<script lang="ts">
  import { t } from '../core/i18n/i18n'
  import { go, icon } from './state.svelte'
  import { speakOn } from './speakOn'
  import type { Route } from './router'

  let { to }: { to: Route } = $props()
</script>

<button
  class="back"
  aria-label={t('ui.back')}
  onclick={() => go(to)}
  use:speakOn={['ui.back']}
>
  <img src={icon('2B05')} alt="" />
</button>

<style>
  .back {
    position: absolute;
    top: 32px;
    left: 32px;
    width: 120px;
    height: 120px;
    border-radius: 50%;
    background: var(--brand);
    display: grid;
    place-items: center;
    z-index: 10;
  }
  .back img { width: 80px; height: 80px; }
</style>
