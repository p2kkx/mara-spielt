<script lang="ts">
  import { t } from '../core/i18n/i18n'
  import { games } from '../games/registry'
  import { REGION, tileLayout } from './layout'
  import BackButton from './BackButton.svelte'
  import { currentProfile, app, go, img } from './state.svelte'
  import { speakOn } from './speakOn'

  const stars = $derived((app.save, currentProfile()?.stars ?? 0))
  const layout = tileLayout(games.length)
</script>

<BackButton to={{ name: 'profiles' }} />
<main>
  <div class="tiles" style:gap="{REGION.gap}px" style:width="{layout.cols * layout.size + (layout.cols - 1) * REGION.gap}px">
    {#each games as g (g.id)}
      <button
        class="tile"
        style:width="{layout.size}px"
        style:height="{layout.size}px"
        style:--pic="{Math.round(layout.size * 0.6)}px"
        style:font-size="{Math.max(22, Math.round(layout.size * 0.115))}px"
        data-testid="game-{g.id}"
        aria-label={t(g.titleKey)}
        onclick={() => go({ name: 'levels', gameId: g.id })}
        use:speakOn={[g.titleKey]}
      >
        <img src={img(g.icon)} alt="" />
        <span>{t(g.titleKey)}</span>
      </button>
    {/each}
  </div>
  <div class="stars" role="status" aria-label={t('ui.stars')} data-testid="stars">
    <img src={img('2B50')} alt="" /><span>{stars}</span>
  </div>
  <button class="lock" aria-label={t('ui.lock')} data-testid="lock" onclick={() => go({ name: 'parent' })}>
    <img src={img('1F512')} alt="" />
  </button>
</main>

<style>
  main { height: 100%; display: grid; place-items: center; }
  .tiles { display: flex; flex-wrap: wrap; justify-content: center; margin-top: 60px; }
  .tiles :global(.tile img) { width: var(--pic); height: var(--pic); }
  .stars { position: absolute; top: 40px; right: 60px; display: flex; align-items: center; gap: 12px; font-size: 80px; font-weight: 600; }
  .stars img { width: 100px; height: 100px; }
  .lock { position: absolute; bottom: 32px; right: 32px; width: 96px; height: 96px; border-radius: 50%; background: var(--brand-soft); display: grid; place-items: center; }
  .lock img { width: 56px; height: 56px; }
</style>
