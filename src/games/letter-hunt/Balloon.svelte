<script lang="ts">
  import { icon } from '../../core/img'

  // A balloon that floats slowly up and away. Reaching the top is not a failure.
  let { letter, ms, ongone }: { letter: string; ms: number; ongone: () => void } = $props()
</script>

<div class="balloon" data-testid="balloon" style:animation-duration="{ms}ms" onanimationend={ongone}>
  <img src={icon('1F388')} alt="" />
  <span>{letter}</span>
</div>

<style>
  .balloon { position: absolute; left: 560px; top: 150px; width: 440px; height: 440px; animation: rise linear forwards; }
  img { width: 100%; height: 100%; }
  span { position: absolute; inset: 0 0 90px; display: grid; place-items: center; font-size: 230px; font-weight: 600; color: #fff; text-shadow: 0 6px 0 rgba(0, 0, 0, 0.25); }
  @keyframes rise { from { transform: translateY(380px); } to { transform: translateY(-700px); } }
</style>
