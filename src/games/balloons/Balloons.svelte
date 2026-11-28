<script lang="ts">
  import { praiseKey } from '../shared/praise'
  import { onDestroy, onMount, untrack } from 'svelte'
  import { icon } from '../../core/img'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import type { GameApi } from '../types'
  import { BALLOON, LEVELS, NEEDED, SKY, askSpeech, hintSpeech, hitsForTarget, popSpeech, labelPool, pickLabel, spawn, step, type Balloon } from './logic'
  import { sleep } from '../../core/sleep'

  let { level, api }: { level: number; api: GameApi } = $props()

  const spec = untrack(() => LEVELS[level - 1])
  const speedParam = untrack(() => api.param('speed'))
  /** `?speed=0` freezes balloons on a grid (tests); another number sets the speed. */
  const speed = speedParam === null ? spec.speed : Number(speedParam)
  const frozen = speed === 0
  const MAX = frozen ? 12 : 7

  let balloons = $state<Balloon[]>([])
  let target = $state<string | null>(null)
  let correct = 0
  let need = NEEDED // balloons to pop before the asked label changes
  let total = 0 // right balloons since the last star (rotating levels)
  let pops = 0
  let wrongStreak = 0
  let wobble = $state<number | null>(null)
  let glowTargets = $state(false)
  let celebrations = $state(0)
  let offer = $state(false)
  let paused = false
  let nextId = 0
  let slot = 0
  let spawnClock = 0
  let frame = 0
  let last = 0
  let alive = true

  function newTarget() {
    const pool = labelPool(level).filter((l) => l !== target)
    target = pool[Math.floor(api.rng() * pool.length)]
    correct = 0
    need = hitsForTarget(spec, api.rng)
    api.speak(askSpeech(target))
  }

  onMount(() => {
    if (spec.targets) newTarget()
    else api.speak(['balloons.start'])
    last = performance.now()
    frame = requestAnimationFrame(tick)
  })
  onDestroy(() => { alive = false; cancelAnimationFrame(frame) })

  function addBalloon() {
    const onScreen = balloons.some((b) => b.label === target)
    const b = spawn(nextId++, pickLabel(level, spec.targets ? target : null, onScreen, api.rng), api.rng)
    if (frozen) {
      // A fixed grid so tests can click without balloons overlapping or moving.
      const s = slot++ % MAX
      b.x = 60 + (s % 6) * 255
      b.y = 160 + Math.floor(s / 6) * 300
    }
    balloons = [...balloons, b]
  }

  function tick(now: number) {
    if (!alive) return
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    if (!paused && !offer) {
      balloons = step(balloons, dt, speed).balloons
      spawnClock += dt * 1000
      if (spawnClock >= spec.interval && balloons.length < MAX) {
        spawnClock = 0
        addBalloon()
      }
    }
    frame = requestAnimationFrame(tick)
  }

  function remove(b: Balloon) {
    balloons = balloons.filter((x) => x.id !== b.id)
  }

  async function press(b: Balloon) {
    if (offer || paused) return
    if (!spec.targets) {
      remove(b)
      api.jingle('pop')
      api.speak(popSpeech(b.label))
      if (++pops % 8 === 0) await reward()
      return
    }
    if (b.label === target) {
      remove(b)
      api.jingle('pop')
      api.speak(popSpeech(b.label))
      wrongStreak = 0
      glowTargets = false
      correct++
      if (spec.rotate) {
        // Another letter after 1, 2 or 3 right balloons; a star after every five right ones.
        if (++total >= NEEDED) { total = 0; await reward() }
        else if (correct >= need) newTarget()
      } else if (correct >= need) await reward()
    } else {
      api.jingle('gentle')
      wobble = b.id
      setTimeout(() => { if (wobble === b.id) wobble = null }, 500)
      if (++wrongStreak >= 2) {
        wrongStreak = 0
        glowTargets = true
        api.speak(hintSpeech(target!))
        setTimeout(() => { glowTargets = false }, 3500)
      }
    }
  }

  async function reward() {
    celebrations++
    const { offerNextLevel } = api.success()
    if (spec.targets) {
      paused = true
      api.speak([praiseKey(api.rng)])
      await sleep(1800)
      paused = false
      if (!alive) return
    }
    if (offerNextLevel) offer = true
    else if (spec.targets) newTarget()
  }
</script>

<main data-testid="balloons" data-level={level} data-target={target ?? ''}>
  {#each balloons as b (b.id)}
    <button
      class="balloon"
      class:wobble={wobble === b.id}
      class:glow={glowTargets && b.label === target}
      data-testid="balloon-{b.id}"
      data-label={b.label}
      aria-label={b.label}
      style:transform="translate({b.x}px, {b.y}px)"
      style:width="{BALLOON.w}px"
      style:height="{BALLOON.h}px"
      onpointerdown={() => press(b)}
    >
      <img src={icon('1F388')} alt="" style:filter="hue-rotate({b.hue}deg)" />
      <span>{b.label}</span>
    </button>
  {/each}

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
  {#if offer}
    <NextLevelOffer onstay={() => { offer = false; if (spec.targets) newTarget() }} onharder={() => api.goLevel(level + 1)} />
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; overflow: hidden; }
  .balloon { position: absolute; left: 0; top: 0; will-change: transform; padding: 0; background: none; touch-action: none; }
  .balloon img { width: 100%; height: 100%; pointer-events: none; }
  .balloon span { position: absolute; inset: 0 0 50px; display: grid; place-items: center; font-size: 110px; font-weight: 600; color: #fff; text-shadow: 0 4px 0 rgba(0, 0, 0, 0.3); pointer-events: none; }
  .wobble { animation: wobble 0.5s; }
  .glow { filter: drop-shadow(0 0 22px #ffd84a) drop-shadow(0 0 10px #ffd84a); }
  @keyframes wobble { 20% { rotate: -9deg; } 50% { rotate: 9deg; } 80% { rotate: -5deg; } }
</style>
