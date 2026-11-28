<script lang="ts">
  import { t } from '../core/i18n/i18n'
  import { addProfile } from '../core/storage/storage'
  import BackButton from './BackButton.svelte'
  import { AVATARS, app, enterParentFromProfiles, go, icon, store } from './state.svelte'
  import { speakOn } from './speakOn'

  let adding = $state(false)
  let name = $state('')
  let avatar = $state<string | null>(null)

  function choose(id: string) {
    store.update((s) => { s.activeProfileId = id })
    go({ name: 'home' })
  }

  /** Holding a player for 3 seconds opens the parent area (where players can be renamed and deleted). */
  const HOLD_MS = 3000
  let holdTimer: ReturnType<typeof setTimeout> | undefined
  let held = false
  function pressTile() {
    held = false
    holdTimer = setTimeout(() => { held = true; enterParentFromProfiles() }, HOLD_MS)
  }
  const releaseTile = () => clearTimeout(holdTimer)
  function tap(id: string) {
    if (held) { held = false; return }
    choose(id)
  }

  function create() {
    if (!avatar) return
    addProfile(store, name.trim(), avatar)
    go({ name: 'home' })
  }
</script>

<BackButton to={{ name: 'start' }} />
<main>
  {#if adding}
    <form onsubmit={(e) => { e.preventDefault(); create() }}>
      <input aria-label="Name" placeholder="Name" bind:value={name} maxlength="20" />
      <div class="avatars">
        {#each AVATARS as a}
          <button type="button" class="avatar" class:glow={avatar === a} aria-label={a} onclick={() => (avatar = a)}>
            <img src={icon(a)} alt="" />
          </button>
        {/each}
      </div>
      <button class="ok" type="submit" aria-label="OK" disabled={!avatar}><img src={icon('2705')} alt="" /></button>
    </form>
  {:else}
    <div class="grid">
      {#each app.save.profiles as p (p.id)}
        <button class="tile" data-testid="profile-{p.name}" onclick={() => tap(p.id)}
          onpointerdown={pressTile} onpointerup={releaseTile} onpointerleave={releaseTile} onpointercancel={releaseTile} oncontextmenu={(e) => e.preventDefault()}>
          <img src={icon(p.avatar)} alt="" />
          <span>{p.name}</span>
        </button>
      {/each}
      <button class="tile" aria-label={t('ui.new_profile')} data-testid="new-profile" onclick={() => (adding = true)}
        use:speakOn={['ui.new_profile']}>
        <span class="plus">+</span>
      </button>
    </div>
  {/if}
</main>

<style>
  main { height: 100%; display: grid; place-items: center; }
  .grid { display: flex; flex-wrap: wrap; gap: 48px; justify-content: center; max-width: 1400px; }
  .plus { font-size: 200px; line-height: 1; color: var(--brand-ink); }
  form { display: flex; flex-direction: column; align-items: center; gap: 40px; }
  input { font: inherit; font-size: 56px; padding: 16px 28px; border-radius: 32px; border: 6px solid var(--brand); text-align: center; width: 640px; }
  .avatars { display: grid; grid-template-columns: repeat(4, 180px); gap: 28px; }
  .avatar { width: 180px; height: 180px; border-radius: 40px; background: var(--card); color: var(--ink); display: grid; place-items: center; }
  .avatar img { width: 130px; height: 130px; }
  .ok { width: 160px; height: 160px; border-radius: 50%; background: var(--brand); display: grid; place-items: center; }
  .ok:disabled { opacity: 0.35; cursor: default; }
  .ok img { width: 100px; height: 100px; }
</style>
