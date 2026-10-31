<script lang="ts">
  import { t } from '../core/i18n/i18n'
  import { games } from '../games/registry'
  import BackButton from './BackButton.svelte'
  import { audio, currentProfile, app, go, img } from './state.svelte'

  const stars = $derived((app.save, currentProfile()?.stars ?? 0))
</script>

<BackButton to={{ name: 'profiles' }} />
<main>
  <div class="tiles">
    {#each games as g (g.id)}
      <button
        class="tile"
        data-testid="game-{g.id}"
        aria-label={t(g.titleKey)}
        onclick={() => go({ name: 'levels', gameId: g.id })}
        onpointerenter={() => audio.speak([g.titleKey])}
        onfocus={() => audio.speak([g.titleKey])}
      >
        <img src={img(g.icon)} alt="" />
        <span>{t(g.titleKey)}</span>
      </button>
    {/each}
  </div>
  <div class="stars" role="status" aria-label={t('ui.stars')} data-testid="stars" onpointerenter={() => audio.speak(['ui.stars'])}>
    <img src={img('2B50')} alt="" /><span>{stars}</span>
  </div>
  <button class="lock" aria-label={t('ui.lock')} data-testid="lock" onclick={() => go({ name: 'parent' })}>
    <img src={img('1F512')} alt="" />
  </button>
</main>

<style>
  main { height: 100%; display: grid; place-items: center; }
  .tiles { display: flex; flex-wrap: wrap; gap: 48px; justify-content: center; max-width: 1400px; }
  .stars { position: absolute; top: 40px; right: 60px; display: flex; align-items: center; gap: 12px; font-size: 80px; font-weight: 600; }
  .stars img { width: 100px; height: 100px; }
  .lock { position: absolute; bottom: 32px; right: 32px; width: 96px; height: 96px; border-radius: 50%; background: var(--brand-soft); display: grid; place-items: center; }
  .lock img { width: 56px; height: 56px; }
</style>
