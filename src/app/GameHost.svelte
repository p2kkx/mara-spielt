<script lang="ts">
  import { onDestroy } from 'svelte'
  import { createRng } from '../core/random'
  import { recordSuccess } from '../core/rewards/rewards'
  import { gameById } from '../games/registry'
  import type { GameApi } from '../games/types'
  import { noteRoundDone } from './playTimer.svelte'
  import BackButton from './BackButton.svelte'
  import { audio, currentProfile, go, speech, stats, store } from './state.svelte'

  let { gameId, level }: { gameId: string; level: number } = $props()
  const game = $derived(gameById(gameId))
  const params = new URLSearchParams(location.search)
  const seed = params.get('seed')

  const api: GameApi = {
    speak: (keys) => speech.speak(keys),
    stopSpeech: () => speech.stop(),
    jingle: (n) => audio.jingle(n),
    success() {
      const p = currentProfile()
      const g = gameById(gameId)
      if (!p || !g) return { offerNextLevel: false }
      audio.jingle('success')
      noteRoundDone()
      stats.track({ kind: 'done', game: gameId, level })
      return { offerNextLevel: recordSuccess(store, p.id, gameId, level, g.levels.length).offerNextLevel }
    },
    loadState: <T,>() => currentProfile()?.games[gameId]?.state as T | undefined,
    saveState(s) {
      const p = currentProfile()
      if (!p) return
      store.update((save) => {
        const prof = save.profiles.find((x) => x.id === p.id)!
        const g = (prof.games[gameId] ??= { highestLevel: 1, successes: {} })
        g.state = $state.snapshot(s) // plain data, never a reactive proxy
      })
    },
    rng: createRng(seed === null ? undefined : Number(seed)),
    param: (name) => params.get(name),
    exit: () => go({ name: 'levels', gameId }),
    goLevel: (l) => go({ name: 'game', gameId, level: l }),
  }

  $effect(() => {
    if (!game || level > game.levels.length) go({ name: 'levels', gameId })
  })
  // one count per game and level opened (the component is created again for another level)
  $effect(() => {
    if (game && level <= game.levels.length) stats.track({ kind: 'start', game: gameId, level })
  })
  onDestroy(() => speech.stop())
</script>

<!-- A child mashing keys must not tab onto the back button and leave with Enter. -->
<svelte:window onkeydown={(e) => { if (e.key === 'Tab') e.preventDefault() }} />

<BackButton to={{ name: 'levels', gameId }} />
{#if game && level <= game.levels.length}
  {@const Game = game.component}
  {#key level}
    <Game {level} {api} />
  {/key}
{/if}
