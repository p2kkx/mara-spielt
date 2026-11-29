<script lang="ts">
  import { icon } from '../../core/img'
  import { CELEBRATION_VARIANTS, variantsFor, type CelebrationVariant } from './celebrationVariants'

  const blue = document.documentElement.dataset.theme === 'blue'
  const VARIANTS = variantsFor(blue ? 'blue' : 'pink')
  type Variant = CelebrationVariant
  /** `force`: show exactly this animation (the debug gallery). */
  let { force = null }: { force?: Variant | null } = $props()
  // A different animation each time (the sequence is not part of the game's seeded randomness).
  // `?celebration=<name>` forces one, for checking them while developing.
  const forced = force ?? (new URLSearchParams(location.search).get('celebration') as Variant | null)
  const variant: Variant = forced && CELEBRATION_VARIANTS.includes(forced) ? forced : VARIANTS[Math.floor(Math.random() * VARIANTS.length)]
  const pick = <T,>(xs: T[], i: number): T => xs[i % xs.length]
  const SPARKLE = ['2B50', '1F31F', '2764', '1F48E']
  const BLOOMS = blue ? ['1F69C', '1F692', '1F69A', '1F681', '1F415', '1F3C6'] : ['1F337', '1F33B', '1F423', '1F431', '1F984', '1F451']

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
  const dancers = ['1F431', '1F436', '1F438', '1F437', '1F430'].map((src, i) => ({ src, left: 130 + i * 290, delay: (i % 2) * 175 }))
  const notes = Array.from({ length: 6 }, (_, i) => ({ left: 260 + i * 230, delay: 300 + (i % 3) * 250, src: i % 2 ? '1F3B5' : '1F3B6' }))
  const waves = Array.from({ length: 9 }, (_, i) => ({ left: -40 + i * 200, delay: (i % 3) * 50 }))
  // The dolphin picture faces left, the fish face right: mirror it so all leap nose first.
  const fish = ['1F420', '1F41F', '1F42C'].map((src, i) => ({ src, left: 180 + i * 430, delay: 100 + i * 250, flip: src === '1F42C' ? 'scaleX(-1)' : 'scaleX(1)' }))
  // fireworks: three bursts one after the other at different places in the sky
  const fireworks = [{ x: 420, y: 330, d: 0 }, { x: 1180, y: 260, d: 450 }, { x: 800, y: 560, d: 900 }].map((o, k) => ({
    ...o,
    bits: Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2 + k * 0.3
      return { x: Math.cos(a) * 230, y: Math.sin(a) * 230, src: pick(SPARKLE, i + k) }
    }),
  }))
  // shooting stars: stars cross the sky from the top left to the bottom right, each with a little sparkle behind it
  const shooting = Array.from({ length: 7 }, (_, i) => ({ left: -120 + i * 190, top: -120 + (i % 3) * 90, delay: i * 190, src: i % 2 ? '1F31F' : '2B50' }))
  // parade: five animals walk across the screen one after the other, bobbing along
  const parade = [blue ? '1F995' : '1F984', '1F418', '1F981', '1F98A', '1F989'].map((src, i) => ({ src, delay: i * 420 }))
  // garden: flowers grow out of the ground one after the other, butterflies and bees fly over them
  const garden = Array.from({ length: 8 }, (_, i) => ({ left: 60 + i * 190, delay: i * 140, src: pick(['1F337', '1F33B', '1F339', '1F331'], i + (i % 3)) }))
  const bugs = [{ src: '1F98B', top: 330, delay: 300 }, { src: '1F41D', top: 450, delay: 700 }, { src: '1F98B', top: 250, delay: 1100 }]
  // gallop: the unicorn gallops across and leaves a trail of hearts and stars
  const gallop = Array.from({ length: 9 }, (_, i) => ({ left: 120 + i * 150, delay: 250 + i * 190, src: i % 2 ? '2B50' : '2764' }))
  // convoy: five vehicles drive across one after the other
  const convoy = ['1F69A', '1F68C', '1F693', '1F697', '1F686'].map((src, i) => ({ src, delay: i * 420 }))
  // tractor: it drives across at 1800 px in 2.4 s (starting 300 px left of the screen); a stalk of corn grows where it has just been
  const corn = Array.from({ length: 7 }, (_, i) => ({ left: 100 + i * 210, delay: Math.round(((100 + i * 210 + 300) / 2000) * 2400) + 150 }))
  // firetruck: water sprays up from it every so often while it drives across
  const spray = Array.from({ length: 6 }, (_, i) => ({ left: 200 + i * 240, delay: Math.round(((200 + i * 240 + 300) / 2000) * 2400) }))
  // helicopter: it flies across and drops presents that sway down
  const gifts = Array.from({ length: 6 }, (_, i) => ({ left: 200 + i * 230, delay: Math.round(((200 + i * 230 + 300) / 2000) * 2400), src: i % 2 ? '1F381' : '1F388' }))
  // digger: the excavator nods three times and every nod throws a rock into the pile on the right
  const rocks = [0, 1, 2].map((i) => ({ delay: 700 + i * 450, x: 560 + i * 70 }))
