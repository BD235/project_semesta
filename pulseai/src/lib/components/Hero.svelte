<script lang="ts">
  import CopyButton from "./CopyButton.svelte";
  import Icon from "./Icon.svelte";
  import TerminalDemo from "./TerminalDemo.svelte";
</script>

<section class="hero" id="top">
  <div class="hero-grid" aria-hidden="true"></div>
  <div class="hero-glow" aria-hidden="true"></div>

  <div class="container hero-inner">
    <div class="hero-copy">
      <div class="hero-kicker">
        <span class="badge badge--accent">
          <span class="status-dot" aria-hidden="true"></span>
          Engine v2.4
        </span>
        <span class="kicker-slash" aria-hidden="true">/</span>
        <span class="kicker-note">Postgres 13–17</span>
      </div>

      <h1 class="hero-title">
        84% off p99.
        <span class="hero-title-accent">Zero query rewrites<span class="accent">.</span></span>
      </h1>

      <p class="hero-sub">
        PulseAI reads PostgreSQL execution plans, derives the missing index, and
        lands it as a concurrent Drizzle migration. No proxy, no ORM changes, no
        query text leaving your VPC.
      </p>

      <div class="hero-actions">
        <div class="hero-command" id="quickstart">
          <CopyButton
            text="bun add @pulse/engine"
            variant="command"
            label="Copy install command"
          />
        </div>
        <a class="spec-link" href="#docs">
          <span>Read architecture specs</span>
          <Icon name="arrow-up-right" size={14} />
        </a>
      </div>

      <p class="hero-assurance">
        <span>Apache 2.0</span>
        <span>Self-hosted or managed</span>
        <span>No query data leaves your VPC</span>
      </p>

      <dl class="hero-stats">
        <div>
          <dt>P99 reduction</dt>
          <dd>84<span>%</span></dd>
        </div>
        <div>
          <dt>Sidecar overhead</dt>
          <dd>0.7<span>ms</span></dd>
        </div>
        <div>
          <dt>Queries analyzed</dt>
          <dd>12.4<span>B</span></dd>
        </div>
      </dl>
    </div>

    <div class="hero-terminal">
      <TerminalDemo />
    </div>
  </div>

  <div class="container trust-strip">
    <span class="trust-label">Powering data paths at</span>
    <div class="trust-names" aria-label="Customer names">
      <span>NORTHSTACK</span>
      <span>HALCYON</span>
      <span>MERIDIAN</span>
      <span>CIPHER</span>
      <span>KERNEL</span>
    </div>
    <span class="trust-code" aria-hidden="true">[ 05 / 05 ]</span>
  </div>
</section>

