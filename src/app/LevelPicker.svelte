<script lang="ts">
  import { spokenText, t } from '../core/i18n/i18n'
  import { gameById } from '../games/registry'
  import BackButton from './BackButton.svelte'
  import { onMount } from 'svelte'
  import { startClimb, stopAutoplay } from './autoplay.svelte'
  import { app, currentProfile, go, img, speech, store } from './state.svelte'
  import { speakOn } from './speakOn'

  let { gameId }: { gameId: string } = $props()
  const game = $derived(gameById(gameId))
  const recommended = $derived((app.save, currentProfile()?.games[gameId]?.highestLevel ?? 1))

  /** Up to 4 tiles in one row; 5 to 8 levels split into two even rows. */
  const perRow = (n: number) => (n <= 4 ? n : Math.ceil(n / 2))

  $effect(() => {
    if (!game) go({ name: 'home' })
  })
  onMount(stopAutoplay) // picking a level by hand ends random play and climbing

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
    <div class="head">
      <button class="fav" class:on={isFav} data-testid="favorite" aria-label={t('ui.favorite')} aria-pressed={isFav} onclick={toggleFav} use:speakOn={['ui.favorite']}>
        <img src={img('2764')} alt="" />
      </button>
      <img class="title" src={img(game.icon)} alt={t(game.titleKey)} />
      <button class="play" data-testid="play" aria-label={t('ui.play')} onclick={() => startClimb(gameId)} use:speakOn={['ui.play']}>
        <img src={img('25B6')} alt="" />
      </button>
    </div>
    <div class="tiles" style:max-width="{perRow(game.levels.length) * 296}px">
      {#each game.levels as l, i (l.id)}
        <button
          class="tile"
          class:glow={l.id === recommended}
          data-testid="level-{l.id}"
          aria-label={spokenText(l.labelKey)}
          onclick={() => go({ name: 'game', gameId, level: l.id })}
          use:speakOn={[l.labelKey]}
        >
          <img src={img(l.icon)} alt="" />
          <span>{i + 1}</span>
        </button>
      {/each}
    </div>
  </main>
{/if}

<style>
  main { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 40px; }
  .head { display: flex; align-items: center; gap: 70px; }
  .title { width: 200px; height: 200px; }
  .play { width: 220px; height: 220px; border-radius: 50%; background: var(--brand); box-shadow: 0 10px 0 var(--brand-soft); display: grid; place-items: center; animation: breathe 2.4s ease-in-out infinite; }
  .play img { width: 140px; height: 140px; }
  .fav { width: 130px; height: 130px; border-radius: 50%; background: var(--card); box-shadow: 0 7px 0 var(--brand-soft); display: grid; place-items: center; }
  .fav img { width: 84px; height: 84px; filter: grayscale(1); opacity: 0.35; transition: filter 0.3s, opacity 0.3s, transform 0.3s; }
  .fav.on img { filter: none; opacity: 1; transform: scale(1.12); }
  @keyframes breathe { 50% { transform: scale(1.06); } }
  .tiles { display: flex; flex-wrap: wrap; gap: 36px; justify-content: center; }
  .tile { width: 260px; height: 260px; }
  .tile img { width: 150px; height: 150px; }
</style>
