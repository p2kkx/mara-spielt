<script lang="ts">
  import { onDestroy, onMount } from 'svelte'
    import { buildReport, filterClips, orderKeys, type Clip, type Rating } from './checkSounds'

  // Developer page for adults: listen to every clip in turn, press J (good) or N (bad),
  // then paste the report back to the developer. Nothing is stored.
  const base = import.meta.env.BASE_URL
  const query = new URLSearchParams(location.hash.split('?')[1] ?? '')
  const set = query.get('set') ?? 'default'
  const only = query.get('only')

  let clips = $state<Clip[]>([])
  let loadError = $state('')
  let idx = $state(0)
  let started = $state(false)
  let finished = $state(false)
  let ratings = $state<Record<string, Rating>>({})
  let player: HTMLAudioElement | null = null
  let copied = $state(false)

  const current = $derived(clips[idx])
  const report = $derived(buildReport(set, clips, ratings))
  const counts = $derived({
    good: Object.values(ratings).filter((r) => r === 'j').length,
    bad: Object.values(ratings).filter((r) => r === 'n').length,
  })

  onMount(async () => {
    try {
      if (set === 'default') {
        const manifest = (await (await fetch(`${base}audio/de/manifest.json`)).json()) as Record<string, string>
        const spoken = (await (await fetch(`${base}audio/de/spoken.json`)).json()) as Record<string, string>
        clips = orderKeys(Object.keys(manifest)).map((id) => ({ id, url: `audio/de/${id}.ogg`, text: spoken[id] ?? id }))
      } else {
        clips = (await (await fetch(`${base}audio-${set}/manifest.json`)).json()) as Clip[]
      }
      clips = filterClips(clips, only)
    } catch (e) {
      loadError = String(e)
    }
  })
  onDestroy(() => player?.pause())

  function play() {
    player?.pause()
    if (!current) return
    player = new Audio(base + current.url)
    void player.play().catch(() => {})
  }

  function go(to: number) {
    if (to >= clips.length) return finish()
    idx = Math.max(0, to)
    play()
  }

  function rate(r: Rating) {
    if (!current) return
    ratings[current.id] = r
    go(idx + 1)
  }

  function finish() {
    player?.pause()
    finished = true
  }

  function begin() {
    started = true
    play()
  }

  function onKey(e: KeyboardEvent) {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
    if (finished || !clips.length) return
    const k = e.key.toLowerCase()
    if (!started) {
      if (k === ' ' || k === 'enter') { e.preventDefault(); begin() }
      return
    }
    if (k === 'j') rate('j')
    else if (k === 'n') rate('n')
    else if (k === ' ' || k === 'r') { e.preventDefault(); play() }
    else if (k === 'arrowleft' || k === 'z') go(idx - 1)
    else if (k === 'e') finish()
  }

  async function copy() {
    await navigator.clipboard.writeText(report)
    copied = true
  }
</script>

<svelte:window onkeydown={onKey} />

<main>
  <h1>Sound-Check</h1>
  {#if loadError}
    <p class="err">Konnte die Liste nicht laden: {loadError}</p>
  {:else if !clips.length}
    <p>Lade …</p>
  {:else if finished}
    <p>Fertig. Kopiere den Bericht und füge ihn dem Entwickler ein.</p>
    <textarea readonly rows="18" value={report} data-testid="report"></textarea>
    <p>
      <button onclick={copy}>{copied ? 'Kopiert ✓' : 'Bericht kopieren'}</button>
      <button onclick={() => { finished = false; go(0) }}>Von vorn</button>
    </p>
  {:else if !started}
    <p>{clips.length} Aufnahmen (Set: {set}{only ? `, Filter: ${only}` : ''}). Jede wird automatisch abgespielt.</p>
    <p><b>J</b> = gut · <b>N</b> = schlecht · <b>Leertaste/R</b> = nochmal · <b>←/Z</b> = zurück · <b>E</b> = früher beenden</p>
    <button onclick={begin}>Start (oder Leertaste)</button>
  {:else}
    <p class="progress">{idx + 1} / {clips.length} · gut {counts.good} · schlecht {counts.bad}</p>
    <div class="clip" data-testid="clip" data-id={current.id}>
      <div class="text">{current.text}</div>
      <div class="id">{current.id}</div>
      {#if ratings[current.id]}<div class="was">bisher: {ratings[current.id] === 'j' ? 'gut' : 'schlecht'}</div>{/if}
    </div>
    <p>
      <button class="good" onclick={() => rate('j')}>J – gut</button>
      <button class="bad" onclick={() => rate('n')}>N – schlecht</button>
      <button onclick={play}>▶ nochmal</button>
      <button onclick={() => go(idx - 1)}>← zurück</button>
      <button onclick={finish}>Bericht jetzt</button>
    </p>
  {/if}
</main>

<style>
  main { font-family: system-ui, sans-serif; max-width: 52rem; margin: 1.5rem auto; padding: 0 1rem; }
  .clip { text-align: center; padding: 2rem; border: 2px solid #ddd; border-radius: 1rem; }
  .text { font-size: 2.6rem; font-weight: 600; }
  .id { color: #888; margin-top: 0.5rem; font-family: monospace; }
  .was { color: #888; margin-top: 0.5rem; }
  .progress { color: #555; }
  button { font-size: 1.1rem; padding: 0.5rem 1rem; margin-right: 0.5rem; cursor: pointer; }
  .good { background: #c8f0c8; }
  .bad { background: #f6c9c9; }
  textarea { width: 100%; font-family: monospace; font-size: 0.9rem; }
  .err { color: #b00; }
</style>
