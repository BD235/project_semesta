<script lang="ts">
  import type { Snippet } from "svelte";
  import { pointerSpotlight } from "#lib/selvia.ts";

  interface Props {
    children: Snippet;
  }

  let { children }: Props = $props();
</script>

<article class="feature-card" use:pointerSpotlight>
  <span class="card-spotlight" aria-hidden="true"></span>
  <div class="card-content">
    {@render children()}
  </div>
</article>

<style>
  .feature-card {
    position: relative;
    height: 100%;
    min-height: 100%;
    overflow: hidden;
    border: 1px solid var(--line);
    border-radius: var(--radius-md);
    background:
      linear-gradient(145deg, rgba(250, 250, 250, 0.035), transparent 30%),
      rgba(15, 17, 15, 0.62);
    box-shadow:
      var(--shadow-panel),
      0 0 0 1px rgba(0, 0, 0, 0.18);
    isolation: isolate;
  }

  .feature-card::before {
    position: absolute;
    top: 0;
    right: 24px;
    left: 24px;
    height: 1px;
    background: linear-gradient(90deg, transparent, rgba(250, 250, 250, 0.16), transparent);
    content: "";
  }

  .card-spotlight {
    position: absolute;
    inset: 0;
    z-index: -1;
    background: radial-gradient(
      360px circle at var(--spot-x, 50%) var(--spot-y, 50%),
      rgba(0, 255, 102, 0.075),
      transparent 68%
    );
    opacity: var(--spot-opacity, 0);
    pointer-events: none;
    transition: opacity 280ms var(--ease-out);
  }

  .card-content {
    display: flex;
    height: 100%;
    padding: 28px;
    flex-direction: column;
  }

  @media (max-width: 760px) {
    .card-content {
      padding: 22px;
    }
  }
</style>
