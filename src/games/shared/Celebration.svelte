<script lang="ts">
  import { img } from '../../core/img'

  type Variant = 'burst' | 'rain' | 'balloons' | 'rings' | 'pop' | 'rocket'
  const VARIANTS: Variant[] = ['burst', 'rain', 'balloons', 'rings', 'pop', 'rocket']
  // A different animation each time (the sequence is not part of the game's seeded randomness).
  const variant = VARIANTS[Math.floor(Math.random() * VARIANTS.length)]
  const pick = <T,>(xs: T[], i: number): T => xs[i % xs.length]
  const SPARKLE = ['2B50', '1F31F', '2764', '1F48E']
  const BLOOMS = ['1F337', '1F33B', '1F423', '1F431', '1F984', '1F451']

  const burst = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2
    return { x: Math.cos(a) * (350 + (i % 3) * 120), y: Math.sin(a) * (260 + (i % 2) * 90), delay: (i % 4) * 40, src: '2B50' }
  })
  const rain = Array.from({ length: 22 }, (_, i) => ({ left: 40 + ((i * 71) % 1500), delay: (i % 8) * 110, dur: 1500 + (i % 5) * 250, src: pick([...SPARKLE, ...BLOOMS], i * 3) }))
  const balloons = Array.from({ length: 9 }, (_, i) => ({ left: 120 + i * 170 + (i % 2) * 30, delay: (i % 5) * 120, dur: 1900 + (i % 3) * 300, src: '1F388' }))
  const rings = Array.from({ length: 24 }, (_, i) => {
    const ring = i < 12 ? 0 : 1
    const a = ((i % 12) / 12) * Math.PI * 2 + ring * 0.26
    const r = ring === 0 ? 300 : 520
    return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.72, delay: ring * 220, src: ring === 0 ? '2764' : '1F31F' }
  })
  const trail = Array.from({ length: 8 }, (_, i) => ({ left: 100 + i * 190, top: 760 - i * 90, delay: 150 + i * 130, src: pick(SPARKLE, i) }))
  const hero = pick(BLOOMS, Math.floor(Math.random() * 100))
</script>

<div class="wrap" aria-hidden="true">
  {#if variant === 'burst'}
    <div class="origin">
      {#each burst as s}<img class="fly" src={img(s.src)} alt="" style="--x:{s.x}px; --y:{s.y}px; animation-delay:{s.delay}ms" />{/each}
    </div>
  {:else if variant === 'rain'}
    {#each rain as s}<img class="fall" src={img(s.src)} alt="" style="left:{s.left}px; animation-delay:{s.delay}ms; animation-duration:{s.dur}ms" />{/each}
  {:else if variant === 'balloons'}
    {#each balloons as s}<img class="rise" src={img(s.src)} alt="" style="left:{s.left}px; animation-delay:{s.delay}ms; animation-duration:{s.dur}ms" />{/each}
  {:else if variant === 'rings'}
    <div class="origin">
      {#each rings as s}<img class="ring" src={img(s.src)} alt="" style="--x:{s.x}px; --y:{s.y}px; animation-delay:{s.delay}ms" />{/each}
    </div>
  {:else if variant === 'pop'}
    <div class="origin">
      <img class="hero" src={img(hero)} alt="" />
      {#each burst.slice(0, 8) as s}<img class="fly" src={img(pick(SPARKLE, s.delay))} alt="" style="--x:{s.x * 0.8}px; --y:{s.y * 0.8}px; animation-delay:{400 + s.delay}ms" />{/each}
    </div>
  {:else}
    <img class="rocket" src={img('1F680')} alt="" />
    {#each trail as s}<img class="spark" src={img(s.src)} alt="" style="left:{s.left}px; top:{s.top}px; animation-delay:{s.delay}ms" />{/each}
  {/if}
</div>

<style>
  .wrap { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
  .origin { position: absolute; left: 800px; top: 380px; }
  img { position: absolute; width: 90px; height: 90px; opacity: 0; }
  .fly { margin: -45px; animation: fly 1.2s ease-out forwards; }
  @keyframes fly { 0% { transform: translate(0, 0) scale(0.2); opacity: 1; } 100% { transform: translate(var(--x), var(--y)) scale(1.1) rotate(200deg); opacity: 0; } }
  .fall { top: -120px; animation: fall linear forwards; }
  @keyframes fall { 0% { transform: translateY(0) rotate(0); opacity: 1; } 100% { transform: translateY(1150px) rotate(360deg); opacity: 1; } }
  .rise { top: 1020px; width: 120px; height: 120px; animation: rise ease-in forwards; }
  @keyframes rise { 0% { transform: translateY(0) translateX(0); opacity: 1; } 50% { transform: translateY(-600px) translateX(30px); } 100% { transform: translateY(-1250px) translateX(-20px); opacity: 1; } }
  .ring { margin: -45px; animation: ring 1.4s ease-out forwards; }
  @keyframes ring { 0% { transform: translate(0, 0) scale(0.2); opacity: 1; } 70% { opacity: 1; } 100% { transform: translate(var(--x), var(--y)) scale(1); opacity: 0; } }
  .hero { width: 320px; height: 320px; margin: -160px; animation: hero 1.8s ease-out forwards; }
  @keyframes hero { 0% { transform: scale(0.1) rotate(-30deg); opacity: 1; } 30% { transform: scale(1.2) rotate(10deg); opacity: 1; } 45% { transform: scale(0.95) rotate(-6deg); } 60% { transform: scale(1.08) rotate(4deg); } 80% { transform: scale(1) rotate(0); opacity: 1; } 100% { transform: scale(1); opacity: 0; } }
  .rocket { left: -160px; top: 900px; width: 200px; height: 200px; animation: rocket 1.7s ease-in forwards; }
  @keyframes rocket { 0% { transform: translate(0, 0) rotate(0); opacity: 1; } 100% { transform: translate(1850px, -950px) rotate(0); opacity: 1; } }
  .spark { animation: spark 1.1s ease-out forwards; }
  @keyframes spark { 0% { transform: scale(0.2); opacity: 1; } 100% { transform: scale(1.2) rotate(120deg); opacity: 0; } }
</style>
