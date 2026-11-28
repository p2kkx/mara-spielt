<script lang="ts">
  import { icon } from '../../core/img'

  export const CARD_COLORS = ['#e53935', '#1e88e5', '#fdd835', '#43a047']

  /** One card: a picture, a coloured number, or a back. Sized by the parent through `w` and `h`. */
  let { kind, pic = '', color = 0, n = 0, w = 120, h = 168, glow = false, lifted = false }: { kind: 'pic' | 'num' | 'back'; pic?: string; color?: number; n?: number; w?: number; h?: number; glow?: boolean; lifted?: boolean } = $props()
</script>

<span class="card {kind}" class:glow class:lifted style:width="{w}px" style:height="{h}px" style:--c={CARD_COLORS[color]}>
  {#if kind === 'pic'}
    <img src={icon(pic)} alt="" style:width="{w * 0.7}px" style:height="{w * 0.7}px" />
  {:else if kind === 'num'}
    <b style:font-size="{h * 0.45}px">{n}</b>
    <i style:width="{w * 0.5}px" style:height="{w * 0.5}px"></i>
  {:else}
    <em></em>
  {/if}
</span>

<style>
  .card { display: grid; place-items: center; border-radius: 18px; box-sizing: border-box; pointer-events: none; transition: transform 0.2s; }
  .pic { background: var(--card); color: var(--ink); box-shadow: 0 5px 0 var(--brand-soft), inset 0 0 0 4px #f1e6f3; }
  .num { background: var(--card); color: var(--ink); box-shadow: 0 5px 0 var(--brand-soft), inset 0 0 0 8px var(--c); grid-template-rows: 1fr auto; padding-bottom: 14px; }
  .num b { color: var(--c); font-weight: 700; line-height: 1; align-self: end; -webkit-text-stroke: 5px #1f1530; paint-order: stroke fill; }
  .num i { border-radius: 50%; background: var(--c); opacity: 0.6; }
  .back { background: var(--brand); box-shadow: 0 5px 0 rgba(0, 0, 0, 0.2), inset 0 0 0 6px #fff; }
  .back em { width: 50%; height: 50%; border-radius: 50%; background: var(--card); color: var(--ink); opacity: 0.5; }
  .glow { animation: pulse 0.8s ease-in-out infinite; outline: 8px solid #ffe38a; }
  .lifted { transform: translateY(-34px); }
  @keyframes pulse { 50% { transform: scale(1.07); } }
</style>
