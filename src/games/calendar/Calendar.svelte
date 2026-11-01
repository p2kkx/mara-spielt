<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import type { GameApi } from '../types'
  import { LEVELS, MONTHS, WEEKDAYS, askSpeech, columnOf, daysInColumn, hintSpeech, monthGrid, parseToday, pickColumn, pickDay, winSpeech } from './logic'

  let { level, api }: { level: number; api: GameApi } = $props()

  const kind = untrack(() => LEVELS[level - 1].kind)
  const today = untrack(() => parseToday(api.param('today')))
  const grid = monthGrid(today.year, today.month)
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

  /** A day number (levels 1, 2) or a weekday column (level 3). */
  let goal = $state(0)
  let found = $state<number[]>([])
  let glow = $state<number | 'column' | null>(null)
  let busy = false
  let celebrations = $state(0)
  let offer = $state(false)
  let alive = true

  function ask() {
    found = []
    glow = null
    if (kind === 'number') goal = pickDay(today.year, today.month, api.rng, goal || undefined)
    else if (kind === 'today') goal = today.day
    else goal = pickColumn(api.rng, goal)
    api.speak(askSpeech(kind, goal))
  }
  onMount(ask)
  onDestroy(() => { alive = false })

  const wanted = $derived(kind === 'weekday' ? daysInColumn(today.year, today.month, goal) : [goal])

  async function tap(day: number) {
    if (busy || offer || found.includes(day)) return
    if (!wanted.includes(day)) {
      api.jingle('gentle')
      glow = kind === 'weekday' ? 'column' : goal
      api.speak(hintSpeech(kind))
      return
    }
    found = [...found, day]
    api.jingle('pop')
    if (found.length < wanted.length) return
    busy = true
    celebrations++
    const { offerNextLevel } = api.success()
    api.speak(winSpeech(api.rng))
    await sleep(2200)
    if (!alive) return
    busy = false
    if (offerNextLevel) offer = true
    else ask()
  }
</script>

<main data-testid="calendar" data-level={level} data-goal={goal}>
  <h1 data-testid="month">{MONTHS[today.month]} {today.year}</h1>
  {#if kind === 'today'}
    <p class="today" data-testid="today-text">Heute ist der {today.day}. {MONTHS[today.month]}</p>
  {/if}

  <div class="grid">
    {#each WEEKDAYS as w, c}
      <div class="head" class:glow={glow === 'column' && c === goal} data-testid="weekday-{c}">{w}</div>
    {/each}
    {#each grid.flat() as day}
      {#if day === null}
        <div></div>
      {:else}
        <button
          class="day"
          class:found={found.includes(day)}
          class:today={kind === 'today' && day === today.day}
          class:glow={glow === day}
          class:weekend={columnOf(today.year, today.month, day) >= 5}
          data-testid="day-{day}"
          onclick={() => tap(day)}>{day}</button>
      {/if}
    {/each}
  </div>

  {#if celebrations > 0}
    {#key celebrations}<Celebration />{/key}
  {/if}
  {#if offer}
    <NextLevelOffer onstay={() => { offer = false; ask() }} onharder={() => api.goLevel(level + 1)} />
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; }
  h1 { position: absolute; left: 0; right: 0; top: 150px; margin: 0; text-align: center; font-size: 72px; color: var(--brand); }
  .today { position: absolute; left: 0; right: 0; top: 235px; margin: 0; text-align: center; font-size: 44px; color: #666; }
  .grid { position: absolute; left: 250px; top: 290px; width: 1100px; display: grid; grid-template-columns: repeat(7, 150px); grid-auto-rows: 92px; gap: 6px; }
  .head { display: grid; place-items: center; font-size: 48px; font-weight: 600; color: var(--brand); border-radius: 24px; }
  .head.glow { background: #ffe38a; animation: pulse 0.9s ease-in-out infinite; }
  .day { font-size: 52px; font-weight: 600; background: #fff; color: #444; border-radius: 24px; box-shadow: 0 6px 0 var(--brand-soft); }
  .day.weekend { color: #d6457b; }
  .day.today { box-shadow: 0 6px 0 var(--brand), inset 0 0 0 5px var(--brand); }
  .day.found { background: var(--brand); color: #fff; box-shadow: none; }
  .day.glow { background: #ffe38a; animation: pulse 0.9s ease-in-out infinite; }
  @keyframes pulse { 50% { transform: scale(1.1); } }
</style>
