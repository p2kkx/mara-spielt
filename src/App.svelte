<script lang="ts">
  import { loadLocale } from './core/i18n/i18n'
  import Stage from './core/scaling/Stage.svelte'
  import Captions from './app/Captions.svelte'
  import Consent from './app/Consent.svelte'
  import Credits from './app/Credits.svelte'
  import FullscreenExit from './app/FullscreenExit.svelte'
  import GameHost from './app/GameHost.svelte'
  import Home from './app/Home.svelte'
  import LevelPicker from './app/LevelPicker.svelte'
  import PlayTimer from './app/PlayTimer.svelte'
  import ParentArea from './app/ParentArea.svelte'
  import ParentGate from './app/ParentGate.svelte'
  import ProfilePicker from './app/ProfilePicker.svelte'
  import CheckSounds from './app/CheckSounds.svelte'
  import DebugAssets from './app/DebugAssets.svelte'
  import Start from './app/Start.svelte'
  import { installGuards } from './app/guards'
  import { isDebugName } from './games/registry'
  import { app, currentProfile, effectiveTheme, go } from './app/state.svelte'

  const ready = loadLocale('de')
  installGuards(() => currentProfile() !== null)

  $effect(() => {
    document.documentElement.dataset.theme = effectiveTheme()
  })

  // Dark colours: a parent setting; 'system' follows the device and its later changes.
  const darkQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null
  let systemDark = $state(darkQuery?.matches ?? false)
  $effect(() => {
    if (!darkQuery) return
    const onChange = (e: MediaQueryListEvent) => { systemDark = e.matches }
    darkQuery.addEventListener('change', onChange)
    return () => darkQuery.removeEventListener('change', onChange)
  })
  $effect(() => {
    const mode = app.save.settings.dark ?? 'on' // dark is the default
    document.documentElement.dataset.dark = String(mode === 'on' || (mode === 'system' && systemDark))
  })

  // Screens that need a profile send you to the picker when there is none.
  const needsProfile = $derived(['home', 'levels', 'game', 'parent', 'credits', 'debug'].includes(app.route.name))
  $effect(() => {
    if (needsProfile && !currentProfile()) go({ name: 'profiles' })
  })
  // A player named Debug does not get the game menu but the asset overview (it lists and opens every game); everybody else cannot enter it.
  $effect(() => {
    const debug = isDebugName(currentProfile()?.name)
    if (app.route.name === 'debug' && currentProfile() && !debug) go({ name: 'home' })
    else if (app.route.name === 'home' && debug) go({ name: 'debug' })
  })
</script>

{#await ready then}
  {#if app.route.name === 'check-sounds'}
    <CheckSounds />
  {:else}
    <Stage>
      {#if app.route.name === 'start'}
        <Start />
      {:else if app.route.name === 'profiles'}
        <ProfilePicker />
      {:else if app.route.name === 'home'}
        <Home />
      {:else if app.route.name === 'levels'}
        <LevelPicker gameId={app.route.gameId} />
      {:else if app.route.name === 'game'}
        <GameHost gameId={app.route.gameId} level={app.route.level} />
      {:else if app.route.name === 'parent'}
        <ParentGate>{#snippet children(back)}<ParentArea {back} />{/snippet}</ParentGate>
      {:else if app.route.name === 'debug'}
        <DebugAssets />
      {:else if app.route.name === 'credits'}
        <Credits />
      {/if}
      <Captions />
      <PlayTimer />
      <FullscreenExit />
      {#if app.consent === 'undecided'}
        <Consent />
      {/if}
    </Stage>
  {/if}
{/await}
