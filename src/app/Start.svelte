<script lang="ts">
  import { t } from '../core/i18n/i18n'
  import { audio, go } from './state.svelte'

  async function play() {
    void audio.unlock() // never blocks the start, even where sound is unavailable
    go({ name: 'profiles' }) // always the player choice first, also with just one player
  }
</script>

<!-- The whole start screen is one painting (title and play button included, docs/start-screen-style.md); the button is transparent and lies exactly over the painted one, with a ring and shine animation. -->
<main style:background-image="url({import.meta.env.BASE_URL}images/start.webp)">
  <h1>{t('home.title')}</h1>
  <button class="play" aria-label={t('start.play')} onclick={play}><span class="shine"></span></button>
</main>

<style>
  main { position: relative; height: 100%; background-size: cover; background-position: center; }
  h1 { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  /* The painted button: centre (789, 748) and radius 194 on the 1600 x 1000 stage. */
  .play { position: absolute; left: 595px; top: 554px; width: 388px; height: 388px; border-radius: 50%; background: transparent; }
  .play:hover { box-shadow: 0 0 0 8px rgba(255, 255, 255, 0.55); }
  .play:focus-visible { outline: 8px solid #fff; outline-offset: 4px; }
  /* Life for the painted button: two golden rings swell out of it one after the other and a shine sweeps across it. */
  .play::before, .play::after { content: ''; position: absolute; inset: 0; border-radius: 50%; border: 10px solid rgba(255, 214, 90, 0.85); opacity: 0; pointer-events: none; animation: ring 2.6s ease-out infinite; }
  .play::after { animation-delay: 1.3s; }
  @keyframes ring { 0% { transform: scale(1); opacity: 0.9; } 100% { transform: scale(1.3); opacity: 0; } }
  .shine { position: absolute; inset: 0; border-radius: 50%; overflow: hidden; pointer-events: none; }
  .shine::before { content: ''; position: absolute; top: -10%; bottom: -10%; width: 28%; left: -40%; transform: skewX(-20deg); background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.6), transparent); animation: shine 3.2s ease-in-out infinite; }
  @keyframes shine { 0%, 55% { left: -40%; } 90%, 100% { left: 120%; } }
  @media (prefers-reduced-motion: reduce) { .play::before, .play::after, .shine::before { animation: none; } }
</style>
