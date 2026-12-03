<script lang="ts">
  import { onMount } from 'svelte'
  import { games } from '../games/registry'
  import Celebration from '../games/shared/Celebration.svelte'
  import { CELEBRATION_VARIANTS, type CelebrationVariant } from '../games/shared/celebrationVariants'
  import { INSTRUMENTS, playNote, scaleMidi } from '../games/shared/music'
  import subjects from '../../scripts/icon_subjects.json'
  import deferred from '../locales/de/deferred.json'
  import { spokenText, t } from '../core/i18n/i18n'
  import BackButton from './BackButton.svelte'
  import { audio, go, icon } from './state.svelte'

  /** A page for the developer (only for a player named Debug): look at every asset to find the bad ones. */
  const TABS = ['games', 'icons', 'animations', 'audio', 'images', 'sounds'] as const
  type Tab = (typeof TABS)[number]
  let tab = $state<Tab>('games')
  let filter = $state('')

  // ---- icons
  const iconCodes = Object.entries(subjects as Record<string, string>)
  const shownIcons = $derived(iconCodes.filter(([code, subject]) => !filter || code.toLowerCase().includes(filter.toLowerCase()) || subject.toLowerCase().includes(filter.toLowerCase())))

  // ---- animations: a tile starts the animation over the whole screen, like in the game
  let playing = $state<CelebrationVariant | null>(null)
  let nonce = $state(0)
  const startAnimation = (v: CelebrationVariant) => { playing = v; nonce++ }

  // ---- audio
  const base = import.meta.env.BASE_URL
  let clips = $state<{ key: string; text: string }[]>([])
  let flagged = $state<Set<string>>(new Set())
  let copied = $state(false)
  const FLAGS = 'mara-spielt.debugFlags'
  try { flagged = new Set(JSON.parse(localStorage.getItem(FLAGS) ?? '[]')) } catch { /* private mode */ }
  onMount(async () => {
    try {
      const manifest = (await (await fetch(`${base}audio/de/manifest.json`)).json()) as Record<string, string>
      const spoken = (await (await fetch(`${base}audio/de/spoken.json`)).json()) as Record<string, string>
      clips = Object.keys(manifest).sort().map((key) => ({ key, text: spoken[key] ?? spokenText(key) ?? '' }))
    } catch { clips = [] }
  })
  /** Every text the game can say has to have a clip, except the ones that are deliberately left out (deferred.json). */
  let expected = $state<string[]>([])
  const missing = $derived(expected.filter((k) => !clips.some((c) => c.key === k)))
  onMount(async () => {
    try {
      const texts = (await (await fetch(`${base}audio/de/texts.json`)).json()) as Record<string, string>
      const skip = new Set(deferred as string[])
      expected = Object.keys(texts).filter((k) => !skip.has(k))
    } catch { expected = [] }
  })
  const clipSet = $derived(new Set(clips.map((c) => c.key)))
  const shownClips = $derived(clips.filter((c) => !filter || c.key.toLowerCase().includes(filter.toLowerCase()) || c.text.toLowerCase().includes(filter.toLowerCase())))

  // The clips as a tree by their key: "level.melody.5" lives under level > melody.
  interface Node { name: string; path: string; children: Node[]; clips: { key: string; text: string; label: string }[]; count: number }
  function buildTree(list: { key: string; text: string }[]): Node[] {
    const root: Node = { name: '', path: '', children: [], clips: [], count: 0 }
    for (const c of list) {
      const parts = c.key.split('.')
      let node = root
      // two levels of folders at most; the rest of the key is the label of the clip
      const depth = Math.min(2, parts.length - 1)
      for (let i = 0; i < depth; i++) {
        let child = node.children.find((x) => x.name === parts[i])
        if (!child) { child = { name: parts[i], path: parts.slice(0, i + 1).join('.'), children: [], clips: [], count: 0 }; node.children.push(child) }
        child.count++
        node = child
      }
      node.clips.push({ ...c, label: parts.slice(depth).join('.') })
    }
    return root.children
  }
  const tree = $derived(buildTree(shownClips))
  // Only the rows of an opened folder are rendered: 1600 rows at once make the page sluggish.
  let opened = $state<Record<string, boolean>>({})
  const isOpen = (path: string) => opened[path] === true || filter !== ''
  const flaggedIn = (n: Node): number => n.clips.filter((c) => flagged.has(c.key)).length + n.children.reduce((a, c) => a + flaggedIn(c), 0)

  // "Check the files": ask the server for every clip, so that a clip that is in the list but not on the disk shows up.
  let checking = $state(false)
  let checked = $state(0)
  let broken = $state<string[]>([])
  async function verifyFiles() {
    checking = true
    checked = 0
    broken = []
    const keys = clips.map((c) => c.key)
    let next = 0
    const worker = async () => {
      while (next < keys.length) {
        const key = keys[next++]
        try {
          const r = await fetch(`${base}audio/de/${key}.ogg`, { method: 'HEAD' })
          if (!r.ok) broken = [...broken, key]
        } catch { broken = [...broken, key] }
        checked++
      }
    }
    await Promise.all(Array.from({ length: 12 }, worker))
    checking = false
  }
  function toggleFlag(key: string) {
    const next = new Set(flagged)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    flagged = next
    try { localStorage.setItem(FLAGS, JSON.stringify([...next])) } catch { /* private mode */ }
  }
  async function copyFlags() {
    try { await navigator.clipboard.writeText([...flagged].sort().join('\n')); copied = true; setTimeout(() => (copied = false), 1500) } catch { /* no clipboard */ }
  }

  // ---- images of the content folder (colouring pages, puzzle pictures ...), grouped by folder
  const files = import.meta.glob('/src/content/**/*.{png,jpg,jpeg,webp,svg}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
  interface Pic { url: string; name: string }
  interface Dir { name: string; path: string; dirs: Dir[]; pics: Pic[]; count: number }
  /** The pictures as a tree of their folders, like the clips. */
  const picTree = ((): Dir[] => {
    const root: Dir = { name: '', path: '', dirs: [], pics: [], count: 0 }
    for (const [path, url] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
      const parts = path.replace('/src/content/', '').split('/').slice(0, -1)
      let node = root
      parts.forEach((name, i) => {
        let child = node.dirs.find((d) => d.name === name)
        if (!child) { child = { name, path: parts.slice(0, i + 1).join('/'), dirs: [], pics: [], count: 0 }; node.dirs.push(child) }
        child.count++
        node = child
      })
      node.pics.push({ url, name: path.split('/').pop()!.replace(/\.[^.]+$/, '') })
    }
    return [...root.dirs, ...(root.pics.length ? [{ ...root, name: '(top level)', path: '.', count: root.pics.length }] : [])]
  })()
  // One picture shown large over the whole page; a click on it puts it back.
  let zoom = $state<Pic | null>(null)
  /** The pictures next to the zoomed one (same folder or icon list): the arrow keys step through them. */
  let zoomList: Pic[] = []
  function show(list: Pic[], p: Pic) { zoomList = list; zoom = p }
  function zoomKey(e: KeyboardEvent) {
    if (!zoom) return
    if (e.key === 'Escape') { zoom = null; return }
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!d) return
    e.preventDefault()
    const i = zoomList.findIndex((p) => p.url === zoom!.url)
    zoom = zoomList[(i + d + zoomList.length) % zoomList.length] ?? zoom
  }

  const JINGLES = ['success', 'levelUp', 'gentle', 'pop', 'match'] as const
