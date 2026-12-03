<script lang="ts">
  import { t } from '../core/i18n/i18n'
  import { addProfile } from '../core/storage/storage'
  import BackButton from './BackButton.svelte'
  import { iconIn } from '../core/img'
  import { AVATARS, app, effectiveIconSet, effectiveTheme, enterParentFromProfiles, go, icon, store } from './state.svelte'
  import type { IconSet, Theme } from '../core/storage/schema'
  import { speakOn } from './speakOn'

  let adding = $state(false)
  let name = $state(t('profile.default')) // preset, so that OK works at once; the player can type another name
  let avatar = $state<string | null>('1F984') // the unicorn is preselected
  // The look of the new player: starts with what is in use now; the picture sets are shown with four example icons each.
  let theme = $state<Theme>(effectiveTheme())
  let iconSet = $state<IconSet>(effectiveIconSet())
  const THEMES: Theme[] = ['pink', 'blue']
  const SETS: { id: IconSet; dir: string }[] = [{ id: 'new', dir: 'icons-new' }, { id: 'old', dir: 'icons' }]
  // The chosen colour shows at once (name frame, buttons, background) while the player is being made; the app's colour comes back when the form closes.
  $effect(() => {
    if (!adding) return
    document.documentElement.dataset.theme = theme
    return () => { document.documentElement.dataset.theme = effectiveTheme() }
  })
  const EXAMPLES = ['1F984', '1F34E', '1F69C', '1F98A']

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
    addProfile(store, name.trim() || t('profile.default'), avatar, { theme, iconSet })
    go({ name: 'home' })
  }
</script>

<BackButton to={{ name: 'start' }} />
<main>
  {#if adding}
    <form onsubmit={(e) => { e.preventDefault(); create() }}>
      <input aria-label="Name" placeholder="Name" bind:value={name} maxlength="20" onfocus={(e) => e.currentTarget.select()} />
      <div class="avatars">
        {#each AVATARS as a}
          <button type="button" class="avatar" class:glow={avatar === a} aria-label={a} onclick={() => (avatar = a)}>
            <img src={iconIn(iconSet === 'old' ? 'icons' : 'icons-new', a)} alt="" />
          </button>
        {/each}
      </div>
      <div class="looks">
        <div class="row" role="radiogroup" aria-label={t('parent.theme')}>
          {#each THEMES as th (th)}
            <button type="button" class="look swatch {th}" class:glow={theme === th} data-testid="new-theme-{th}" aria-label={t(`parent.theme.${th}`)} onclick={() => (theme = th)}>
              <span class="dot"></span><span class="dot soft"></span><span class="label">{t(`parent.theme.${th}`)}</span>
            </button>
          {/each}
        </div>
        <div class="row" role="radiogroup" aria-label={t('parent.icons')}>
          {#each SETS as s (s.id)}
            <button type="button" class="look" class:glow={iconSet === s.id} data-testid="new-icons-{s.id}" aria-label={t(`parent.icons.${s.id}`)} onclick={() => (iconSet = s.id)}>
              {#each EXAMPLES as e (e)}<img src={iconIn(s.dir, e)} alt="" />{/each}
              <span class="label">{t(`parent.icons.${s.id}`)}</span>
            </button>
          {/each}
        </div>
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
  form { display: flex; flex-direction: column; align-items: center; gap: 22px; }
  input { font: inherit; font-size: 48px; padding: 10px 28px; border-radius: 32px; border: 6px solid var(--brand); text-align: center; width: 640px; }
  .avatars { display: grid; grid-template-columns: repeat(6, 140px); gap: 18px; }
  .avatar { width: 140px; height: 140px; border-radius: 40px; background: var(--card); color: var(--ink); display: grid; place-items: center; }
  .avatar img { width: 104px; height: 104px; }
  /* the chosen one is framed thinly in the colour in use (a colour example in its own colour) instead of the yellow glow */
  .avatar.glow, .look.glow { box-shadow: 0 0 0 5px var(--brand); }
  .swatch.glow { box-shadow: 0 0 0 5px var(--c); }
  .looks { margin-bottom: 28px; }
  .looks { display: flex; flex-direction: column; gap: 16px; }
  .row { display: flex; gap: 28px; justify-content: center; }
  .look { display: flex; align-items: center; gap: 10px; padding: 8px 22px; border-radius: 40px; background: var(--card); color: var(--ink); font: inherit; font-size: 40px; }
  .look img { width: 64px; height: 64px; }
  .look .label { margin-left: 8px; }
  /* colour examples are drawn in their own colours, whatever theme is on now */
  .dot { width: 56px; height: 56px; border-radius: 50%; background: var(--c); }
  .dot.soft { background: var(--s); margin-left: -30px; }
  .swatch.pink { --c: #ff5fa2; --s: #ffd6e8; }
  .swatch.blue { --c: #5ec8f2; --s: #cfefff; }
  .ok { width: 120px; height: 120px; border-radius: 50%; background: var(--brand); display: grid; place-items: center; }
  .ok:disabled { opacity: 0.35; cursor: default; }
  .ok img { width: 76px; height: 76px; }
</style>
