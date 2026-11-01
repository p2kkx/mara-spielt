<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import { fade } from 'svelte/transition'
  import { speakOn } from '../../app/speakOn'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import { NOTE_COLORS, degreeOfKey, noteName, playNote, scaleMidi } from '../shared/music'
  import type { GameApi } from '../types'
  import { STAVE, askSpeech, hintSpeech, keyMatches, makeRound, needsLedger, noteY, winSpeech, type Round } from './logic'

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
  const keyX = (i: number) => 200 + i * 150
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

  const stemDown = (d: number) => noteY(d) < STAVE.bottom - 2 * STAVE.step * 2
</script>

{#snippet note(x: number, d: number, color: string, halo: boolean, faded = false)}
  <g opacity={faded ? 0.45 : 1}>
    {#if halo}<circle cx={x} cy={noteY(d)} r="46" fill="#ffd84a" opacity="0.8" class="pulse" />{/if}
    {#if needsLedger(d)}<line x1={x - 40} x2={x + 40} y1={noteY(d)} y2={noteY(d)} stroke="#333" stroke-width="5" />{/if}
    {#if stemDown(d)}
      <line x1={x - 25} x2={x - 25} y1={noteY(d)} y2={noteY(d) + 110} stroke="#333" stroke-width="6" />
    {:else}
      <line x1={x + 25} x2={x + 25} y1={noteY(d)} y2={noteY(d) - 110} stroke="#333" stroke-width="6" />
    {/if}
    <ellipse cx={x} cy={noteY(d)} rx="28" ry="20" transform="rotate(-20 {x} {noteY(d)})" fill={color} stroke="#333" stroke-width="5" />
  </g>
{/snippet}

<svelte:window onkeydown={keydown} />
<main data-testid="notes" data-level={level} data-kind={round?.kind ?? 'free'} data-degree={round?.kind === 'find' ? round.degree : ''} data-next={round?.kind === 'tune' ? round.tune.notes[progress] ?? '' : ''} data-tune={round?.kind === 'tune' ? round.tune.id : ''}>
  <svg class="stave" viewBox="0 0 1600 1000" aria-hidden="true">
    {#each [0, 1, 2, 3, 4] as i}<line x1={STAVE.left} x2={STAVE.right} y1={STAVE.bottom - i * STAVE.step * 2} y2={STAVE.bottom - i * STAVE.step * 2} stroke="#333" stroke-width="4" />{/each}
    <line x1={STAVE.left} x2={STAVE.left} y1={STAVE.bottom - 160} y2={STAVE.bottom} stroke="#333" stroke-width="6" />
    <!-- treble clef, drawn as a path: it curls around the G line -->
    <g transform="translate(290 {STAVE.bottom - 205}) scale(1.35)" fill="none" stroke="#333" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M32 112 C 16 98 14 78 32 70 C 50 64 58 84 44 96 C 34 104 20 98 22 86" transform="translate(-4 4)" />
      <path d="M36 4 C 50 18 46 44 36 66 C 30 80 32 110 32 140 C 32 158 12 160 10 146 C 10 136 24 134 26 146" />
    </g>
    {#if !round}
      {#each KEYS as d (d)}{@render note(noteX1(d), d, NOTE_COLORS[noteName(d)], lit === d)}{/each}
    {:else if round.kind === 'find'}
      {#key round}
        {@render note(800, round.degree, round.colored ? NOTE_COLORS[noteName(round.degree)] : '#333', false)}
      {/key}
    {:else}
      {@const n = round.tune.notes.length}
      {@const step = Math.min(110, 880 / (n - 1))}
      {#each round.tune.notes as d, i (i)}
        {@render note(440 + i * step, d, NOTE_COLORS[noteName(d)], i === progress, i < progress)}
      {/each}
    {/if}
  </svg>

  {#if !round}
    {#each KEYS as d (d)}
      <button class="hit" style:left="{noteX1(d) - 45}px" style:top="{noteY(d) - 38}px" data-testid="note-{d}" aria-label={noteName(d)} use:speakOn={[`notes.say.${noteName(d)}`]} onclick={() => press(d)}></button>
    {/each}
    <div class="name" data-testid="name">{shown ?? ''}</div>
  {/if}

  <div class="piano">
    {#each KEYS as d (d)}
      <button
        class="key"
        class:lit={lit === d}
        class:glow={glowName === noteName(d)}
        style:left="{keyX(d)}px"
        style:background={NOTE_COLORS[noteName(d)]}
        data-testid="key-{d}"
        aria-label={noteName(d)}
        use:speakOn={[`notes.say.${noteName(d)}`]}
        onclick={() => press(d)}
      >{noteName(d)}</button>
    {/each}
  </div>

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
  {#if offer}
    <NextLevelOffer onstay={() => { offer = false; next() }} onharder={() => api.goLevel(level + 1)} />
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; }
  .stave { position: absolute; inset: 0; width: 1600px; height: 1000px; pointer-events: none; }
  :global(.pulse) { animation: halo 0.9s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
  .hit { position: absolute; width: 90px; height: 76px; background: transparent; border-radius: 40px; }
  .hit:hover { background: rgba(255, 216, 74, 0.35); }
  .name { position: absolute; left: 0; right: 0; top: 200px; text-align: center; font-size: 110px; font-weight: 700; color: var(--brand); height: 130px; }
  .piano { position: absolute; inset: 0; pointer-events: none; }
  .key { position: absolute; top: 700px; width: 144px; height: 230px; border-radius: 0 0 28px 28px; color: #fff; font-size: 72px; font-weight: 700; text-shadow: 0 3px 0 rgba(0, 0, 0, 0.3); box-shadow: inset 0 -14px 0 rgba(0, 0, 0, 0.18), 0 6px 0 rgba(0, 0, 0, 0.15); display: grid; align-items: end; justify-items: center; padding-bottom: 20px; pointer-events: auto; }
  .key:active { transform: translateY(6px); }
  .key.lit { filter: brightness(1.25) saturate(1.2); transform: translateY(6px); }
  .key.glow { animation: pulse 0.8s ease-in-out infinite; outline: 10px solid #ffe38a; z-index: 1; }
  @keyframes pulse { 50% { transform: scale(1.06); } }
  @keyframes halo { 50% { transform: scale(1.18); } }
</style>
