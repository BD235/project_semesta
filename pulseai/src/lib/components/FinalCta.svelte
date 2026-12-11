<script lang="ts">
  import CopyButton from "./CopyButton.svelte";
  import Icon from "./Icon.svelte";
</script>

<section class="final-cta" aria-labelledby="final-cta-title">
  <div class="container">
    <div class="cta-panel">
      <div class="cta-grid" aria-hidden="true"></div>
      <div class="cta-glow" aria-hidden="true"></div>

      <div class="cta-content">
        <span class="eyebrow">Deploy / 10 minute setup</span>
        <h2 id="final-cta-title">
          Your p99 is a build artifact.<br />
          <span>Treat it like one.</span>
        </h2>
        <p>
          Point the engine at a replica, replay one workload window, and open
          your first index migration PR. No credit card, no data egress, no
          agent on the primary.
        </p>
        <div class="cta-actions">
          <CopyButton text="bun add @pulse/engine" variant="command" label="Copy install command" />
          <a class="btn" href="#docs">
            Read the specs
            <Icon name="arrow-up-right" size={14} />
          </a>
        </div>
        <div class="cta-meta">
          <span>14-day trial</span>
          <span>Read-only by default</span>
          <span>Apache 2.0 core</span>
        </div>
      </div>

      <div class="cta-aside" aria-hidden="true">
        <span class="cta-prompt">&gt;_</span>
        <span class="cta-instruction">pulse optimize --ci</span>
        <span class="cta-signal">
          <span class="status-dot"></span>
          waiting for workload
        </span>
      </div>
    </div>
  </div>
</section>

<style>
  .final-cta {
    padding-block: 56px 108px;
  }

  .cta-panel {
    position: relative;
    overflow: hidden;
    padding: 72px clamp(28px, 6vw, 78px);
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-md);
    background:
      linear-gradient(120deg, rgba(250, 250, 250, 0.035), transparent 38%),
      #0c0e0c;
    box-shadow:
      var(--shadow-panel),
      0 0 80px -50px rgba(0, 255, 102, 0.28);
  }

  .cta-grid {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(250, 250, 250, 0.035) 1px, transparent 1px),
      linear-gradient(90deg, rgba(250, 250, 250, 0.035) 1px, transparent 1px);
    background-size: 44px 44px;
    mask-image: linear-gradient(90deg, black, transparent 68%);
    opacity: 0.65;
  }

  .cta-glow {
    position: absolute;
    top: -40%;
    right: -12%;
    width: 640px;
    height: 640px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(0, 255, 102, 0.1), transparent 64%);
  }

  .cta-content {
    position: relative;
    z-index: 1;
    max-width: 760px;
  }

  .cta-content h2 {
    margin-top: 20px;
    color: var(--text);
    font-size: clamp(2.3rem, 4.4vw, 3.9rem);
    font-weight: 530;
    letter-spacing: -0.055em;
    line-height: 1.02;
  }

  .cta-content h2 span {
    color: #aeb5ae;
  }

  .cta-content p {
    max-width: 58ch;
    margin-top: 20px;
    color: var(--text-muted);
    font-size: 0.95rem;
    line-height: 1.65;
  }

  .cta-actions {
    display: flex;
    margin-top: 30px;
    flex-wrap: wrap;
    gap: 12px;
  }

  .cta-actions :global(.command-copy) {
    min-height: 44px;
  }

  .cta-meta {
    display: flex;
    margin-top: 17px;
    flex-wrap: wrap;
    gap: 7px 18px;
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 8px;
  }

  .cta-meta span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .cta-meta span::before {
    width: 3px;
    height: 3px;
    border-radius: 50%;
    background: var(--accent);
    content: "";
    opacity: 0.65;
  }

  .cta-aside {
    position: absolute;
    right: clamp(28px, 6vw, 78px);
    bottom: 44px;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.025em;
  }

  .cta-prompt {
    color: var(--accent);
  }

  .cta-instruction {
    color: var(--text-faint);
  }

  .cta-signal {
    display: inline-flex;
    margin-left: 10px;
    align-items: center;
    gap: 6px;
    color: var(--text-faint);
  }

  .cta-signal .status-dot {
    width: 4px;
    height: 4px;
    box-shadow: none;
  }

  .cta-signal .status-dot::after {
    display: none;
  }

  @media (max-width: 900px) {
    .cta-panel {
      padding-block: 54px;
    }

    .cta-aside {
      position: relative;
      right: auto;
      bottom: auto;
      margin-top: 30px;
      padding-top: 18px;
      border-top: 1px solid var(--line);
    }
  }

  @media (max-width: 560px) {
    .final-cta {
      padding-block: 28px 78px;
    }

    .cta-panel {
      padding: 38px 22px;
      border-radius: var(--radius-md);
    }

    .cta-actions > :global(*) {
      width: 100%;
    }

    .cta-actions :global(.btn) {
      justify-content: space-between;
    }

    .cta-aside {
      flex-wrap: wrap;
    }
  }
</style>
