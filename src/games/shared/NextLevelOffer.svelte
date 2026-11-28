<script lang="ts">
  import { icon } from '../../core/img'

  // Shown when a level has been played enough: stay (repeat icon) or go harder (rocket icon).
  let { onstay, onharder }: { onstay: () => void; onharder: () => void } = $props()
</script>

<div class="offer" data-testid="offer">
  <button aria-label="weiter" onclick={onstay}><img src={icon('1F501')} alt="" /></button>
  <button aria-label="schwerer" onclick={onharder}><img src={icon('1F680')} alt="" /></button>
</div>

<style>
  .offer { position: absolute; inset: 0; z-index: 5; background: rgba(255, 255, 255, 0.85); display: flex; gap: 100px; align-items: center; justify-content: center; }
  button { width: 340px; height: 340px; border-radius: 60px; background: var(--card); color: var(--ink); box-shadow: 0 12px 0 var(--brand); display: grid; place-items: center; }
  img { width: 230px; height: 230px; }
</style>
