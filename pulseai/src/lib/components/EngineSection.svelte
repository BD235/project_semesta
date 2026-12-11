<script lang="ts">
  import { toCodeLines } from "#lib/highlight.ts";
  import CopyButton from "./CopyButton.svelte";

  const CONFIG_SOURCE = `import { defineConfig } from "@pulse/engine";

export default defineConfig({
  target: "postgres://primary.internal",
  mode: "ci",
  replay: {
    window: "12h",
    runs: 30,
  },
  safety: {
    maxLockWaitMs: 50,
    requireConcurrentIndexes: true,
    rollbackBelowP99Gain: 0.15,
  },
});`;

  const CONFIG_LINES = toCodeLines(CONFIG_SOURCE, "ts");

  const STEPS = [
    {
      index: "01",
      id: "OBSERVE",
      title: "Read the wire. Not the code.",
      description:
        "Capture protocol v3 frames from a read-only lane. Normalize statements into fingerprints and plan shapes without an application SDK.",
      meta: "0.7ms / frame",
    },
    {
      index: "02",
      id: "INFER",
      title: "Replay before you recommend.",
      description:
        "Search index candidates and join orders against sampled cardinalities. Every proposal is benchmarked over 30 deterministic runs.",
      meta: "30 runs / candidate",
    },
    {
      index: "03",
      id: "APPLY",
      title: "Ship a migration. Not a ticket.",
      description:
        "Emit a concurrent index build and a typed Drizzle diff. The CI gate fails closed on lock-wait or p99 regression.",
      meta: "0 blocking writes",
    },
  ] as const;
</script>

