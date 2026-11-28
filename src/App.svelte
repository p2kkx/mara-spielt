<script lang="ts">
  import { loadLocale } from './core/i18n/i18n'
  import Stage from './core/scaling/Stage.svelte'
  import Captions from './app/Captions.svelte'
  import Consent from './app/Consent.svelte'
  import Credits from './app/Credits.svelte'
  import GameHost from './app/GameHost.svelte'
  import Home from './app/Home.svelte'
  import LevelPicker from './app/LevelPicker.svelte'
  import PlayTimer from './app/PlayTimer.svelte'
  import ParentArea from './app/ParentArea.svelte'
  import ParentGate from './app/ParentGate.svelte'
  import ProfilePicker from './app/ProfilePicker.svelte'
  import CheckSounds from './app/CheckSounds.svelte'
  import Start from './app/Start.svelte'
  import { installGuards } from './app/guards'
  import { app, currentProfile, go } from './app/state.svelte'

  const ready = loadLocale('de')
  installGuards(() => currentProfile() !== null)

  $effect(() => {
    document.documentElement.dataset.theme = app.save.settings.theme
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
    const mode = app.save.settings.dark ?? 'off'
    document.documentElement.dataset.dark = String(mode === 'on' || (mode === 'system' && systemDark))
  })

  // Screens that need a profile send you to the picker when there is none.
  const needsProfile = $derived(['home', 'levels', 'game', 'parent', 'credits'].includes(app.route.name))
  $effect(() => {
    if (needsProfile && !currentProfile()) go({ name: 'profiles' })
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
      {:else if app.route.name === 'credits'}
        <Credits />
      {/if}
      <Captions />
      <PlayTimer />
      {#if app.consent === 'undecided'}
        <Consent />
      {/if}
    </Stage>
  {/if}
{/await}