</script>

<div class="wrap" aria-hidden="true">
  {#if variant === 'burst'}
    <div class="origin">
      {#each burst as s}<img class="fly" src={icon(s.src)} alt="" style="--x:{s.x}px; --y:{s.y}px; animation-delay:{s.delay}ms" />{/each}
    </div>
  {:else if variant === 'rain'}
    {#each rain as s}<img class="fall" src={icon(s.src)} alt="" style="left:{s.left}px; animation-delay:{s.delay}ms; animation-duration:{s.dur}ms" />{/each}
  {:else if variant === 'balloons'}
    {#each balloons as s}<img class="rise" src={icon(s.src)} alt="" style="left:{s.left}px; animation-delay:{s.delay}ms; animation-duration:{s.dur}ms" />{/each}
  {:else if variant === 'rings'}
    <div class="origin">
      {#each rings as s}<img class="ring" src={icon(s.src)} alt="" style="--x:{s.x}px; --y:{s.y}px; animation-delay:{s.delay}ms" />{/each}
    </div>
  {:else if variant === 'pop'}
    <div class="origin">
      <img class="hero" src={icon(hero)} alt="" />
      {#each burst.slice(0, 8) as s}<img class="fly" src={icon(pick(SPARKLE, s.delay))} alt="" style="--x:{s.x * 0.8}px; --y:{s.y * 0.8}px; animation-delay:{400 + s.delay}ms" />{/each}
    </div>
  {:else if variant === 'hop'}
    <div class="hopx"><img class="hopy" src={icon('1F438')} alt="" /></div>
  {:else if variant === 'tumble'}
    <div class="run">
      <img class="trip" src={icon('1F415')} alt="" />
      <img class="dizzy" src={icon('1F4AB')} alt="" />
      <img class="dash" src={icon('1F4A8')} alt="" />
    </div>
  {:else if variant === 'ducks'}
    <div class="parade">
      <img class="waddle mom" src={icon('1F986')} alt="" />
      {#each [0, 1, 2, 3, 4] as i}<img class="waddle" src={icon('1F425')} alt="" style="left:{190 + i * 135}px; animation-delay:{(i % 2) * 150}ms" />{/each}
    </div>
  {:else if variant === 'dance'}
    {#each dancers as d}<img class="dancer" src={icon(d.src)} alt="" style="left:{d.left}px; --d:{d.delay}ms" />{/each}
    {#each notes as n}<img class="note" src={icon(n.src)} alt="" style="left:{n.left}px; animation-delay:{n.delay}ms" />{/each}
  {:else if variant === 'jelly'}
    <div class="origin">
      <div class="jelly">
        <img class="blob" src={icon('2B50')} alt="" />
        <img class="eyes" src={icon('1F440')} alt="" />
      </div>
    </div>
  {:else if variant === 'splash'}
    {#each fish as f}
      <div class="leap" style="left:{f.left}px; animation-delay:{f.delay}ms"><img class="fish" src={icon(f.src)} alt="" style="--flip:{f.flip}; animation-delay:{f.delay}ms" /></div>
      <img class="drop" src={icon('1F4A6')} alt="" style="left:{f.left}px; animation-delay:{f.delay}ms" />
      <img class="drop" src={icon('1F4A6')} alt="" style="left:{f.left + 440}px; animation-delay:{f.delay + 1150}ms" />
    {/each}
    {#each waves as w}<img class="wave" src={icon('1F30A')} alt="" style="left:{w.left}px; animation-delay:{w.delay}ms" />{/each}
  {:else if variant === 'fireworks'}
    {#each fireworks as f}
      <div class="origin" style="left:{f.x}px; top:{f.y}px">
        {#each f.bits as b}<img class="fly" src={icon(b.src)} alt="" style="--x:{b.x}px; --y:{b.y}px; animation-delay:{f.d}ms" />{/each}
        <img class="flash" src={icon('2B50')} alt="" style="animation-delay:{f.d}ms" />
      </div>
    {/each}
  {:else if variant === 'rainbow'}
    <img class="bow" src={icon('1F308')} alt="" />
    <img class="cloud" src={icon('2601')} alt="" style="top:160px; left:60px; --from:-500px" />
    <img class="cloud" src={icon('2601')} alt="" style="top:260px; left:1250px; --from:500px; animation-delay:250ms" />
    <img class="sunpop" src={icon('2600')} alt="" />
  {:else if variant === 'shooting'}
    {#each shooting as s}<img class="shoot" src={icon(s.src)} alt="" style="left:{s.left}px; top:{s.top}px; animation-delay:{s.delay}ms" />{/each}
  {:else if variant === 'parade'}
    {#each parade as a}<div class="walker" style="animation-delay:{a.delay}ms"><img class="bob" src={icon(a.src)} alt="" style="animation-delay:{a.delay}ms" /></div>{/each}
  {:else if variant === 'garden'}
    {#each garden as g}<img class="grow" src={icon(g.src)} alt="" style="left:{g.left}px; animation-delay:{g.delay}ms" />{/each}
    {#each bugs as b}<div class="flyer" style="top:{b.top}px; animation-delay:{b.delay}ms"><img class="flutter" src={icon(b.src)} alt="" style="animation-delay:{b.delay}ms" /></div>{/each}
  {:else if variant === 'convoy'}
    {#each convoy as a}<div class="walker" style="animation-delay:{a.delay}ms"><img class="bob" src={icon(a.src)} alt="" style="animation-delay:{a.delay}ms" /></div>{/each}
  {:else if variant === 'tractor'}
    {#each corn as c}<img class="grow" src={icon('1F33D')} alt="" style="left:{c.left}px; animation-delay:{c.delay}ms" />{/each}
    <div class="driver"><img class="rumble" src={icon('1F69C')} alt="" /></div>
  {:else if variant === 'firetruck'}
    {#each spray as s}<img class="spray" src={icon('1F4A6')} alt="" style="left:{s.left}px; animation-delay:{s.delay}ms" />{/each}
    <div class="driver"><img class="rumble" src={icon('1F692')} alt="" /></div>
  {:else if variant === 'helicopter'}
    {#each gifts as g}<img class="gift" src={icon(g.src)} alt="" style="left:{g.left}px; animation-delay:{g.delay}ms" />{/each}
    <div class="flyer heli"><img class="flutter" src={icon('1F681')} alt="" /></div>
  {:else if variant === 'digger'}
    <div class="digin"><img class="nod" src={icon('EXCAVATOR')} alt="" /></div>
    {#each rocks as r}<img class="rock" src={icon('1FAA8')} alt="" style="--x:{r.x}px; animation-delay:{r.delay}ms" />{/each}
    {#each rocks as r, i}<img class="pile" src={icon('1F48E')} alt="" style="left:{1130 + i * 90}px; animation-delay:{r.delay + 500}ms" />{/each}
  {:else if variant === 'gallop'}
    {#each gallop as h}<img class="trailbit" src={icon(h.src)} alt="" style="left:{h.left}px; animation-delay:{h.delay}ms" />{/each}
    <div class="galloper"><img class="gallopy" src={icon('1F984')} alt="" /></div>
  {:else}
    <img class="rocket" src={icon('1F680')} alt="" />
    {#each trail as s}<img class="spark" src={icon(s.src)} alt="" style="left:{s.left}px; top:{s.top}px; animation-delay:{s.delay}ms" />{/each}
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
  /* The rocket picture points up; the flight goes 1850 px right and 950 px up, so it is turned 90 - atan(950 / 1850) = 63 degrees clockwise to point along its path. */
  @keyframes rocket { 0% { transform: translate(0, 0) rotate(63deg); opacity: 1; } 100% { transform: translate(1850px, -950px) rotate(63deg); opacity: 1; } }
  .spark { animation: spark 1.1s ease-out forwards; }
  @keyframes spark { 0% { transform: scale(0.2); opacity: 1; } 100% { transform: scale(1.2) rotate(120deg); opacity: 0; } }

  /* hop: a frog hops across in five squashy jumps */
  .hopx { position: absolute; left: 0; top: 640px; animation: hopx 2s linear forwards; }
  @keyframes hopx { 0% { transform: translateX(-220px); } 100% { transform: translateX(1640px); } }
  .hopy { position: static; display: block; width: 210px; height: 210px; transform-origin: 50% 100%; animation: hopy 0.4s 5 linear forwards; }
  @keyframes hopy {
    0% { transform: translateY(0) scale(1.25, 0.75); opacity: 1; }
    15% { transform: translateY(-120px) scale(0.85, 1.2); opacity: 1; }
    50% { transform: translateY(-260px) scale(1) rotate(-12deg); opacity: 1; }
    85% { transform: translateY(-120px) scale(0.9, 1.1); opacity: 1; }
    100% { transform: translateY(0) scale(1.25, 0.75); opacity: 1; }
  }

  /* tumble: a dog runs in, trips head over heels, sees stars and dashes off */
  .run { position: absolute; left: 0; top: 560px; width: 220px; height: 220px; animation: run 2.1s linear forwards; }
  @keyframes run { 0% { transform: translateX(1650px); } 30% { transform: translateX(900px); } 62% { transform: translateX(650px); } 72% { transform: translateX(650px); } 100% { transform: translateX(-300px); } }
  .trip { width: 220px; height: 220px; transform-origin: 50% 60%; animation: trip 2.1s linear forwards; }
  @keyframes trip {
    0%, 6%, 12%, 18%, 24% { transform: translateY(0); opacity: 1; }
    3%, 9%, 15%, 21%, 27% { transform: translateY(-30px); opacity: 1; }
    30% { transform: translateY(0) rotate(-25deg); opacity: 1; }
    46% { transform: translateY(-220px) rotate(-200deg); opacity: 1; }
    58% { transform: translateY(20px) rotate(-360deg) scale(1.3, 0.7); opacity: 1; }
    64% { transform: translateY(0) rotate(-360deg) scale(0.9, 1.1); opacity: 1; }
    72% { transform: rotate(-360deg) scale(1); opacity: 1; }
    76%, 82%, 88%, 94% { transform: translateY(-30px) rotate(-360deg); opacity: 1; }
    79%, 85%, 91%, 100% { transform: translateY(0) rotate(-360deg); opacity: 1; }
  }
  .dizzy { left: 50px; top: -110px; width: 120px; height: 120px; animation: dizzy 2.1s linear forwards; }
  @keyframes dizzy { 0%, 56% { opacity: 0; transform: scale(0.3) rotate(0); } 62% { opacity: 1; transform: scale(1.1) rotate(90deg); } 80% { opacity: 1; transform: scale(1) rotate(360deg); } 88%, 100% { opacity: 0; transform: scale(0.5) rotate(450deg); } }
  .dash { left: 190px; top: 70px; width: 130px; height: 130px; animation: dash 2.1s ease-out forwards; }
  @keyframes dash { 0%, 72% { opacity: 0; transform: translateX(0) scale(0.4); } 76% { opacity: 1; transform: translateX(0) scale(1); } 100% { opacity: 0; transform: translateX(160px) scale(1.4); } }

  /* ducks: a mother duck and five chicks waddle across in a row */
  .parade { position: absolute; left: 0; top: 640px; animation: parade 2.1s linear forwards; }
  @keyframes parade { 0% { transform: translateX(1640px); } 100% { transform: translateX(-900px); } }
  .waddle { top: 50px; width: 120px; height: 120px; opacity: 1; transform-origin: 50% 100%; animation: waddle 0.3s ease-in-out 7 alternate; }
  .mom { left: 0; top: 0; width: 170px; height: 170px; }
  @keyframes waddle { 0% { transform: rotate(-12deg) translateY(0); } 50% { transform: rotate(0) translateY(-18px); } 100% { transform: rotate(12deg) translateY(0); } }

  /* dance: five animals pop up and bop to the beat, notes float up */
  .dancer { top: 400px; width: 200px; height: 200px; transform-origin: 50% 100%; animation: popin 0.3s ease-out forwards, bop 0.35s ease-in-out calc(0.3s + var(--d)) 4 alternate, popout 0.3s ease-in 1.75s forwards; }
  @keyframes popin { 0% { transform: scale(0); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
  @keyframes bop { 0% { transform: scale(1.15, 0.85) rotate(-10deg); opacity: 1; } 100% { transform: translateY(-90px) scale(0.92, 1.1) rotate(12deg); opacity: 1; } }
  @keyframes popout { 0% { transform: scale(1); opacity: 1; } 100% { transform: scale(0); opacity: 0; } }
  .note { top: 380px; width: 80px; height: 80px; animation: note 1.3s ease-out forwards; }
  @keyframes note { 0% { transform: translate(0, 0) scale(0.3); opacity: 1; } 50% { transform: translate(30px, -170px) rotate(15deg); opacity: 1; } 100% { transform: translate(-20px, -340px) rotate(-15deg) scale(1.1); opacity: 0; } }

  /* jelly: a big star with googly eyes drops in, splats and wobbles like jelly */
  .jelly { position: absolute; left: -200px; top: -200px; width: 400px; height: 400px; transform-origin: 50% 100%; animation: jelly 2s ease-out forwards; }
  @keyframes jelly {
    0% { transform: translateY(-800px); opacity: 1; }
    20% { transform: translateY(0) scale(1); }
    26% { transform: scale(1.45, 0.6); }
    34% { transform: scale(0.75, 1.3); }
    42% { transform: scale(1.25, 0.82); }
    50% { transform: scale(0.88, 1.12); }
    58% { transform: scale(1.1, 0.92); }
    66% { transform: scale(0.96, 1.05); }
    74% { transform: scale(1.02, 0.98); }
    88% { transform: scale(1); opacity: 1; }
    100% { transform: scale(0.2) rotate(180deg); opacity: 0; }
  }
  .blob { left: 0; top: 0; width: 400px; height: 400px; opacity: 1; }
  .eyes { left: 110px; top: 110px; width: 180px; height: 180px; opacity: 1; animation: eyes 2s steps(1) forwards; }
  @keyframes eyes { 0%, 40% { transform: translateX(0); } 50% { transform: translateX(-22px); } 62% { transform: translateX(22px); } 74% { transform: translateX(-22px) scaleY(0.15); } 78%, 100% { transform: translateX(0); } }

  /* splash: fish leap out of the waves in arcs, splashing in and out */
  .wave { top: 800px; width: 240px; height: 240px; animation: wave 2.1s ease-in-out forwards; }
  @keyframes wave {
    0% { transform: translateY(260px) rotate(0); opacity: 1; }
    8%, 40%, 72% { transform: translateY(0) rotate(-4deg); opacity: 1; }
    24%, 56%, 88% { transform: translateY(-25px) rotate(4deg); opacity: 1; }
    100% { transform: translateY(260px) rotate(0); opacity: 1; }
  }
  .leap { position: absolute; top: 820px; width: 160px; height: 160px; opacity: 0; animation: leap 1.3s linear forwards; }
  @keyframes leap { 0% { transform: translate(0, 0); opacity: 1; } 25% { transform: translate(110px, -420px); opacity: 1; } 50% { transform: translate(220px, -560px); opacity: 1; } 75% { transform: translate(330px, -420px); opacity: 1; } 99% { transform: translate(440px, 0); opacity: 1; } 100% { transform: translate(440px, 0); opacity: 0; } }
  .fish { position: static; display: block; width: 160px; height: 160px; opacity: 1; animation: fish 1.3s linear forwards; }
  /* Same function list in every keyframe, so the mirrored dolphin never squashes flat in between. */
  @keyframes fish { 0% { transform: rotate(-60deg) scale(1) var(--flip); } 50% { transform: rotate(0) scale(1.15) var(--flip); } 100% { transform: rotate(60deg) scale(1) var(--flip); } }
  .drop { top: 760px; width: 130px; height: 130px; animation: drop 0.5s ease-out forwards; }
  @keyframes drop { 0% { transform: translateY(40px) scale(0.3); opacity: 1; } 60% { transform: translateY(-60px) scale(1.2); opacity: 1; } 100% { transform: translateY(-90px) scale(1.3); opacity: 0; } }

  /* fireworks */
  .flash { margin: -60px; width: 120px; height: 120px; animation: flash 0.5s ease-out forwards; }
  @keyframes flash { 0% { transform: scale(0.2); opacity: 1; } 100% { transform: scale(2.4); opacity: 0; } }

  /* rainbow: it grows out of the ground between two drifting clouds, the sun peeks out */
  .bow { left: 300px; top: 160px; width: 1000px; height: 1000px; transform-origin: 50% 70%; animation: bow 2.2s ease-out forwards; }
  @keyframes bow { 0% { transform: scale(0.1); opacity: 0; } 25% { opacity: 1; } 55% { transform: scale(1.08); opacity: 1; } 75% { transform: scale(1); opacity: 1; } 100% { transform: scale(1); opacity: 0; } }
  .cloud { width: 260px; height: 260px; animation: cloud 2.2s ease-out forwards; }
  @keyframes cloud { 0% { transform: translateX(var(--from)); opacity: 0; } 30% { opacity: 1; } 80% { transform: translateX(0); opacity: 1; } 100% { transform: translateX(0); opacity: 0; } }
  .sunpop { left: 1250px; top: 60px; width: 260px; height: 260px; animation: sunpop 2.2s ease-out forwards; }
  @keyframes sunpop { 0%, 20% { transform: scale(0) rotate(0); opacity: 0; } 45% { transform: scale(1.15) rotate(60deg); opacity: 1; } 80% { transform: scale(1) rotate(120deg); opacity: 1; } 100% { transform: scale(1) rotate(150deg); opacity: 0; } }

  /* shooting stars */
  .shoot { width: 130px; height: 130px; animation: shoot 1.5s ease-in forwards; }
  @keyframes shoot { 0% { transform: translate(0, 0) scale(0.4) rotate(0); opacity: 0; } 15% { opacity: 1; } 100% { transform: translate(1500px, 1000px) scale(1.1) rotate(540deg); opacity: 0; } }

  /* parade */
  .walker { position: absolute; left: 0; top: 640px; width: 240px; height: 240px; animation: walker 3s linear forwards; opacity: 0; }
  @keyframes walker { 0% { transform: translateX(-300px); opacity: 1; } 100% { transform: translateX(1700px); opacity: 1; } }
  .bob { position: static; display: block; width: 240px; height: 240px; transform-origin: 50% 100%; animation: bob 0.5s ease-in-out infinite; }
  @keyframes bob { 0%, 100% { transform: translateY(0) rotate(-4deg); opacity: 1; } 50% { transform: translateY(-40px) rotate(4deg); opacity: 1; } }

  /* garden */
  .grow { top: 700px; width: 170px; height: 170px; transform-origin: 50% 100%; animation: grow 2s ease-out forwards; }
  @keyframes grow { 0% { transform: translateY(160px) scale(0.1); opacity: 0; } 30% { transform: translateY(0) scale(1.15); opacity: 1; } 45% { transform: scale(0.95) rotate(-6deg); opacity: 1; } 65% { transform: scale(1) rotate(6deg); opacity: 1; } 85% { transform: scale(1) rotate(-3deg); opacity: 1; } 100% { transform: scale(1); opacity: 0; } }
  .flyer { position: absolute; left: 0; width: 130px; height: 130px; opacity: 0; animation: flyer 2.4s linear forwards; }
  @keyframes flyer { 0% { transform: translateX(-200px); opacity: 1; } 100% { transform: translateX(1750px); opacity: 1; } }
  .flutter { position: static; display: block; width: 130px; height: 130px; animation: flutter 0.7s ease-in-out infinite; }
  @keyframes flutter { 0%, 100% { transform: translateY(0) rotate(-8deg); opacity: 1; } 50% { transform: translateY(-70px) rotate(8deg); opacity: 1; } }

  /* gallop */
  .galloper { position: absolute; left: 0; top: 520px; width: 260px; height: 260px; animation: galloper 2.2s linear forwards; }
  @keyframes galloper { 0% { transform: translateX(-300px); } 100% { transform: translateX(1700px); } }
  .gallopy { position: static; display: block; width: 260px; height: 260px; animation: gallopy 0.34s ease-in-out infinite; }
  @keyframes gallopy { 0%, 100% { transform: translateY(0) rotate(-6deg); opacity: 1; } 50% { transform: translateY(-60px) rotate(6deg); opacity: 1; } }
  .trailbit { top: 640px; width: 100px; height: 100px; animation: trailbit 1.2s ease-out forwards; }
  @keyframes trailbit { 0% { transform: translateY(0) scale(0.3); opacity: 0; } 20% { opacity: 1; transform: translateY(-20px) scale(1); } 100% { transform: translateY(160px) scale(0.6) rotate(200deg); opacity: 0; } }

  /* tractor and firetruck: a vehicle drives straight across and rumbles along */
  .driver { position: absolute; left: 0; top: 560px; width: 300px; height: 300px; animation: driver 2.4s linear forwards; }
  @keyframes driver { 0% { transform: translateX(-300px); } 100% { transform: translateX(1700px); } }
  .rumble { position: static; display: block; width: 300px; height: 300px; transform-origin: 50% 100%; animation: rumble 0.25s ease-in-out infinite; }
  @keyframes rumble { 0%, 100% { transform: translateY(0) rotate(-1.5deg); opacity: 1; } 50% { transform: translateY(-14px) rotate(1.5deg); opacity: 1; } }
  .spray { top: 440px; width: 130px; height: 130px; animation: spray 0.9s ease-out forwards; }
  @keyframes spray { 0% { transform: translateY(160px) scale(0.3); opacity: 1; } 55% { transform: translateY(-120px) scale(1.2); opacity: 1; } 100% { transform: translateY(80px) scale(0.8); opacity: 0; } }

  /* helicopter: it flies along high up and drops presents */
  .heli { top: 100px; width: 240px; height: 240px; animation-duration: 2.4s; }
  .heli .flutter { width: 240px; height: 240px; }
  .gift { top: 260px; width: 110px; height: 110px; animation: gift 1.3s ease-in forwards; }
  @keyframes gift { 0% { transform: translateY(0) rotate(-12deg) scale(0.5); opacity: 1; } 30% { transform: translateY(160px) rotate(12deg) scale(1); opacity: 1; } 60% { transform: translateY(360px) rotate(-12deg); opacity: 1; } 100% { transform: translateY(620px) rotate(8deg); opacity: 0; } }

  /* digger: the excavator drives in, nods three times and every nod throws a rock into a pile of gems */
  .digin { position: absolute; left: 0; top: 520px; width: 340px; height: 340px; animation: digin 2.6s ease-out forwards; }
  @keyframes digin { 0% { transform: translateX(-400px); } 25% { transform: translateX(260px); } 100% { transform: translateX(260px); } }
  .nod { position: static; display: block; width: 340px; height: 340px; transform-origin: 50% 100%; animation: nod 0.45s ease-in-out 0.7s 3 both; }
  @keyframes nod { 0% { transform: rotate(0); opacity: 1; } 40% { transform: rotate(-9deg) scale(1.04, 0.96); opacity: 1; } 100% { transform: rotate(0); opacity: 1; } }
  .rock { left: 520px; top: 560px; width: 90px; height: 90px; animation: rock 0.9s ease-out forwards; }
  @keyframes rock { 0% { transform: translate(0, 0) scale(0.5); opacity: 1; } 50% { transform: translate(calc(var(--x) * 0.5), -300px) rotate(180deg); opacity: 1; } 100% { transform: translate(var(--x), 120px) rotate(360deg); opacity: 0; } }
  .pile { top: 760px; width: 110px; height: 110px; animation: pile 1.3s ease-out forwards; }
  @keyframes pile { 0% { transform: scale(0.2); opacity: 0; } 25% { transform: scale(1.3); opacity: 1; } 50% { transform: scale(1); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
</style>
