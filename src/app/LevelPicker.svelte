<script lang="ts">
  import { spokenText, t } from '../core/i18n/i18n'
  import { gameById } from '../games/registry'
  import BackButton from './BackButton.svelte'
  import { onMount } from 'svelte'
  import { startClimb, stopAutoplay } from './autoplay.svelte'
  import { app, captionState, currentProfile, go, icon, speech, store } from './state.svelte'
  import { speakOn } from './speakOn'

  let { gameId }: { gameId: string } = $props()
  const game = $derived(gameById(gameId))
  const recommended = $derived((app.save, currentProfile()?.games[gameId]?.highestLevel ?? 1))

  /** Up to 4 tiles in one row; 5 to 8 levels split into two even rows. */
  /** All levels in one row along the bottom edge, as large as fits (at most 200 px). */
  const tileSize = (n: number) => Math.min(200, Math.floor((1500 - 24 * (n - 1)) / n))

  $effect(() => {
    if (!game) go({ name: 'home' })
  })
  onMount(() => {
    stopAutoplay() // picking a level by hand ends random play and climbing
    return () => { captionState.idle = '' }
  })
  // The game's name stands in the caption band whenever nothing is read aloud.
  $effect(() => { captionState.idle = game ? t(game.titleKey) : '' })

  const isFav = $derived((app.save, currentProfile()?.favorites?.includes(gameId) ?? false))
  function toggleFav() {
    const id = currentProfile()?.id
    if (!id) return
    const on = !isFav
    store.update((s) => {
      const p = s.profiles.find((x) => x.id === id)!
      const favs = (p.favorites ?? []).filter((f) => f !== gameId)
      p.favorites = on ? [...favs, gameId] : favs
    })
    void speech.speak([on ? 'ui.favorite.on' : 'ui.favorite.off'])
  }
</script>

<BackButton to={{ name: 'home' }} />
{#if game}
  <main>
    <button class="fav" class:on={isFav} data-testid="favorite" aria-label={t('ui.favorite')} aria-pressed={isFav} onclick={toggleFav} use:speakOn={['ui.favorite']}>
      <img src={icon('2764')} alt="" />
    </button>
    <button class="play" data-testid="play" aria-label={t('ui.play')} onclick={() => startClimb(gameId)} use:speakOn={['ui.play']}>
      <img src={icon('25B6')} alt="" />
    </button>
    <div class="tiles" style:--size="{tileSize(game.levels.length)}px">
      {#each game.levels as l, i (l.id)}
        <button
          class="tile"
          class:glow={l.id === recommended}
          data-testid="level-{l.id}"
          aria-label={spokenText(l.labelKey)}
          onclick={() => go({ name: 'game', gameId, level: l.id })}
          use:speakOn={[l.labelKey]}
        >
          <img src={icon(l.icon)} alt="" />
          <span>{i + 1}</span>
        </button>
      {/each}
    </div>
  </main>
{/if}

<style>
  main { height: 100%; position: relative; }
  /* The heart sits in the top right corner, in line with the back arrow. */
  .fav { position: absolute; top: 32px; right: 32px; width: 120px; height: 120px; border-radius: 50%; background: var(--card); box-shadow: 0 7px 0 var(--brand-soft); display: grid; place-items: center; z-index: 10; }
  .fav img { width: 78px; height: 78px; filter: grayscale(1); opacity: 0.35; transition: filter 0.3s, opacity 0.3s, transform 0.3s; }
  .fav.on img { filter: none; opacity: 1; transform: scale(1.12); }
  /* Play right in the middle of the screen. */
  .play { position: absolute; left: 660px; top: 340px; width: 280px; height: 280px; border-radius: 50%; background: var(--brand); box-shadow: 0 10px 0 var(--brand-soft); display: grid; place-items: center; animation: breathe 2.4s ease-in-out infinite; }
  .play img { width: 170px; height: 170px; }
  @keyframes breathe { 50% { transform: scale(1.06); } }
  /* The single levels in one row along the bottom edge. */
  .tiles { position: absolute; left: 0; right: 0; bottom: 40px; display: flex; gap: 24px; justify-content: center; }
  /* picture and number are sized from the tile, so that the whole thing sits centred with room above and below at every tile size */
  .tile { width: var(--size); height: var(--size); font-size: calc(var(--size) * 0.17); line-height: 1; gap: calc(var(--size) * 0.05); }
  .tile img { width: calc(var(--size) * 0.52); height: calc(var(--size) * 0.52); }
</style>
