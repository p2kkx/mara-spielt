<script lang="ts">
  import { img } from '../../core/img'

  const VARIANTS = ['burst', 'rain', 'balloons', 'rings', 'pop', 'rocket', 'hop', 'tumble', 'ducks', 'dance', 'jelly', 'splash'] as const
  type Variant = (typeof VARIANTS)[number]
  // A different animation each time (the sequence is not part of the game's seeded randomness).
  // `?celebration=<name>` forces one, for checking them while developing.
  const forced = new URLSearchParams(location.search).get('celebration') as Variant | null
  const variant: Variant = forced && VARIANTS.includes(forced) ? forced : VARIANTS[Math.floor(Math.random() * VARIANTS.length)]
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
  const dancers = ['1F431', '1F436', '1F438', '1F437', '1F430'].map((src, i) => ({ src, left: 130 + i * 290, delay: (i % 2) * 175 }))
  const notes = Array.from({ length: 6 }, (_, i) => ({ left: 260 + i * 230, delay: 300 + (i % 3) * 250, src: i % 2 ? '1F3B5' : '1F3B6' }))
  const waves = Array.from({ length: 9 }, (_, i) => ({ left: -40 + i * 200, delay: (i % 3) * 50 }))
  // The dolphin picture faces left, the fish face right: mirror it so all leap nose first.
  const fish = ['1F420', '1F41F', '1F42C'].map((src, i) => ({ src, left: 180 + i * 430, delay: 100 + i * 250, flip: src === '1F42C' ? 'scaleX(-1)' : 'scaleX(1)' }))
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
  {:else if variant === 'hop'}
    <div class="hopx"><img class="hopy" src={img('1F438')} alt="" /></div>
  {:else if variant === 'tumble'}
    <div class="run">
      <img class="trip" src={img('1F415')} alt="" />
      <img class="dizzy" src={img('1F4AB')} alt="" />
      <img class="dash" src={img('1F4A8')} alt="" />
    </div>
  {:else if variant === 'ducks'}
    <div class="parade">
      <img class="waddle mom" src={img('1F986')} alt="" />
      {#each [0, 1, 2, 3, 4] as i}<img class="waddle" src={img('1F425')} alt="" style="left:{190 + i * 135}px; animation-delay:{(i % 2) * 150}ms" />{/each}
    </div>
  {:else if variant === 'dance'}
    {#each dancers as d}<img class="dancer" src={img(d.src)} alt="" style="left:{d.left}px; --d:{d.delay}ms" />{/each}
    {#each notes as n}<img class="note" src={img(n.src)} alt="" style="left:{n.left}px; animation-delay:{n.delay}ms" />{/each}
  {:else if variant === 'jelly'}
    <div class="origin">
      <div class="jelly">
        <img class="blob" src={img('2B50')} alt="" />
        <img class="eyes" src={img('1F440')} alt="" />
      </div>
    </div>
  {:else if variant === 'splash'}
    {#each fish as f}
      <div class="leap" style="left:{f.left}px; animation-delay:{f.delay}ms"><img class="fish" src={img(f.src)} alt="" style="--flip:{f.flip}; animation-delay:{f.delay}ms" /></div>
      <img class="drop" src={img('1F4A6')} alt="" style="left:{f.left}px; animation-delay:{f.delay}ms" />
      <img class="drop" src={img('1F4A6')} alt="" style="left:{f.left + 440}px; animation-delay:{f.delay + 1150}ms" />
    {/each}
    {#each waves as w}<img class="wave" src={img('1F30A')} alt="" style="left:{w.left}px; animation-delay:{w.delay}ms" />{/each}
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
</style>
