<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte'
  import Celebration from '../shared/Celebration.svelte'
  import NextLevelOffer from '../shared/NextLevelOffer.svelte'
  import { speakOn } from '../../app/speakOn'
  import type { GameApi } from '../types'
  import { MONTHS, WEEKDAYS, columnOf, hintSpeech, makeQuestion, monthGrid, parseToday, winSpeech, type Question } from './logic'
  import { sleep } from '../../core/sleep'

  let { level, api }: { level: number; api: GameApi } = $props()

  const today = untrack(() => parseToday(api.param('today')))
  const grid = monthGrid(today.year, today.month)

  let q = $state<Question>(untrack(() => makeQuestion(level, today, api.rng)))
  let found = $state<number[]>([])
  /** What glows after a wrong tap: the day(s) to find, or the weekday column. */
  let glow = $state<'column' | 'header' | 'day' | null>(null)
  let busy = false
  let celebrations = $state(0)
  let offer = $state(false)
  let alive = true

  function ask(previous?: string) {
    if (previous) q = makeQuestion(level, today, api.rng, previous)
    found = []
    glow = null
    api.speak(q.ask)
  }
  onMount(() => ask())
  onDestroy(() => { alive = false })

  function wrong() {
    api.jingle('gentle')
    glow = q.header ? 'header' : q.kind === 'column' ? 'column' : 'day'
    api.speak(hintSpeech(q))
  }

  async function solved() {
    busy = true
    celebrations++
    const { offerNextLevel } = api.success()
    api.speak(winSpeech(api.rng))
    await sleep(2200)
    if (!alive) return
    busy = false
    if (offerNextLevel) offer = true
    else ask(q.id)
  }

  function tap(day: number) {
    if (busy || offer || found.includes(day)) return
    if (q.header) return wrong() // this question wants a weekday, not a day
    if (!q.wanted.includes(day)) return wrong()
    found = [...found, day]
    api.jingle('pop')
    if (found.length === q.wanted.length) void solved()
  }

  function tapHeader(col: number) {
    if (busy || offer || !q.header) return
    if (col !== q.wanted[0]) return wrong()
    api.jingle('pop')
    void solved()
  }
</script>

<main data-testid="calendar" data-level={level} data-kind={q.kind} data-header={q.header} data-goal={q.wanted.join(',')}>
  <h1 data-testid="month">{MONTHS[today.month]} {today.year}</h1>
  <p class="todaytext" data-testid="today-text">Heute ist der {today.day}. {MONTHS[today.month]}</p>

  <div class="grid">
    {#each WEEKDAYS as w, c}
      <button class="head" class:glow={(glow === 'column' || glow === 'header') && (q.header ? c === q.wanted[0] : c === columnOf(today.year, today.month, q.wanted[0]))} data-testid="weekday-{c}" use:speakOn={[`calendar.day.${c}`]} onclick={() => tapHeader(c)}>{w}</button>
    {/each}
    {#each grid.flat() as day}
      {#if day === null}
        <div></div>
      {:else}
        <button
          class="day"
          class:found={found.includes(day)}
          class:today={day === today.day}
          class:focus={q.focus === day}
          class:glow={glow === 'day' && q.wanted.includes(day)}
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
    <NextLevelOffer onstay={() => { offer = false; ask(q.id) }} onharder={() => api.goLevel(level + 1)} />
  {/if}
</main>

<style>
  main { position: absolute; inset: 0; }
  h1 { position: absolute; left: 0; right: 0; top: 150px; margin: 0; text-align: center; font-size: 72px; color: var(--brand-text); }
  .todaytext { position: absolute; left: 0; right: 0; top: 235px; margin: 0; text-align: center; font-size: 44px; color: var(--on-bg); opacity: 0.85; }
  .grid { position: absolute; left: 250px; top: 290px; width: 1100px; display: grid; grid-template-columns: repeat(7, 150px); grid-auto-rows: 92px; gap: 6px; }
  .head { display: grid; background: transparent; place-items: center; font-size: 48px; font-weight: 600; color: var(--brand-text); border-radius: 24px; }
  .head.glow { background: #ffe38a; animation: pulse 0.9s ease-in-out infinite; }
  .day { font-size: 52px; font-weight: 600; background: var(--card); color: #444; border-radius: 24px; box-shadow: 0 6px 0 var(--brand-soft); }
  .day.weekend { color: #d6457b; }
  .day.today { box-shadow: 0 6px 0 var(--brand), inset 0 0 0 5px var(--brand); }
  .day.found { background: var(--brand); color: #fff; box-shadow: none; }
  .day.focus { background: #fff3c4; box-shadow: 0 6px 0 #f5a000, inset 0 0 0 5px #f5a000; }
  .day.glow { background: #ffe38a; animation: pulse 0.9s ease-in-out infinite; }
  @keyframes pulse { 50% { transform: scale(1.1); } }
</style>
