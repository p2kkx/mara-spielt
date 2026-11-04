<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { fade } from 'svelte/transition'
  import { speakOn } from '../../app/speakOn'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import { NOTE_COLORS, degreeOfKey, noteName, playNote, scaleMidi } from '../shared/music'
  import type { GameApi } from '../types'
  import { askSpeech, hintSpeech, keyMatches, makeRound, noteY, winSpeech, type Round } from './logic'
  import Piano from './Piano.svelte'
  import Stave, { type StaveNote } from './Stave.svelte'

  let { level, api }: { level: number; api: GameApi } = $props()
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

  let round = $state<Round | null>(untrack(() => (level === 1 ? null : makeRound(level, api.rng))))
  let progress = $state(0) // level 4: notes of the tune played so far
  let shown = $state<string | null>(null) // level 1: the name of the last note
  let lit = $state<number | null>(null) // level 1: the note and key that sound
  let glowName = $state<string | null>(null) // keys with this note name glow
  let busy = false
  let celebrations = $state(0)
  let offer = $state(false)
  let alive = true

  const KEYS = [0, 1, 2, 3, 4, 5, 6, 7]
  const noteX1 = (i: number) => 480 + i * 120

  function begin() {
    progress = 0; glowName = null
    api.speak(round ? askSpeech(round) : ['notes.ask.1'])
  }
  onMount(begin)
  onDestroy(() => { alive = false })

  async function solved() {
    busy = true
    celebrations++
    const { offerNextLevel } = api.success()
    api.speak(winSpeech(round!, api.rng))
    await sleep(2400)
    if (!alive) return
    busy = false
    if (offerNextLevel) offer = true
    else next()
  }
  function next() {
    round = makeRound(level, api.rng, round!.id)
    begin()
  }

  function press(degree: number) {
    if (busy || offer) return
    if (!round) {
      playNote(scaleMidi(degree), { instrument: 'bell', dur: 0.6 })
      shown = noteName(degree)
      lit = degree
      api.speak([`notes.say.${shown}`])
      return
    }
    const want = round.kind === 'find' ? round.degree : round.tune.notes[progress]
    // a typed letter has one key only: it plays in the octave of the note that is asked for
    const pitch = keyMatches(want, degree) ? want : degree
    playNote(scaleMidi(pitch), { instrument: 'bell', dur: 0.6 })
    if (keyMatches(want, degree)) {
      glowName = null
      api.jingle('pop')
      if (round.kind === 'find') void solved()
      else if (++progress === round.tune.notes.length) void solved()
    } else {
      api.jingle('gentle')
      api.speak(hintSpeech(round))
      glowName = noteName(want)
    }
  }

  function keydown(e: KeyboardEvent) {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
    const d = degreeOfKey(e.key)
    if (d !== null) press(d)
  }

  const staveNotes = $derived.by((): StaveNote[] => {
    if (!round) return KEYS.map((d) => ({ x: noteX1(d), d, color: NOTE_COLORS[noteName(d)], halo: lit === d }))
    if (round.kind === 'find') return [{ x: 800, d: round.degree, color: round.colored ? NOTE_COLORS[noteName(round.degree)] : '#333' }]
    const step = Math.min(110, 880 / (round.tune.notes.length - 1))
    return round.tune.notes.map((d, i) => ({ x: 440 + i * step, d, color: NOTE_COLORS[noteName(d)], halo: i === progress, faded: i < progress }))
  })
</script>


<svelte:window onkeydown={keydown} />
<main data-testid="notes" data-level={level} data-kind={round?.kind ?? 'free'} data-degree={round?.kind === 'find' ? round.degree : ''} data-next={round?.kind === 'tune' ? round.tune.notes[progress] ?? '' : ''} data-tune={round?.kind === 'tune' ? round.tune.id : ''}>
  <Stave notes={staveNotes} />

  {#if !round}
    {#each KEYS as d (d)}
      <button class="hit" style:left="{noteX1(d) - 45}px" style:top="{noteY(d) - 38}px" data-testid="note-{d}" aria-label={noteName(d)} use:speakOn={[`notes.say.${noteName(d)}`]} onclick={() => press(d)}></button>
    {/each}
    <div class="name" data-testid="name">{shown ?? ''}</div>
  {/if}

  <Piano onpress={press} {lit} {glowName} />

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
  {#if offer}
    <NextLevelOffer onstay={() => { offer = false; next() }} onharder={() => api.goLevel(level + 1)} />
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; }
  .hit { position: absolute; width: 90px; height: 76px; background: transparent; border-radius: 40px; }
  .hit:hover { background: rgba(255, 216, 74, 0.35); }
  .name { position: absolute; left: 0; right: 0; top: 200px; text-align: center; font-size: 110px; font-weight: 700; color: var(--brand); height: 130px; }
</style>
