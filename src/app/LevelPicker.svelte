<script lang="ts">
  import { spokenText, t } from '../core/i18n/i18n'
  import { gameById } from '../games/registry'
  import BackButton from './BackButton.svelte'
  import { app, audio, currentProfile, go, img } from './state.svelte'

  let { gameId }: { gameId: string } = $props()
  const game = $derived(gameById(gameId))
  const recommended = $derived((app.save, currentProfile()?.games[gameId]?.highestLevel ?? 1))

  $effect(() => {
    if (!game) go({ name: 'home' })
  })
</script>

<BackButton to={{ name: 'home' }} />
{#if game}
  <main>
    <img class="title" src={img(game.icon)} alt={t(game.titleKey)} />
    <div class="tiles">
      {#each game.levels as l (l.id)}
        <button
          class="tile"
          class:glow={l.id === recommended}
          data-testid="level-{l.id}"
          aria-label={spokenText(l.labelKey)}
          onclick={() => go({ name: 'game', gameId, level: l.id })}
          onpointerenter={() => audio.speak([l.labelKey])}
          onfocus={() => audio.speak([l.labelKey])}
        >
          <img src={img(l.icon)} alt="" />
          <span>{l.id}</span>
        </button>
      {/each}
    </div>
  </main>
{/if}

<style>
  main { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 40px; }
  .title { width: 200px; height: 200px; }
  .tiles { display: flex; flex-wrap: wrap; gap: 36px; justify-content: center; max-width: 1500px; }
  .tile { width: 260px; height: 260px; }
  .tile img { width: 150px; height: 150px; }
</style>
