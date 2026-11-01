<script lang="ts">
  import { t } from '../core/i18n/i18n'
  import { activeProfile } from '../core/storage/storage'
  import { audio, go, store } from './state.svelte'

  async function play() {
    void audio.unlock() // never blocks the start, even where sound is unavailable
    go({ name: activeProfile(store) ? 'home' : 'profiles' })
  }
</script>

<main>
  <h1>{t('home.title')}</h1>
  <button class="play" aria-label={t('start.play')} onclick={play}>
    <span class="triangle"></span>
  </button>
</main>

<style>
  main { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 60px; }
  h1 { font-size: 120px; margin: 0; color: var(--brand); }
  .play { width: 420px; height: 420px; border-radius: 50%; background: var(--brand); box-shadow: 0 16px 0 rgba(0, 0, 0, 0.12); display: grid; place-items: center; }
  .play:hover { transform: scale(1.05); }
  .triangle { width: 0; height: 0; border-style: solid; border-width: 120px 0 120px 200px; border-color: transparent transparent transparent #fff; margin-left: 40px; }
</style>
