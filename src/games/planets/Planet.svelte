<script module lang="ts">
  let counter = 0
</script>

<script lang="ts">
  import { byId, widthOf } from './logic'

  /** A planet drawn in code: shaded sphere, with its own markings. `size` is the diameter in px. */
  let { id, size }: { id: string; size: number } = $props()
  const uid = `pl${counter++}`
  const info = $derived(byId(id))
  const k = $derived(size / info.size)
  const w = $derived(widthOf(info, k))
  const BASE: Record<string, [string, string]> = {
    mercury: ['#c9c4bc', '#8e8880'], venus: ['#f3d796', '#c9953f'], earth: ['#5db4ff', '#1d5fbf'], mars: ['#e8754f', '#a13a1f'],
    jupiter: ['#f0d2a6', '#b57a45'], saturn: ['#f5deaa', '#c49a52'], uranus: ['#b5f0f2', '#5fb9c4'], neptune: ['#6f8cff', '#2a3fb0'],
  }
  const vb = $derived(info.ring ? '0 0 170 100' : '0 0 100 100')
  const cx = $derived(info.ring ? 85 : 50)
</script>

<svg width={w} height={size} viewBox={vb} aria-hidden="true">
  <defs>
    <radialGradient id="{uid}g" cx="35%" cy="30%" r="80%">
      <stop offset="0%" stop-color={BASE[id][0]} />
      <stop offset="100%" stop-color={BASE[id][1]} />
    </radialGradient>
    <radialGradient id="{uid}s" cx="35%" cy="30%" r="75%">
      <stop offset="60%" stop-color="#000" stop-opacity="0" />
      <stop offset="100%" stop-color="#000" stop-opacity="0.35" />
    </radialGradient>
    <clipPath id="{uid}c"><circle cx={cx} cy="50" r="48" /></clipPath>
  </defs>
  {#if info.ring}
    <ellipse cx={cx} cy="52" rx="80" ry="20" fill="none" stroke="#b58b4a" stroke-width="8" transform="rotate(-14 {cx} 52)" />
  {/if}
  <circle cx={cx} cy="50" r="48" fill="url(#{uid}g)" />
  <g clip-path="url(#{uid}c)">
    {#if id === 'mercury'}
      <circle cx="35" cy="40" r="7" fill="#7d776f" opacity="0.6" /><circle cx="62" cy="62" r="9" fill="#7d776f" opacity="0.6" /><circle cx="60" cy="30" r="4" fill="#7d776f" opacity="0.6" />
    {:else if id === 'venus'}
      <path d="M0 40 Q30 30 50 42 T100 38 V50 Q70 58 50 50 T0 52Z" fill="#fff" opacity="0.25" /><path d="M0 68 Q30 58 55 70 T100 64 V76 Q70 82 50 76 T0 78Z" fill="#fff" opacity="0.2" />
    {:else if id === 'earth'}
      <path d="M22 30 Q35 18 48 28 Q52 40 40 46 Q30 44 22 30Z" fill="#4fae5a" /><path d="M54 52 Q70 46 80 58 Q76 76 62 78 Q52 68 54 52Z" fill="#4fae5a" /><path d="M10 62 Q20 56 26 66 Q20 74 12 72Z" fill="#4fae5a" />
      <path d="M0 8 Q50 -6 100 8 V14 H0Z" fill="#fff" opacity="0.7" />
    {:else if id === 'mars'}
      <circle cx="40" cy="45" r="12" fill="#8a2f18" opacity="0.45" /><circle cx="66" cy="62" r="8" fill="#8a2f18" opacity="0.45" /><ellipse cx="50" cy="8" rx="16" ry="6" fill="#fff" opacity="0.75" />
    {:else if id === 'jupiter'}
      {#each [18, 34, 50, 66, 80] as y, i}<rect x="0" y={y} width="100" height={i % 2 ? 9 : 12} fill={i % 2 ? '#a65f34' : '#e9c39a'} opacity="0.75" />{/each}
      <ellipse cx="66" cy="60" rx="11" ry="7" fill="#c7452f" />
    {:else if id === 'saturn'}
      {#each [34, 48, 62] as y, i}<rect x="30" y={y} width="110" height="8" fill={i % 2 ? '#c9a05a' : '#fbe9bf'} opacity="0.6" />{/each}
    {:else if id === 'uranus'}
      <path d="M0 50 H100" stroke="#fff" stroke-width="3" opacity="0.3" />
    {:else}
      <ellipse cx="38" cy="58" rx="13" ry="7" fill="#1b2a8a" opacity="0.7" /><path d="M55 30 Q70 28 80 34" stroke="#fff" stroke-width="3" opacity="0.5" fill="none" />
    {/if}
  </g>
  <circle cx={cx} cy="50" r="48" fill="url(#{uid}s)" />
  {#if info.ring}
    <path d="M5 52 A80 20 0 0 0 165 52" fill="none" stroke="#b58b4a" stroke-width="8" transform="rotate(-14 {cx} 52)" />
  {/if}
</svg>