</script>

<svelte:window onkeydown={zoomKey} />

{#snippet folder(d: Dir, level: number)}
  <details class="node" class:sub={level > 0} data-testid="debug-dir-{d.path}">
    <summary>{d.name} <span class="n">({d.count})</span></summary>
    {#each d.dirs as c (c.path)}{@render folder(c, level + 1)}{/each}
    {#if d.pics.length}
      <div class="grid pics">
        {#each d.pics as p (p.url)}<button class="thumb" title={p.name} data-testid="debug-pic-{p.name}" onclick={() => show(d.pics, p)}><img class="pic" src={p.url} alt="" loading="lazy" /><span class="pname">{p.name}</span></button>{/each}
      </div>
    {/if}
  </details>
{/snippet}

{#snippet clipRow(c: { key: string; text: string; label: string })}
  <div class="clip" class:flag={flagged.has(c.key)} class:gone={!clipSet.has(c.key)}>
    <button class="play" aria-label="play {c.key}" onclick={() => void audio.speak([c.key])}>▶</button>
    <code title={c.key}>{c.label}</code><span>{c.text}</span>
    <button class="mark" aria-label="flag {c.key}" onclick={() => toggleFlag(c.key)}>{flagged.has(c.key) ? '⚑' : '⚐'}</button>
  </div>
{/snippet}

<BackButton to={{ name: 'profiles' }} />
<main data-testid="debug-page">
  <h1>Debug: assets</h1>
  <nav>
    {#each TABS as x (x)}<button class:on={tab === x} data-testid="debug-tab-{x}" onclick={() => { tab = x; filter = '' }}>{x}</button>{/each}
  </nav>

  <section class="body">
    {#if tab === 'games'}
      <p>{games.length} games; unfinished ones are marked. A tile opens the level.</p>
      {#each games as g (g.id)}
        <div class="row">
          <button class="tile-s" onclick={() => go({ name: 'levels', gameId: g.id })}><img src={icon(g.icon)} alt="" /><span>{t(g.titleKey)}{g.unfinished ? ' (unfinished)' : ''}</span></button>
          {#each g.levels as l (l.id)}
            <button class="tile-s small" data-testid="debug-level-{g.id}-{l.id}" onclick={() => go({ name: 'game', gameId: g.id, level: l.id })}><img src={icon(l.icon)} alt="" /><span>{l.id}</span></button>
          {/each}
        </div>
      {/each}
    {:else if tab === 'icons'}
      <div class="bar">
        <input type="search" placeholder="filter by code or subject" bind:value={filter} data-testid="debug-icon-filter" />
        <span data-testid="debug-icon-count">{shownIcons.length} / {iconCodes.length} icons</span>
      </div>
      <p>Each icon with the subject it was made from and its code (the file name). Regenerate one with <code>python3 scripts/generate_icons.py --only CODE</code>.</p>
      <div class="grid">
        {#each shownIcons as [code, subject] (code)}
          <button class="card" title={subject} data-testid="debug-icon-{code}" onclick={() => show(shownIcons.map(([c]) => ({ url: icon(c), name: c })), { url: icon(code), name: code })}><img src={icon(code)} alt="" loading="lazy" /><span class="name">{subject.length > 48 ? subject.slice(0, 46) + '…' : subject}</span><code>{code}</code></button>
        {/each}
      </div>
    {:else if tab === 'animations'}
      <p>{CELEBRATION_VARIANTS.length} winning animations. A tile shows it over the whole page, a click ends it.</p>
      <div class="grid wide">
        {#each CELEBRATION_VARIANTS as v (v)}
          <button class="card" data-testid="debug-anim-{v}" onclick={() => startAnimation(v)}><span class="big">▶</span><code>{v}</code></button>
        {/each}
      </div>
    {:else if tab === 'audio'}
      <div class="bar">
        <input type="search" placeholder="filter by key or text" bind:value={filter} data-testid="debug-audio-filter" />
        <span data-testid="debug-audio-count">{shownClips.length} / {clips.length} clips, {flagged.size} flagged</span>
        <button onclick={copyFlags}>{copied ? 'copied' : 'copy flagged keys'}</button>
        <button onclick={() => go({ name: 'check-sounds' })}>listen through (J / N)</button>
        <button data-testid="debug-verify" onclick={verifyFiles} disabled={checking}>{checking ? `checking ${checked} / ${clips.length}` : 'check the files'}</button>
      </div>
      <div class="status" class:bad={missing.length > 0 || broken.length > 0} data-testid="debug-audio-status">
        {#if missing.length === 0 && broken.length === 0}✓ every text has a clip{checked > 0 && !checking ? `, all ${checked} files answer` : ''}{:else}✗ {missing.length} texts without a clip, {broken.length} clips without a file{/if}
      </div>
      {#if missing.length > 0}
        <details class="node" open><summary class="missing">missing ({missing.length})</summary>{#each missing as k (k)}<div class="clip"><span></span><code>{k}</code><span>no clip</span><span></span></div>{/each}</details>
      {/if}
      {#if broken.length > 0}
        <details class="node" open><summary class="missing">no file ({broken.length})</summary>{#each broken as k (k)}<div class="clip"><span></span><code>{k}</code><span>no file</span><span></span></div>{/each}</details>
      {/if}
      {#each tree as top (top.path)}
        <details class="node" open={isOpen(top.path)} ontoggle={(e) => (opened[top.path] = e.currentTarget.open)} data-testid="debug-node-{top.path}">
          <summary>{top.name} <span class="n">({top.count}{flaggedIn(top) ? `, ${flaggedIn(top)} flagged` : ''})</span></summary>
          {#if isOpen(top.path)}
            {#each top.clips as c (c.key)}
              {@render clipRow(c)}
            {/each}
            {#each top.children as sub (sub.path)}
              <details class="node sub" open={isOpen(sub.path)} ontoggle={(e) => (opened[sub.path] = e.currentTarget.open)}>
                <summary>{sub.name} <span class="n">({sub.count}{flaggedIn(sub) ? `, ${flaggedIn(sub)} flagged` : ''})</span></summary>
                {#if isOpen(sub.path)}
                  {#each sub.clips as c (c.key)}
                    {@render clipRow(c)}
                  {/each}
                {/if}
              </details>
            {/each}
          {/if}
        </details>
      {/each}
    {:else if tab === 'images'}
      <p>Pictures from <code>src/content</code> in a tree of their folders. A click enlarges one, a second click makes it small again.</p>
      {#each picTree as d (d.path)}{@render folder(d, 0)}{/each}
    {:else}
      <p>Jingles and instruments: a click plays the sound.</p>
      <div class="list">
        {#each JINGLES as j (j)}
          <div class="sound"><button class="note" aria-label="play {j}" onclick={() => audio.jingle(j)}>♫</button><code>jingle: {j}</code></div>
        {/each}
        {#each INSTRUMENTS as i (i)}
          <div class="sound"><button class="note" aria-label="play {i}" onclick={() => playNote(scaleMidi(4), { instrument: i, dur: 0.6, hold: true })}>♫</button><code>instrument: {i}</code></div>
        {/each}
      </div>
    {/if}
  </section>

  {#if zoom}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="zoom" data-testid="debug-zoom" onclick={() => (zoom = null)}><img src={zoom.url} alt="" /><span class="zname">{zoom.name}</span></div>
  {/if}

  {#if playing}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="cover" data-testid="debug-cover" onclick={() => (playing = null)}>
      {#key nonce}<Celebration force={playing} />{/key}
      <span class="hint">click to close ({playing})</span>
    </div>
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; padding: 24px 150px 24px 150px; box-sizing: border-box; display: flex; flex-direction: column; gap: 14px; }
  h1 { margin: 0; font-size: 44px; color: var(--brand-text); }
  nav { display: flex; gap: 10px; flex-wrap: wrap; }
  nav button, .bar button, .folder { padding: 10px 22px; border-radius: 20px; background: var(--card); color: var(--ink); font-size: 26px; box-shadow: 0 5px 0 var(--brand-soft); }
  nav button.on { background: #ffe38a; box-shadow: 0 5px 0 #f5a000; }
  .body { flex: 1; min-height: 0; overflow: auto; -webkit-user-select: text; user-select: text; padding-bottom: 20px; }
  p { font-size: 26px; margin: 6px 0 14px; }
  code { font-size: 22px; }
  .row { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; flex-wrap: wrap; }
  .tile-s { display: flex; align-items: center; gap: 10px; padding: 8px 18px 8px 10px; border-radius: 22px; background: var(--card); color: var(--ink); font-size: 26px; box-shadow: 0 5px 0 var(--brand-soft); }
  .tile-s img { width: 64px; height: 64px; }
  .tile-s.small { padding: 8px 14px 8px 8px; }
  .tile-s.small img { width: 52px; height: 52px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px; }
  .grid.wide { grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); }
  .grid.pics { grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 8px; margin: 6px 0 10px; }
  .card { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 10px; border-radius: 20px; background: var(--card); color: var(--ink); box-shadow: 0 5px 0 var(--brand-soft); }
  .card img { width: 120px; height: 120px; background: repeating-conic-gradient(#eee 0 25%, #fff 0 50%) 0 0 / 20px 20px; border-radius: 12px; }
  .name { font-size: 18px; line-height: 1.15; text-align: center; min-height: 42px; }
  .big { font-size: 60px; }
  .thumb { padding: 0; background: none; border-radius: 10px; display: flex; flex-direction: column; gap: 2px; }
  .pname { font-size: 15px; line-height: 1.15; color: var(--ink); word-break: break-all; text-align: center; }
  .zname { position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%); font-size: 28px; color: #fff; background: rgba(0, 0, 0, 0.55); padding: 4px 18px; border-radius: 14px; }
  .pic { width: 100%; height: 160px; object-fit: contain; background: #fff; border-radius: 10px; }
  .zoom { position: absolute; inset: 0; z-index: 190; background: rgba(20, 10, 30, 0.88); display: grid; place-items: center; cursor: zoom-out; }
  .zoom img { max-width: 94%; max-height: 94%; background: repeating-conic-gradient(#eee 0 25%, #fff 0 50%) 0 0 / 30px 30px; border-radius: 14px; }
  .bar { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; margin-bottom: 10px; font-size: 24px; }
  .bar input { font-size: 26px; padding: 8px 14px; border-radius: 14px; border: 3px solid var(--brand-soft); width: 360px; }
  .list { display: flex; flex-direction: column; gap: 6px; }
  .clip { display: grid; grid-template-columns: 70px 380px 1fr 70px; align-items: center; gap: 10px; background: var(--card); color: var(--ink); border-radius: 14px; padding: 4px 10px; font-size: 24px; }
  .clip.flag { background: #ffd9d4; }
  .clip button { font-size: 28px; padding: 4px 0; border-radius: 12px; background: var(--brand-soft); }
  /* Every level has the same solid card colour with the text colour of the theme (never a see-through white on white), and a stripe tells the levels apart. */
  .node { margin: 4px 0; border-radius: 14px; background: var(--card); color: var(--ink); padding: 2px 10px; font-size: 26px; border-left: 8px solid var(--brand); }
  .node.sub { margin-left: 18px; border-left-color: var(--brand-soft); }
  .node summary { cursor: pointer; padding: 6px 0; font-weight: 600; color: var(--ink); }
  .node .n { color: var(--ink); opacity: 0.65; font-weight: 400; }
  .missing { color: #c62828; }
  .status { font-size: 26px; font-weight: 600; color: #2e7d32; margin: 4px 0 8px; }
  .status.bad { color: #c62828; }
  .sound { display: flex; align-items: center; gap: 14px; background: var(--card); color: var(--ink); border-radius: 14px; padding: 4px 10px; font-size: 24px; }
  .note { font-size: 40px; width: 80px; border-radius: 12px; background: var(--brand-soft); padding: 2px 0; }
  .folder { text-align: left; }
  .folder span { opacity: 0.6; }
  .cover { position: absolute; inset: 0; z-index: 200; background: var(--bg, #fff4fa); }
  .hint { position: absolute; left: 50%; bottom: 20px; transform: translateX(-50%); font-size: 28px; opacity: 0.6; }
</style>
