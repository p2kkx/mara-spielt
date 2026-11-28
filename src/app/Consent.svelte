<script lang="ts">
  import { t } from '../core/i18n/i18n'
  import { acceptConsent, declineConsent } from './state.svelte'
</script>

<div class="overlay" role="dialog" aria-modal="true" aria-label={t('consent.title')} data-testid="consent">
  <div class="card">
    <h2>{t('consent.title')}</h2>
    <p>{t('consent.text')}</p>
    <div class="buttons">
      <button class="accept" onclick={acceptConsent}>{t('consent.accept')}</button>
      <button class="decline" onclick={declineConsent}>{t('consent.decline')}</button>
    </div>
  </div>
</div>

<style>
  .overlay { position: absolute; inset: 0; z-index: 100; background: rgba(59, 47, 74, 0.55); display: grid; place-items: center; }
  .card { width: 1100px; background: var(--card); color: var(--ink); border-radius: 48px; padding: 56px 72px; font-size: 38px; line-height: 1.4; }
  h2 { margin: 0 0 24px; font-size: 56px; color: var(--brand-text); }
  p { margin: 0 0 40px; }
  .buttons { display: flex; gap: 32px; justify-content: flex-end; }
  button { font-size: 40px; padding: 20px 48px; border-radius: 36px; }
  .accept { background: var(--brand); color: #fff; font-weight: 600; }
  .decline { background: var(--brand-soft); }
</style>
