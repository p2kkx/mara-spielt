<script lang="ts">
  import { t } from '../core/i18n/i18n'
  import { audio, go } from './state.svelte'

  async function play() {
    void audio.unlock() // never blocks the start, even where sound is unavailable
    go({ name: 'profiles' }) // always the player choice first, also with just one player
  }
</script>

<!-- The whole start screen is one painting (title and play button included, docs/start-screen-style.md); the button is invisible and lies exactly over the painted one. -->
<main style:background-image="url({import.meta.env.BASE_URL}images/start.webp)">
  <h1>{t('home.title')}</h1>
  <button class="play" aria-label={t('start.play')} onclick={play}></button>
</main>

<style>
  main { position: relative; height: 100%; background-size: cover; background-position: center; }
  h1 { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  /* The painted button: centre (789, 748) and radius 194 on the 1600 x 1000 stage. */
  .play { position: absolute; left: 595px; top: 554px; width: 388px; height: 388px; border-radius: 50%; background: transparent; }
  .play:hover { box-shadow: 0 0 0 8px rgba(255, 255, 255, 0.55); }
  .play:focus-visible { outline: 8px solid #fff; outline-offset: 4px; }
</style>
