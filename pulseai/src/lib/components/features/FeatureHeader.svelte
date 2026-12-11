<script lang="ts">
  import type { Snippet } from "svelte";

  interface Props {
    index: string;
    kicker: string;
    title: string;
    children: Snippet;
  }

  let { index, kicker, title, children }: Props = $props();
</script>

<header class="feature-header">
  <div class="feature-meta">
    <span class="feature-index">{index}</span>
    <span class="feature-kicker">{kicker}</span>
    <span class="feature-rule" aria-hidden="true"></span>
  </div>
  <h3>{title}</h3>
  <div class="feature-copy">
    {@render children()}
  </div>
</header>

<style>
  .feature-header {
    position: relative;
    z-index: 1;
  }

  .feature-meta {
    display: flex;
    align-items: center;
    gap: 9px;
    color: var(--text-dim);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.12em;
    line-height: 1;
    text-transform: uppercase;
  }

  .feature-index {
    color: var(--accent);
  }

  .feature-rule {
    width: 26px;
    height: 1px;
    margin-left: 2px;
    background: var(--line-strong);
  }

  h3 {
    max-width: 20ch;
    margin-top: 17px;
    color: var(--text);
    font-size: clamp(1.35rem, 2vw, 1.65rem);
    font-weight: 520;
    letter-spacing: -0.035em;
    line-height: 1.12;
  }

  .feature-copy {
    max-width: 46ch;
    margin-top: 10px;
    color: var(--text-muted);
    font-size: 0.86rem;
    line-height: 1.62;
  }
</style>
