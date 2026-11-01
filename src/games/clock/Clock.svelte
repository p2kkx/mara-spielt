<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import type { GameApi } from '../types'
  import { LEVELS, angleFromPoint, askSpeech, digital, handAngles, hintSpeech, matches, randomTime, snapHour, snapMinute, startTime, turn, winSpeech, type Time } from './logic'

  let { level, api }: { level: number; api: GameApi } = $props()

  const spec = untrack(() => LEVELS[level - 1])
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
  const C = { x: 620, y: 570 }
  const R = 340
  const HOUR_LEN = 190
  const MINUTE_LEN = 280
  const TIP = 46 // radius of the grab handle at the tip of a hand

  const first = untrack(() => randomTime(level, api.rng))
  let target = $state<Time>(first)
  let time = $state<Time>(untrack(() => startTime(first, api.rng)))
  let selected = $state<'hour' | 'minute'>('hour')
  let dragging = $state<'hour' | 'minute' | null>(null)
  let busy = false
  let celebrations = $state(0)
  let offer = $state(false)
  let root: HTMLElement
  let checkTimer: ReturnType<typeof setTimeout> | undefined
  let alive = true

  const angles = $derived(handAngles(time))
  const tip = (angle: number, len: number) => ({ x: C.x + len * Math.sin((angle * Math.PI) / 180), y: C.y - len * Math.cos((angle * Math.PI) / 180) })
  const hourTip = $derived(tip(angles.hour, HOUR_LEN))
  const minuteTip = $derived(tip(angles.minute, MINUTE_LEN))
  const numbers = Array.from({ length: 12 }, (_, i) => ({ n: i + 1, ...tip((i + 1) * 30, R - 55) }))
  const dayNumbers = Array.from({ length: 12 }, (_, i) => ({ n: i + 13, ...tip((i + 1) * 30, R - 128) }))
  const ticks = Array.from({ length: 60 }, (_, i) => ({ a: tip(i * 6, R - (i % 5 === 0 ? 24 : 12)), b: tip(i * 6, R), big: i % 5 === 0 }))

  onMount(() => { api.speak(askSpeech(target)) })
  onDestroy(() => { alive = false; clearTimeout(checkTimer) })

  function toStage(e: PointerEvent) {
    const r = root.getBoundingClientRect()
    const k = r.width / 1600
    return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }
  }

  function down(e: PointerEvent) {
    if (busy || offer) return
    const p = toStage(e)
    const dHour = Math.hypot(p.x - hourTip.x, p.y - hourTip.y)
    const dMinute = Math.hypot(p.x - minuteTip.x, p.y - minuteTip.y)
    const hand = !spec.both || dHour <= dMinute ? 'hour' : 'minute'
    if ((hand === 'hour' ? dHour : dMinute) > TIP * 2.2) return
    ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
    dragging = hand
    selected = hand
    clearTimeout(checkTimer)
  }

  function move(e: PointerEvent) {
    if (!dragging) return
    const p = toStage(e)
    const a = angleFromPoint(C.x, C.y, p.x, p.y)
    time = dragging === 'hour' ? { h: snapHour(a, time.m), m: time.m } : { h: time.h, m: snapMinute(a, spec.minutes) }
  }

  function up() {
    if (!dragging) return
    dragging = null
    check()
  }

  function onKey(e: KeyboardEvent) {
    if (busy || offer) return
    if (e.key === 'ArrowUp' && spec.both) selected = 'minute'
    else if (e.key === 'ArrowDown') selected = 'hour'
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      time = turn(time, selected, e.key === 'ArrowRight' ? 1 : -1, spec.minutes)
      clearTimeout(checkTimer)
      checkTimer = setTimeout(check, 1300)
    } else if (e.key === 'Enter') check()
    else return
    e.preventDefault()
  }

  async function check() {
    clearTimeout(checkTimer)
    if (busy || offer) return
    if (!matches(time, target)) {
      api.jingle('gentle')
      api.speak(hintSpeech(time, target))
      return
    }
    busy = true
    celebrations++
    const { offerNextLevel } = api.success()
    api.speak(winSpeech(api.rng))
    await sleep(2400)
    if (!alive) return
    busy = false
    if (offerNextLevel) offer = true
    else next()
  }

  function next() {
    target = randomTime(level, api.rng, target)
    time = startTime(target, api.rng)
    selected = 'hour'
    api.speak(askSpeech(target))
  }
</script>

<svelte:window onkeydown={onKey} />

<main bind:this={root} data-testid="clock" data-level={level} data-target={digital(target)} data-time={digital(time)}>
  <svg viewBox="0 0 1600 1000" role="presentation" onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}>
    <circle cx={C.x} cy={C.y} r={R + 18} fill="#fff" stroke="var(--brand)" stroke-width="14" />
    {#each ticks as t}
      <line x1={t.a.x} y1={t.a.y} x2={t.b.x} y2={t.b.y} stroke="#999" stroke-width={t.big ? 6 : 3} />
    {/each}
    {#each numbers as n}
      <text x={n.x} y={n.y} text-anchor="middle" dominant-baseline="central" font-size="64" font-weight="600" fill="#444">{n.n}</text>
    {/each}

    {#each dayNumbers as n}
      <text x={n.x} y={n.y} text-anchor="middle" dominant-baseline="central" font-size="36" font-weight="600" fill="#2b7bd6" opacity="0.8" data-testid="day-number">{n.n}</text>
    {/each}

    <g data-testid="hand-minute" class:hidden={!spec.both} class:sel={selected === 'minute'}>
      <line x1={C.x} y1={C.y} x2={minuteTip.x} y2={minuteTip.y} stroke="#2b7bd6" stroke-width="14" stroke-linecap="round" />
      <circle cx={minuteTip.x} cy={minuteTip.y} r={TIP} fill="#2b7bd6" fill-opacity="0.35" stroke="#2b7bd6" stroke-width="6" />
    </g>
    <g data-testid="hand-hour" class:sel={selected === 'hour'}>
      <line x1={C.x} y1={C.y} x2={hourTip.x} y2={hourTip.y} stroke="#e0457b" stroke-width="22" stroke-linecap="round" />
      <circle cx={hourTip.x} cy={hourTip.y} r={TIP} fill="#e0457b" fill-opacity="0.35" stroke="#e0457b" stroke-width="6" />
    </g>
    <circle cx={C.x} cy={C.y} r="20" fill="#333" />
  </svg>

  <div class="digital" data-testid="digital-target">{digital(target)}</div>
  <div class="now" data-testid="digital-now">{digital(time)}</div>

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
  {#if offer}
    <NextLevelOffer onstay={() => { offer = false; next() }} onharder={() => api.goLevel(level + 1)} />
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; touch-action: none; user-select: none; }
  svg { position: absolute; inset: 0; width: 1600px; height: 1000px; touch-action: none; }
  .hidden { display: none; }
  g { cursor: grab; }
  g.sel circle { stroke-width: 12; }
  .digital { position: absolute; left: 1120px; top: 300px; width: 420px; text-align: center; font-size: 190px; font-weight: 600; color: var(--brand); }
  .now { position: absolute; left: 1120px; top: 560px; width: 420px; text-align: center; font-size: 100px; color: #999; }
</style>