<section class="section section--hairline engine" id="engine" aria-labelledby="engine-title">
  <div class="container">
    <div class="section-head">
      <div>
        <span class="eyebrow">Engine / deterministic pipeline</span>
        <h2 class="display-2" id="engine-title">
          Optimization is a build artifact, not a dashboard.
        </h2>
      </div>
      <div class="section-intro">
        <p class="lede">
          Sampling feeds a cost-model search. The search produces a migration
          commit. No recommendation queue, no human guessing at execution plans,
          no proxy in the hot path.
        </p>
      </div>
    </div>

    <div class="engine-grid">
      <ol class="engine-pipeline">
        {#each STEPS as step (step.id)}
          <li>
            <span class="step-number">{step.index}</span>
            <div class="step-copy">
              <span class="step-id">{step.id}</span>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </div>
            <span class="step-meta">{step.meta}</span>
          </li>
        {/each}
      </ol>

      <div class="config-panel">
        <div class="config-head">
          <span class="config-file">
            <span class="status-dot" aria-hidden="true"></span>
            pulse.config.ts
          </span>
          <div class="config-actions">
            <span class="badge">TYPE-SAFE</span>
            <CopyButton text={CONFIG_SOURCE} label="Copy PulseAI config" />
          </div>
        </div>

        <pre class="config-code" aria-label="Typed PulseAI CI configuration"><code>{#each CONFIG_LINES as line (line.number)}<span class="config-line"><span class="config-number">{String(line.number).padStart(2, "0")}</span><span class="config-text">{#each line.tokens as token, tokenIndex (tokenIndex)}<span class={`code-token--${token.kind}`}>{token.text}</span>{/each}</span></span>{/each}</code></pre>

        <div class="config-footer">
          <span>schema v2 · validated</span>
          <span>target: replica → primary</span>
        </div>
      </div>
    </div>

    <div class="engine-notes">
      <span><i aria-hidden="true"></i>Sampled, never intercepted</span>
      <span><i aria-hidden="true"></i>Confidence intervals attached</span>
      <span><i aria-hidden="true"></i>Reversible by construction</span>
      <span class="engine-rev">ENGINE_REV 2.4.0</span>
    </div>
  </div>
</section>

<style>
  .engine {
    background:
      radial-gradient(ellipse 45% 55% at 83% 34%, rgba(0, 255, 102, 0.035), transparent 67%),
      linear-gradient(180deg, var(--bg), #0b0d0b 48%, var(--bg));
  }

  .section-head {
    display: grid;
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
    gap: 48px;
    align-items: end;
  }

  .section-intro {
    max-width: 470px;
    justify-self: end;
    padding-bottom: 4px;
  }

  .engine-grid {
    display: grid;
    margin-top: 58px;
    grid-template-columns: minmax(0, 0.97fr) minmax(0, 1.03fr);
    gap: 60px;
    align-items: start;
  }

  .engine-pipeline li {
    display: grid;
    padding: 24px 0 26px;
    grid-template-columns: 42px minmax(0, 1fr);
    gap: 16px;
    border-top: 1px solid var(--line);
  }

  .engine-pipeline li:last-child {
    border-bottom: 1px solid var(--line);
  }

  .step-number {
    padding-top: 2px;
    color: var(--accent);
    font-family: var(--font-mono);
    font-size: 9px;
    letter-spacing: 0.04em;
  }

  .step-id {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.12em;
  }

  .step-copy h3 {
    margin-top: 8px;
    color: var(--text);
    font-size: 1.16rem;
    font-weight: 510;
    letter-spacing: -0.025em;
    line-height: 1.25;
  }

  .step-copy p {
    max-width: 52ch;
    margin-top: 9px;
    color: var(--text-muted);
    font-size: 0.84rem;
    line-height: 1.6;
  }

  .step-meta {
    grid-column: 2;
    margin-top: 2px;
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 7.5px;
    letter-spacing: 0.04em;
  }

  .config-panel {
    position: sticky;
    top: calc(var(--nav-height) + 32px);
    overflow: hidden;
    border: 1px solid rgba(250, 250, 250, 0.1);
    border-radius: var(--radius-md);
    background: rgba(9, 11, 10, 0.82);
    box-shadow: var(--shadow-panel);
  }

  .config-head {
    display: flex;
    min-height: 42px;
    padding-inline: 13px 8px;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    border-bottom: 1px solid var(--line);
    background: rgba(250, 250, 250, 0.018);
  }

  .config-file {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    color: #777f77;
    font-family: var(--font-mono);
    font-size: 8.5px;
    letter-spacing: 0.015em;
  }

  .config-file .status-dot {
    width: 4px;
    height: 4px;
    box-shadow: none;
  }

  .config-file .status-dot::after {
    display: none;
  }

  .config-actions {
    display: flex;
    align-items: center;
    gap: 7px;
  }

  .config-actions .badge {
    min-height: 18px;
    padding-inline: 6px;
    font-size: 7px;
  }

  .config-code {
    padding: 18px 0 20px;
    margin: 0;
    overflow-x: auto;
    background:
      radial-gradient(circle at 100% 0%, rgba(0, 255, 102, 0.035), transparent 42%),
      rgba(6, 8, 7, 0.36);
    font-family: var(--font-mono);
    font-size: 10.5px;
    font-variant-ligatures: none;
    line-height: 1.62;
  }

  .config-line {
    display: flex;
    min-width: max-content;
    padding-inline: 14px 20px;
  }

  .config-number {
    width: 2.5em;
    flex: 0 0 auto;
    padding-right: 1.1em;
    color: var(--text-faint);
    font-size: 8.5px;
    text-align: right;
    user-select: none;
  }

  .config-text {
    white-space: pre;
  }

  .config-footer {
    display: flex;
    min-height: 34px;
    padding-inline: 14px;
    align-items: center;
    justify-content: space-between;
    border-top: 1px solid var(--line);
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 7px;
    letter-spacing: 0.02em;
  }

  .engine-notes {
    display: flex;
    padding-top: 18px;
    margin-top: 38px;
    flex-wrap: wrap;
    align-items: center;
    gap: 9px 24px;
    border-top: 1px solid var(--line);
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 8px;
  }

  .engine-notes span {
    display: inline-flex;
    align-items: center;
    gap: 7px;
  }

  .engine-notes i {
    display: inline-block;
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: var(--accent);
    opacity: 0.75;
  }

  .engine-rev {
    margin-left: auto;
    color: var(--text-faint);
    letter-spacing: 0.07em;
  }

  @media (max-width: 1000px) {
    .section-head {
      grid-template-columns: minmax(0, 1fr);
      gap: 26px;
    }

    .section-intro {
      max-width: 560px;
      justify-self: start;
    }

    .engine-grid {
      grid-template-columns: minmax(0, 1fr);
      gap: 36px;
    }

    .config-panel {
      position: relative;
      top: auto;
    }

    .engine-notes .engine-rev {
      display: none;
    }
  }

  @media (max-width: 560px) {
    .engine-pipeline li {
      grid-template-columns: 32px minmax(0, 1fr);
      gap: 10px;
    }

    .config-code {
      font-size: 9.5px;
    }
  }
</style>