<style>
  .hero {
    position: relative;
    padding-top: 82px;
    overflow: hidden;
  }

  .hero-grid,
  .hero-glow {
    position: absolute;
    pointer-events: none;
  }

  .hero-grid {
    inset: 0;
    background-image:
      linear-gradient(rgba(250, 250, 250, 0.04) 1px, transparent 1px),
      linear-gradient(90deg, rgba(250, 250, 250, 0.04) 1px, transparent 1px);
    background-size: 74px 74px;
    mask-image: linear-gradient(to bottom, black 0%, rgba(0, 0, 0, 0.35) 62%, transparent 94%);
    opacity: 0.6;
  }

  .hero-glow {
    top: -240px;
    right: -180px;
    width: 880px;
    height: 720px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(0, 255, 102, 0.105), transparent 67%);
    filter: blur(20px);
  }

  .hero-inner {
    position: relative;
    z-index: 1;
    display: grid;
    padding-block: 24px 78px;
    grid-template-columns: minmax(0, 1.03fr) minmax(0, 0.97fr);
    gap: 64px;
    align-items: center;
  }

  .hero-copy {
    animation: hero-enter 780ms var(--ease-out) both;
  }

  .hero-kicker {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .hero-kicker .badge {
    min-height: 24px;
    font-size: 8px;
  }

  .hero-kicker .status-dot {
    width: 4px;
    height: 4px;
  }

  .hero-kicker .status-dot::after {
    display: none;
  }

  .kicker-slash {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 11px;
  }

  .kicker-note {
    color: var(--text-dim);
    font-family: var(--font-mono);
    font-size: 9px;
    letter-spacing: 0.13em;
    text-transform: uppercase;
  }

  .hero-title {
    max-width: 14ch;
    margin-top: 24px;
    font-size: clamp(3.2rem, 5.1vw, 5.1rem);
    font-weight: 540;
    letter-spacing: -0.058em;
    line-height: 0.95;
  }

  .hero-title-accent {
    display: block;
    color: #f2f5f2;
  }

  .hero-sub {
    max-width: 53ch;
    margin-top: 25px;
    color: var(--text-muted);
    font-size: clamp(0.98rem, 1.12vw, 1.075rem);
    line-height: 1.65;
  }

  .hero-actions {
    display: flex;
    margin-top: 33px;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
  }

  .hero-command {
    scroll-margin-top: calc(var(--nav-height) + 28px);
  }

  .spec-link {
    display: inline-flex;
    min-height: 48px;
    padding: 0 16px;
    align-items: center;
    gap: 9px;
    border: 1px solid var(--line);
    border-radius: var(--radius-sm);
    color: var(--text-muted);
    font-family: var(--font-mono);
    font-size: 10px;
    letter-spacing: 0.015em;
    line-height: 1;
    transition:
      color 170ms var(--ease-out),
      border-color 170ms var(--ease-out),
      background-color 170ms var(--ease-out);
  }

  .spec-link:hover {
    border-color: var(--line-strong);
    background: rgba(250, 250, 250, 0.035);
    color: var(--text);
  }

  .hero-assurance {
    display: flex;
    margin-top: 15px;
    flex-wrap: wrap;
    gap: 6px 0;
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 8.5px;
    letter-spacing: 0.015em;
  }

  .hero-assurance span {
    display: inline-flex;
    align-items: center;
  }

  .hero-assurance span + span::before {
    padding-inline: 8px;
    color: var(--text-faint);
    content: "/";
  }

  .hero-stats {
    display: grid;
    padding-top: 24px;
    margin: 42px 0 0;
    border-top: 1px solid var(--line);
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 24px;
  }

  .hero-stats div {
    display: flex;
    flex-direction: column-reverse;
    gap: 6px;
  }

  .hero-stats dt {
    color: var(--text-dim);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.11em;
    line-height: 1.3;
    text-transform: uppercase;
  }

  .hero-stats dd {
    margin: 0;
    color: var(--text);
    font-family: var(--font-mono);
    font-size: 23px;
    font-weight: 520;
    letter-spacing: -0.055em;
    line-height: 1;
  }

  .hero-stats dd span {
    margin-left: 1px;
    color: var(--accent);
    font-size: 11px;
    letter-spacing: 0;
  }

  .hero-terminal {
    position: relative;
    animation: hero-enter 900ms 100ms var(--ease-out) both;
  }

  .trust-strip {
    position: relative;
    z-index: 1;
    display: flex;
    min-height: 62px;
    align-items: center;
    border-top: 1px solid var(--line);
    gap: 38px;
  }

  .trust-label {
    flex: 0 0 auto;
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }

  .trust-names {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    align-items: center;
    gap: 18px 34px;
  }

  .trust-names span {
    color: #7c847c;
    font-family: var(--font-mono);
    font-size: 10px;
    font-weight: 520;
    letter-spacing: 0.16em;
  }

  .trust-code {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.1em;
  }

  @keyframes hero-enter {
    from {
      opacity: 0;
      transform: translateY(14px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @media (max-width: 1140px) {
    .hero-inner {
      grid-template-columns: minmax(0, 1fr);
      gap: 56px;
    }

    .hero-copy {
      max-width: 760px;
    }

    .hero-title {
      max-width: 16ch;
      font-size: clamp(3.5rem, 8vw, 5.4rem);
    }

    .hero-terminal {
      width: 100%;
      max-width: 760px;
    }
  }

  @media (max-width: 760px) {
    .hero {
      padding-top: 54px;
    }

    .hero-inner {
      padding-block: 8px 58px;
      gap: 44px;
    }

    .hero-title {
      margin-top: 20px;
      font-size: clamp(2.9rem, 13vw, 4.2rem);
      line-height: 0.97;
    }

    .hero-actions {
      align-items: stretch;
    }

    .hero-command {
      width: 100%;
    }

    .spec-link {
      width: 100%;
      justify-content: space-between;
    }

    .hero-stats {
      gap: 14px;
    }

    .hero-stats dd {
      font-size: 19px;
    }

    .trust-strip {
      padding-block: 18px;
      align-items: flex-start;
      flex-direction: column;
      gap: 14px;
    }

    .trust-names {
      gap: 12px 24px;
    }

    .trust-code {
      display: none;
    }
  }

  @media (max-width: 440px) {
    .hero-assurance span:last-child {
      display: none;
    }

    .trust-names {
      gap: 10px 12px;
    }

    .hero-stats dd {
      font-size: 17px;
    }

    .hero-stats dt {
      font-size: 7px;
    }
  }
</style>
