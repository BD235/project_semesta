<script lang="ts">
  import Icon from "../Icon.svelte";
  import IndexMigrationCard from "./IndexMigrationCard.svelte";
  import LockContentionCard from "./LockContentionCard.svelte";
  import SidecarCard from "./SidecarCard.svelte";
</script>

<section class="section section--hairline features" aria-labelledby="features-title">
  <div class="container">
    <div class="features-head">
      <div>
        <span class="eyebrow">Core systems / 01—03</span>
        <h2 class="display-2" id="features-title">
          Read the plan.<br />
          Ship the index.
        </h2>
      </div>
      <div class="features-intro">
        <p class="lede">
          PulseAI separates observation, inference, and application. Each stage
          is deterministic, inspectable, and safe to run against a production
          PostgreSQL primary.
        </p>
        <a class="inline-link" href="#docs">
          <span>Inspect the safety model</span>
          <Icon name="arrow-right" size={13} />
        </a>
      </div>
    </div>

    <div class="bento">
      <div class="bento-cell bento-cell--lock">
        <LockContentionCard />
      </div>
      <div class="bento-cell bento-cell--migration">
        <IndexMigrationCard />
      </div>
      <div class="bento-cell bento-cell--sidecar">
        <SidecarCard />
      </div>
    </div>

    <div class="constraint-bar" aria-label="Engine constraints">
      <span><i aria-hidden="true"></i>Read-only wire inspection</span>
      <span><i aria-hidden="true"></i>No external query egress</span>
      <span><i aria-hidden="true"></i>Rollback on p99 regression</span>
      <span class="constraint-code">APACHE 2.0 CORE</span>
    </div>
  </div>
</section>

<style>
  .features {
    background:
      radial-gradient(ellipse 55% 60% at 50% 0%, rgba(0, 255, 102, 0.035), transparent 65%),
      var(--bg);
  }

  .features-head {
    display: grid;
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
    gap: 48px;
    align-items: end;
  }

  .features-intro {
    max-width: 450px;
    justify-self: end;
    padding-bottom: 4px;
  }

  .inline-link {
    display: inline-flex;
    margin-top: 18px;
    align-items: center;
    gap: 8px;
    color: var(--text-muted);
    font-family: var(--font-mono);
    font-size: 9px;
    letter-spacing: 0.025em;
    transition: color 160ms var(--ease-out);
  }

  .inline-link:hover {
    color: var(--accent);
  }

  .bento {
    display: grid;
    margin-top: 54px;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 14px;
  }

  .bento-cell {
    display: flex;
    min-width: 0;
  }

  .bento-cell--lock {
    grid-column: span 7;
  }

  .bento-cell--migration {
    grid-column: span 5;
  }

  .bento-cell--sidecar {
    grid-column: span 12;
  }

  .constraint-bar {
    display: flex;
    padding-top: 18px;
    margin-top: 22px;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 24px;
    border-top: 1px solid var(--line);
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.015em;
  }

  .constraint-bar span {
    display: inline-flex;
    align-items: center;
    gap: 7px;
  }

  .constraint-bar i {
    display: inline-block;
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: var(--accent);
    opacity: 0.75;
  }

  .constraint-code {
    margin-left: auto;
    color: var(--text-faint);
    letter-spacing: 0.08em;
  }

  @media (max-width: 1000px) {
    .features-head {
      grid-template-columns: minmax(0, 1fr);
      gap: 26px;
    }

    .features-intro {
      max-width: 540px;
      justify-self: start;
    }

    .bento-cell--lock,
    .bento-cell--migration {
      grid-column: span 12;
    }
  }

  @media (max-width: 700px) {
    .bento {
      margin-top: 38px;
    }

    .constraint-bar {
      gap: 9px 18px;
    }

    .constraint-code {
      display: none;
    }
  }
</style>
