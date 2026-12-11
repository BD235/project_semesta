<script lang="ts">
  import {
    appendContentionPoint,
    buildContentionArea,
    buildContentionPath,
    contentionAt,
    createContentionSeries,
    type ContentionPoint,
  } from "#lib/metrics.ts";
  import FeatureCard from "./FeatureCard.svelte";
  import FeatureHeader from "./FeatureHeader.svelte";

  let series = $state<ContentionPoint[]>([...createContentionSeries()]);
  let reducedMotion = $state(false);

  const latest = $derived(series[series.length - 1] ?? contentionAt(0));
  const linePath = $derived(buildContentionPath(series));
  const areaPath = $derived(buildContentionArea(series));
  const nowY = $derived(
    (180 - 12 - Math.min(1, latest.waitMs / 40) * (180 - 24)).toFixed(2),
  );
  const chartLabel = $derived(
    `Lock wait p99 ${latest.waitMs} milliseconds, ${latest.blockedSessions} blocked sessions, 60 second rolling window`,
  );

  $effect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotion = media.matches;

    const handleChange = (event: MediaQueryListEvent): void => {
      reducedMotion = event.matches;
    };
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  });

  $effect(() => {
    if (reducedMotion) return;

    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      series = [...appendContentionPoint(series)];
    }, 1800);

    return () => window.clearInterval(timer);
  });
</script>

<FeatureCard>
  <FeatureHeader
    index="01"
    kicker="Lock telemetry"
    title="Real-time lock contention detection."
  >
    Sample the lock graph without touching application code. Blocked sessions,
    wait depth, and deadlock precursors surface before the queue backs up.
  </FeatureHeader>

  <div class="live-panel">
    <div class="live-head">
      <span class="live-status">
        <span class="status-dot" aria-hidden="true"></span>
        Live
      </span>
      <span class="live-window">window 60s</span>
    </div>

    <dl class="live-metrics">
      <div>
        <dt>Blocked</dt>
        <dd>{latest.blockedSessions}<span>sessions</span></dd>
      </div>
      <div>
        <dt>Wait p99</dt>
        <dd>{latest.waitMs}<span>ms</span></dd>
      </div>
      <div>
        <dt>Deadlocks</dt>
        <dd>0<span>/min</span></dd>
      </div>
    </dl>

    <div class="chart">
      <svg
        viewBox="0 0 640 180"
        preserveAspectRatio="none"
        role="img"
        aria-label={chartLabel}
      >
        <defs>
          <linearGradient id="lock-area-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#00FF66" stop-opacity="0.18" />
            <stop offset="100%" stop-color="#00FF66" stop-opacity="0" />
          </linearGradient>
        </defs>
        <line
          class="threshold"
          x1="12"
          x2="628"
          y1="43"
          y2="43"
          vector-effect="non-scaling-stroke"
        />
        <path d={areaPath} fill="url(#lock-area-fill)" />
        <path class="sparkline" d={linePath} vector-effect="non-scaling-stroke" />
        <circle class="now-point" cx="628" cy={nowY} r="2.5" />
      </svg>
      <div class="chart-axis" aria-hidden="true">
        <span>−60s</span>
        <span>wait_ms / threshold 32</span>
        <span>now</span>
      </div>
    </div>
  </div>

  <div class="card-footer">
    <span class="badge">PG_LOCKS</span>
    <span class="footer-note">0.4ms sampling cost</span>
  </div>
</FeatureCard>

<style>
  .live-panel {
    position: relative;
    z-index: 1;
    padding: 14px 14px 10px;
    margin-top: auto;
    border: 1px solid rgba(250, 250, 250, 0.07);
    border-radius: var(--radius-sm);
    background: rgba(6, 8, 7, 0.46);
  }

  .live-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .live-status {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    color: var(--accent);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .live-status .status-dot {
    width: 4px;
    height: 4px;
  }

  .live-status .status-dot::after {
    display: none;
  }

  .live-window {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.04em;
  }

  .live-metrics {
    display: grid;
    margin: 14px 0 8px;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
  }

  .live-metrics div {
    display: flex;
    flex-direction: column-reverse;
    gap: 4px;
  }

  .live-metrics dt {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 7px;
    letter-spacing: 0.09em;
    text-transform: uppercase;
  }

  .live-metrics dd {
    margin: 0;
    color: var(--text);
    font-family: var(--font-mono);
    font-size: 17px;
    font-weight: 500;
    letter-spacing: -0.04em;
    line-height: 1;
  }

  .live-metrics dd span {
    margin-left: 3px;
    color: var(--text-faint);
    font-size: 7.5px;
    letter-spacing: 0;
  }

  .chart {
    position: relative;
    margin-top: 4px;
    padding-top: 5px;
    background-image: linear-gradient(
      to bottom,
      transparent 24%,
      rgba(250, 250, 250, 0.045) 25%,
      transparent 25.5%,
      transparent 49%,
      rgba(250, 250, 250, 0.045) 50%,
      transparent 50.5%,
      transparent 74%,
      rgba(250, 250, 250, 0.045) 75%,
      transparent 75.5%
    );
  }

  .chart svg {
    display: block;
    width: 100%;
    height: 142px;
    overflow: visible;
  }

  .threshold {
    stroke: rgba(250, 250, 250, 0.13);
    stroke-dasharray: 2 5;
  }

  .sparkline {
    fill: none;
    stroke: var(--accent);
    stroke-width: 1.5;
    filter: drop-shadow(0 0 4px rgba(0, 255, 102, 0.32));
  }

  .now-point {
    fill: var(--accent);
    filter: drop-shadow(0 0 6px rgba(0, 255, 102, 0.6));
  }

  .chart-axis {
    display: flex;
    padding: 7px 1px 0;
    align-items: center;
    justify-content: space-between;
    border-top: 1px solid rgba(250, 250, 250, 0.05);
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 7px;
    letter-spacing: 0.03em;
  }

  .chart-axis span:nth-child(2) {
    color: var(--text-faint);
  }

  .card-footer {
    position: relative;
    z-index: 1;
    display: flex;
    padding-top: 17px;
    margin-top: 18px;
    align-items: center;
    justify-content: space-between;
    border-top: 1px solid var(--line);
  }

  .footer-note {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.02em;
  }

  @media (max-width: 760px) {
    .chart svg {
      height: 118px;
    }

    .live-metrics dd {
      font-size: 15px;
    }
  }
</style>
