<script lang="ts">
  import { spokenText, t } from '../core/i18n/i18n'
  import { gameById } from '../games/registry'
  import BackButton from './BackButton.svelte'
  import { app, currentProfile, go, img } from './state.svelte'
  import { speakOn } from './speakOn'

  let { gameId }: { gameId: string } = $props()
  const game = $derived(gameById(gameId))
  const recommended = $derived((app.save, currentProfile()?.games[gameId]?.highestLevel ?? 1))

  /** Up to 4 tiles in one row; 5 to 8 levels split into two even rows. */
  const perRow = (n: number) => (n <= 4 ? n : Math.ceil(n / 2))

  $effect(() => {
    if (!game) go({ name: 'home' })
  })
</script>

<BackButton to={{ name: 'home' }} />
{#if game}
  <main>
    <img class="title" src={img(game.icon)} alt={t(game.titleKey)} />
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
  .title { width: 200px; height: 200px; }
  .tiles { display: flex; flex-wrap: wrap; gap: 36px; justify-content: center; }
  .tile { width: 260px; height: 260px; }
  .tile img { width: 150px; height: 150px; }
</style>
