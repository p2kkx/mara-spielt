<script lang="ts">
  import { t } from '../core/i18n/i18n'
  import { audio, go } from './state.svelte'

  const startPic = `${import.meta.env.BASE_URL}images/start.png`

  async function play() {
    void audio.unlock() // never blocks the start, even where sound is unavailable
    go({ name: 'profiles' }) // always the player choice first, also with just one player
  }
</script>

<main>
  <h1>{t('home.title')}</h1>
  <img class="pic" src={startPic} alt="" />
  <button class="play" aria-label={t('start.play')} onclick={play}>
    <span class="triangle"></span>
  </button>
</main>

<style>
  main { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 60px; }
  h1 { font-size: 120px; margin: 0; color: var(--brand-text); }
  .pic { width: 300px; height: 300px; margin-bottom: -20px; }
  .play { width: 420px; height: 420px; border-radius: 50%; background: var(--brand); box-shadow: 0 16px 0 rgba(0, 0, 0, 0.12); display: grid; place-items: center; }
  .play:hover { transform: scale(1.05); }
  .triangle { width: 0; height: 0; border-style: solid; border-width: 120px 0 120px 200px; border-color: transparent transparent transparent #fff; margin-left: 40px; }
</style>
