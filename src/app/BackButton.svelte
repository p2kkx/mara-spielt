<script lang="ts">
  import { t } from '../core/i18n/i18n'
  import { audio, go, img } from './state.svelte'
  import type { Route } from './router'

  let { to }: { to: Route } = $props()
</script>

<button
  class="back"
  aria-label={t('ui.back')}
  onclick={() => go(to)}
  onpointerenter={() => audio.speak(['ui.back'])}
  onfocus={() => audio.speak(['ui.back'])}
>
  <img src={img('2B05')} alt="" />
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
