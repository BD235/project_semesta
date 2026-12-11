<script lang="ts">
  import { cx } from "#lib/selvia.ts";

  interface Props {
    compact?: boolean;
    class?: string;
  }

  let { compact = false, class: className = "" }: Props = $props();
</script>

<a class={cx("brand", className)} href="#top" aria-label="PulseAI home">
  <span class="brand-mark" aria-hidden="true">
    <span class="brand-prompt">&gt;_</span>
  </span>
  {#if !compact}
    <span class="brand-name">PULSE_AI</span>
    <span class="brand-status">
      <span class="status-dot" aria-hidden="true"></span>
      <span class="sr-only">All systems operational</span>
    </span>
  {/if}
</a>

<style>
  .brand {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    min-height: 40px;
    color: var(--text);
  }

  .brand-mark {
    display: grid;
    width: 29px;
    height: 29px;
    place-items: center;
    border: 1px solid var(--line-strong);
    border-radius: 8px;
    background:
      linear-gradient(145deg, rgba(0, 255, 102, 0.11), transparent 58%),
      #0d100e;
    box-shadow: inset 0 1px 0 rgba(250, 250, 250, 0.06);
    transition:
      border-color 180ms var(--ease-out),
      box-shadow 180ms var(--ease-out);
  }

  .brand:hover .brand-mark {
    border-color: var(--accent-line);
    box-shadow: 0 0 22px rgba(0, 255, 102, 0.12);
  }

  .brand-prompt {
    color: var(--accent);
    font-family: var(--font-mono);
    font-size: 10px;
    font-weight: 650;
    letter-spacing: -0.08em;
    transform: translateX(-1px);
  }

  .brand-name {
    font-family: var(--font-mono);
    font-size: 12px;
    font-weight: 580;
    letter-spacing: 0.1em;
    line-height: 1;
  }

  .brand-status {
    display: inline-flex;
    margin-left: 1px;
  }
</style>
