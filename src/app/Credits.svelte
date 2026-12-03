<script lang="ts">
  import { t } from '../core/i18n/i18n'
  import BackButton from './BackButton.svelte'
</script>

<BackButton to={{ name: 'home' }} />
<main>
  <h1>{t('credits.title')}</h1>
  <ul>
    <li>Bügelperlen-Vorlagen: nach <a href="https://openmoji.org/" target="_blank" rel="noreferrer">OpenMoji</a> – Lizenz <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a></li>
    <li>Notenschlüssel: <a href="https://fonts.google.com/noto/specimen/Noto+Music" target="_blank" rel="noreferrer">Noto Music</a> – Lizenz <a href="https://openfontlicense.org/" target="_blank" rel="noreferrer">SIL OFL 1.1</a></li>
    <li>Schrift: Fredoka – SIL Open Font License</li>
    <li>Sprache: eigene, geklonte Stimme, erzeugt mit ElevenLabs</li>
    <li>Symbole, Ausmalbilder und Puzzle-Bilder: mit KI erzeugt</li>
  </ul>
</main>

<style>
  main { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 40px; }
  h1 { color: var(--brand-text); font-size: 72px; }
  ul { line-height: 1.8; }
  a { color: var(--on-bg); text-decoration: underline; }
</style>
