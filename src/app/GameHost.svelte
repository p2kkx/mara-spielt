<script lang="ts">
  import { onDestroy } from 'svelte'
  import { createRng } from '../core/random'
  import { recordSuccess } from '../core/rewards/rewards'
  import { gameById } from '../games/registry'
  import type { GameApi } from '../games/types'
  import { noteRoundDone } from './playTimer.svelte'
  import { HINT_GAP_MS, wrongInputHint, type Action } from './wrongInput'
  import BackButton from './BackButton.svelte'
  import { autoplay, forward, noteTry, noteWin } from './autoplay.svelte'
  import { speakOn } from './speakOn'
  import { t } from '../core/i18n/i18n'
  import { audio, currentProfile, go, icon, speech, stats, store } from './state.svelte'

  let { gameId, level }: { gameId: string; level: number } = $props()
  const game = $derived(gameById(gameId))
  /** Not for a sandbox level where the arrow would only start the same thing again. */
  const showForward = $derived(
    !game?.sandbox?.(level) || autoplay.mode === 'random' || (autoplay.mode === 'climb' && level < game.levels.length),
  )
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
      const { offerNextLevel } = recordSuccess(store, p.id, gameId, level, g.levels.length)
      // In a play mode the game moves on by itself, so no "harder?" question.
      return { offerNextLevel: noteWin(gameId, level) ? false : offerNextLevel }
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

  // Wrong device (keys in a mouse game, clicks in a keyboard game): say which one to use, not too often.
  let hintAt = -Infinity
  function checkInput(a: Action, nav = false) {
    if (!nav && (a.kind === 'pointer' || /^(.|Arrow.*)$/.test(a.key))) noteTry(gameId, level)
    const key = wrongInputHint(game?.input?.(level) ?? 'both', a)
    if (!key || Date.now() - hintAt < HINT_GAP_MS) return
    hintAt = Date.now()
    void speech.speak([key])
  }
</script>

<!-- A child mashing keys must not tab onto the back button and leave with Enter. -->
<svelte:window
  onkeydown={(e) => { if (e.key === 'Tab') e.preventDefault(); else if (!e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey) checkInput({ kind: 'key', key: e.key }) }}
  onpointerdown={(e) => {
    const el = e.target as Element | null
    checkInput({ kind: 'pointer', onButton: !!el?.closest?.('button, a') }, !!el?.closest?.('.back, .forward'))
  }}
/>

<BackButton to={{ name: 'levels', gameId }} />
{#if game && showForward}
  <button class="forward" data-testid="forward" aria-label={t('ui.forward')} use:speakOn={['ui.forward']} onclick={() => forward(gameId, level)}>
    <img src={icon('2B05')} alt="" style="transform: scaleX(-1)" />
  </button>
{/if}
{#if game && level <= game.levels.length}
  {@const Game = game.component}
  {#key `${level}:${autoplay.restart}`}
    <Game {level} {api} />
  {/key}
{/if}

<style>
  .forward { position: absolute; top: 32px; right: 32px; width: 120px; height: 120px; border-radius: 50%; background: var(--brand); display: grid; place-items: center; z-index: 10; }
  .forward img { width: 80px; height: 80px; }
</style>
