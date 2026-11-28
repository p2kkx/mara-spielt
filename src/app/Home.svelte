<script lang="ts">
  import { t } from '../core/i18n/i18n'
  import { gamesFor } from '../games/registry'
  import { PAGE, REGION, pageCount, pageOf, tileLayout } from './layout'
  import BackButton from './BackButton.svelte'
  import { currentProfile, app, go, homeNav, icon } from './state.svelte'
  import { speakOn } from './speakOn'
  import { onMount } from 'svelte'
  import { gameById } from '../games/registry'
  import { startRandom, stopAutoplay } from './autoplay.svelte'

  const games = $derived((app.save, gamesFor(currentProfile()?.name)))
  const stars = $derived((app.save, currentProfile()?.stars ?? 0))
  /** Page 0: the big random Play button and the favourites. Then all games. */
  const pages = $derived(1 + pageCount(games.length))
  const layout = $derived(tileLayout(Math.min(games.length, PAGE.size)))
  /** One row along the bottom edge. */
  const FAV_MAX = 8
  const favs = $derived((app.save, (currentProfile()?.favorites ?? []).map(gameById).filter((g) => g !== undefined).slice(0, FAV_MAX)))
  const FAV_SIZE = 160
  onMount(stopAutoplay)
  const page = $derived(Math.min(homeNav.page, pages - 1))
  const turn = (d: number) => { homeNav.page = (page + d + pages) % pages }
</script>

<BackButton to={{ name: 'profiles' }} />
<main>
  {#if page === 0}
  <div class="first">
    <button class="random" data-testid="play-random" aria-label={t('ui.play.random')} onclick={startRandom} use:speakOn={['ui.play.random']}>
      <img src={icon('25B6')} alt="" />
    </button>
    {#if favs.length > 0}
      <div class="favs" data-testid="favorites">
        {#each favs as g (g.id)}
          <button
            class="tile"
            style:width="{FAV_SIZE}px"
            style:height="{FAV_SIZE}px"
            style:--pic="{Math.round(FAV_SIZE * 0.6)}px"
            style:font-size="22px"
            data-testid="fav-{g.id}"
            aria-label={t(g.titleKey)}
            onclick={() => go({ name: 'levels', gameId: g.id })}
            use:speakOn={[g.titleKey]}
          >
            <img src={icon(g.icon)} alt="" />
            <span>{t(g.titleKey)}</span>
          </button>
        {/each}
      </div>
    {/if}
  </div>
  {:else}
  <div class="tiles" style:gap="{REGION.gap}px" style:width="{layout.cols * layout.size + (layout.cols - 1) * REGION.gap}px">
    {#each pageOf(games, page - 1) as g (g.id)}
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
        <img src={icon(g.icon)} alt="" />
        <span>{t(g.titleKey)}</span>
      </button>
    {/each}
  </div>
  {/if}
  {#if pages > 1}
    <button class="arrow prev" data-testid="page-prev" aria-label={t('ui.page.prev')} onclick={() => turn(-1)} use:speakOn={['ui.page.prev']}>
      <img src={icon('2B05')} alt="" />
    </button>
    <button class="arrow next" data-testid="page-next" aria-label={t('ui.page.next')} onclick={() => turn(1)} use:speakOn={['ui.page.next']}>
      <img src={icon('2B05')} alt="" />
    </button>
    <div class="dots" data-testid="page-dots" role="status" aria-label="{page + 1} / {pages}">
      {#each Array.from({ length: pages }, (_, i) => i) as i}<span class:on={i === page}></span>{/each}
    </div>
  {/if}
  <div class="stars" role="status" aria-label={t('ui.stars')} data-testid="stars">
    <img src={icon('2B50')} alt="" /><span>{stars}</span>
  </div>
  <button class="lock" aria-label={t('ui.lock')} data-testid="lock" onclick={() => go({ name: 'parent' })}>
    <img src={icon('PARENT-SETTINGS')} alt="" />
  </button>
</main>

<style>
  main { height: 100%; display: grid; place-items: center; }
  .tiles { display: flex; flex-wrap: wrap; justify-content: center; margin-top: 60px; }
  .tiles :global(.tile img), .favs :global(.tile img) { width: var(--pic); height: var(--pic); }
  .first { position: absolute; inset: 0; }
  .random { position: absolute; left: 640px; top: 340px; width: 320px; height: 320px; border-radius: 50%; background: var(--brand); box-shadow: 0 12px 0 var(--brand-soft); display: grid; place-items: center; animation: breathe 2.4s ease-in-out infinite; }
  .random img { width: 200px; height: 200px; }
  .favs { position: absolute; left: 0; right: 0; bottom: 92px; display: flex; justify-content: center; gap: 24px; }
  @keyframes breathe { 50% { transform: scale(1.05); } }
  .arrow { position: absolute; top: 460px; width: 110px; height: 110px; border-radius: 50%; background: var(--brand-soft); box-shadow: 0 8px 0 var(--brand); display: grid; place-items: center; }
  .arrow img { width: 70px; height: 70px; }
  .arrow.prev { left: 24px; }
  .arrow.next img { transform: scaleX(-1); }
  .arrow.next { right: 24px; }
  .dots { position: absolute; bottom: 40px; left: 0; right: 0; display: flex; justify-content: center; gap: 18px; }
  .dots span { width: 22px; height: 22px; border-radius: 50%; background: var(--brand-soft); }
  .dots span.on { background: var(--brand); }
  .stars { position: absolute; top: 40px; right: 60px; display: flex; align-items: center; gap: 12px; font-size: 80px; font-weight: 600; }
  .stars img { width: 100px; height: 100px; }
  .lock { position: absolute; bottom: 32px; right: 32px; width: 96px; height: 96px; border-radius: 50%; background: var(--brand-soft); display: grid; place-items: center; }
  .lock img { width: 56px; height: 56px; }
</style>
