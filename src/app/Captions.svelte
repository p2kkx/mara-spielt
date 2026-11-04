<script lang="ts">
  import { captionState } from './state.svelte'
</script>

<!-- Visual only: the voice already speaks this text, so screen readers must not read it twice. -->
{#if captionState.text}
  <div class="caption" aria-hidden="true" data-testid="caption">{captionState.text}</div>
{:else if captionState.idle}
  <div class="caption idle" aria-hidden="true" data-testid="caption-idle">{captionState.idle}</div>
{/if}

<style>
  .caption {
    position: absolute;
    top: 28px;
    left: 190px;
    right: 330px;
    z-index: 50;
    text-align: center;
    font-size: 52px;
    font-weight: 600;
    line-height: 1.15;
    padding: 12px 36px;
    border-radius: 48px;
    background: var(--card); color: var(--ink);
    border: 6px solid var(--brand);
    box-shadow: 0 8px 0 var(--brand-soft);
    pointer-events: none;
  }
</style>
