<script lang="ts">
  import { BENCHMARKS, GITHUB_URL } from "#lib/site.ts";
  import Icon from "./Icon.svelte";
</script>

<section class="section section--hairline benchmarks" id="benchmarks" aria-labelledby="benchmarks-title">
  <div class="container">
    <div class="bench-head">
      <div>
        <span class="eyebrow">Benchmarks / TPC-H derived</span>
        <h2 class="display-2" id="benchmarks-title">84% off p99. Reproducible.</h2>
      </div>
      <div class="bench-intro">
        <p class="lede">
          No cherry-picked plans. Median across 30 runs on a fixed 96-vCPU
          instance, with 2.1B queries replayed through the sidecar and a
          concurrent index build.
        </p>
        <a class="inline-link" href={GITHUB_URL} target="_blank" rel="noreferrer noopener">
          <span>Read the harness spec</span>
          <Icon name="arrow-up-right" size={13} />
        </a>
      </div>
    </div>

    <div class="bench-grid">
      <div class="bench-hero">
        <div class="bench-hero-head">
          <span class="bench-id">BENCH_016</span>
          <span class="badge">30 RUNS</span>
        </div>
        <div class="bench-number">
          84<span>%</span>
        </div>
        <p class="bench-caption">median p99 reduction</p>

        <dl class="bench-mini">
          <div>
            <dt>Control path</dt>
            <dd>0.7<span>ms</span></dd>
          </div>
          <div>
            <dt>Queries analyzed</dt>
            <dd>12.4<span>B</span></dd>
          </div>
          <div>
            <dt>Deadlocks</dt>
            <dd>0<span>/run</span></dd>
          </div>
        </dl>

        <div class="bench-config">
          <span>96 vCPU</span>
          <span>384 GB</span>
          <span>PG 16.4</span>
          <span>2.1B/day</span>
        </div>
      </div>

      <div class="table-panel">
        <div class="table-head">
          <span class="table-title">Workload replay</span>
          <span class="table-meta">median · p99 · lower is better</span>
        </div>
        <div class="table-scroll">
          <table>
            <caption class="sr-only">
              PulseAI benchmark results by workload, comparing baseline and
              optimized p99 latency. Reduction is the median of 30 runs.
            </caption>
            <thead>
              <tr>
                <th scope="col">Workload</th>
                <th scope="col">Baseline</th>
                <th scope="col">PulseAI</th>
                <th scope="col">Delta</th>
              </tr>
            </thead>
            <tbody>
              {#each BENCHMARKS as row (row.workload)}
                <tr>
                  <th scope="row">
                    <span class="workload-name">{row.workload}</span>
                    <span class="workload-meta">{row.queries}</span>
                  </th>
                  <td class="mono-cell" data-label="Baseline">{row.baselineMs.toLocaleString("en-US")}ms</td>
                  <td class="mono-cell optimized" data-label="PulseAI">{row.optimizedMs.toLocaleString("en-US")}ms</td>
                  <td data-label="Delta">
                    <div class="delta">
                      <span class="delta-track" aria-hidden="true">
                        <span style={`width: ${row.reduction}%`}></span>
                      </span>
                      <span class="delta-value">−{row.reduction.toFixed(1)}%</span>
                    </div>
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        <div class="table-foot">
          <span>HARNESS: pulse-bench/2.4</span>
          <span>latency in milliseconds</span>
        </div>
      </div>
    </div>

    <p class="bench-note">
      Methodology: fixed instance class, warm cache, p99 sampled at the client.
      Reduction is computed against the same workload before any PulseAI index
      is present. Full harness and raw JSON are in the public repository.
    </p>
  </div>
</section>

<style>
  .benchmarks {
    background:
      radial-gradient(ellipse 52% 52% at 78% 44%, rgba(0, 255, 102, 0.03), transparent 68%),
      var(--bg);
  }

  .bench-head {
    display: grid;
    grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
    gap: 48px;
    align-items: end;
  }

  .bench-intro {
    max-width: 470px;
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

  .bench-grid {
    display: grid;
    margin-top: 54px;
    grid-template-columns: minmax(0, 0.38fr) minmax(0, 0.62fr);
    gap: 14px;
    align-items: stretch;
  }

  .bench-hero {
    display: flex;
    min-height: 400px;
    padding: 24px;
    flex-direction: column;
    border: 1px solid var(--line);
    border-radius: var(--radius-md);
    background:
      radial-gradient(circle at 24% 30%, rgba(0, 255, 102, 0.08), transparent 47%),
      linear-gradient(150deg, rgba(250, 250, 250, 0.03), transparent 32%),
      rgba(14, 16, 14, 0.62);
    box-shadow: var(--shadow-panel);
  }

  .bench-hero-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .bench-id {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.1em;
  }

  .bench-hero .badge {
    min-height: 18px;
    font-size: 7px;
  }

  .bench-number {
    margin-top: auto;
    color: var(--text);
    font-family: var(--font-mono);
    font-size: clamp(5.2rem, 9vw, 8.2rem);
    font-weight: 500;
    letter-spacing: -0.105em;
    line-height: 0.83;
  }

  .bench-number span {
    margin-left: 2px;
    color: var(--accent);
    font-size: 0.38em;
    letter-spacing: -0.04em;
  }

  .bench-caption {
    margin-top: 16px;
    color: var(--text-muted);
    font-family: var(--font-mono);
    font-size: 9px;
    letter-spacing: 0.035em;
  }

  .bench-mini {
    display: grid;
    padding-top: 20px;
    margin: 30px 0 0;
    border-top: 1px solid var(--line);
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
  }

  .bench-mini div {
    display: flex;
    flex-direction: column-reverse;
    gap: 5px;
  }

  .bench-mini dt {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 6.5px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .bench-mini dd {
    margin: 0;
    color: var(--text);
    font-family: var(--font-mono);
    font-size: 17px;
    font-weight: 500;
    letter-spacing: -0.04em;
    line-height: 1;
  }

  .bench-mini dd span {
    margin-left: 2px;
    color: var(--text-faint);
    font-size: 7px;
  }

  .bench-config {
    display: flex;
    margin-top: 24px;
    flex-wrap: wrap;
    gap: 5px;
  }

  .bench-config span {
    padding: 4px 6px;
    border: 1px solid rgba(250, 250, 250, 0.07);
    border-radius: 3px;
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 6.5px;
    letter-spacing: 0.05em;
    line-height: 1;
  }

  .table-panel {
    overflow: hidden;
    border: 1px solid var(--line);
    border-radius: var(--radius-md);
    background: rgba(14, 16, 14, 0.5);
    box-shadow: var(--shadow-panel);
  }

  .table-head {
    display: flex;
    min-height: 55px;
    padding-inline: 22px;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    border-bottom: 1px solid var(--line);
  }

  .table-title {
    color: var(--text);
    font-family: var(--font-mono);
    font-size: 9px;
    letter-spacing: 0.055em;
    text-transform: uppercase;
  }

  .table-meta {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 7px;
    letter-spacing: 0.02em;
  }

  .table-scroll {
    overflow-x: auto;
  }

  table {
    width: 100%;
    min-width: 570px;
    border-collapse: collapse;
  }

  th,
  td {
    padding: 19px 12px;
    border-bottom: 1px solid rgba(250, 250, 250, 0.055);
    text-align: left;
    vertical-align: middle;
  }

  th:first-child,
  td:first-child {
    padding-left: 22px;
  }

  th:last-child,
  td:last-child {
    padding-right: 22px;
  }

  thead th {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 6.5px;
    font-weight: 500;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  tbody th {
    font-weight: 400;
  }

  .workload-name {
    display: block;
    color: var(--text-muted);
    font-family: var(--font-mono);
    font-size: 9.5px;
    line-height: 1.4;
  }

  .workload-meta {
    display: block;
    margin-top: 5px;
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 6.5px;
    letter-spacing: 0.02em;
  }

  .mono-cell {
    color: #828a82;
    font-family: var(--font-mono);
    font-size: 9.5px;
    white-space: nowrap;
  }

  .mono-cell.optimized {
    color: var(--text);
  }

  .delta {
    display: flex;
    min-width: 98px;
    align-items: center;
    gap: 8px;
  }

  .delta-track {
    display: block;
    width: 54px;
    height: 3px;
    flex: 0 0 auto;
    overflow: hidden;
    border-radius: 999px;
    background: rgba(250, 250, 250, 0.055);
  }

  .delta-track span {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: var(--accent);
    box-shadow: 0 0 8px rgba(0, 255, 102, 0.3);
  }

  .delta-value {
    color: var(--accent);
    font-family: var(--font-mono);
    font-size: 8.5px;
    letter-spacing: -0.02em;
    white-space: nowrap;
  }

  .table-foot {
    display: flex;
    min-height: 42px;
    padding-inline: 22px;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 6.5px;
    letter-spacing: 0.04em;
  }

  .bench-note {
    max-width: 78ch;
    margin-top: 24px;
    color: var(--text-faint);
    font-size: 0.73rem;
    line-height: 1.65;
  }

  @media (max-width: 1060px) {
    .bench-head {
      grid-template-columns: minmax(0, 1fr);
      gap: 26px;
    }

    .bench-intro {
      max-width: 560px;
      justify-self: start;
    }

    .bench-grid {
      grid-template-columns: minmax(0, 1fr);
    }

    .bench-hero {
      min-height: 330px;
    }

    .bench-number {
      margin-top: 52px;
      font-size: 7.4rem;
    }
  }

  @media (max-width: 600px) {
    .bench-hero {
      min-height: 300px;
      padding: 20px;
    }

    .bench-number {
      font-size: 6.2rem;
    }

    .bench-mini dd {
      font-size: 15px;
    }

    .table-head {
      padding-inline: 15px;
    }

    .table-meta {
      display: none;
    }

    .table-scroll {
      overflow: visible;
    }

    table,
    tbody {
      display: block;
      min-width: 0;
    }

    thead {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }

    tbody tr {
      display: grid;
      padding: 15px;
      border-bottom: 1px solid rgba(250, 250, 250, 0.055);
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
    }

    tbody tr:last-child {
      border-bottom: 0;
    }

    tbody th {
      padding: 0;
      border: 0;
      grid-column: 1 / -1;
    }

    tbody td {
      padding: 0;
      border: 0;
    }

    tbody td::before {
      display: block;
      margin-bottom: 4px;
      color: var(--text-faint);
      content: attr(data-label);
      font-family: var(--font-mono);
      font-size: 6.5px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .workload-name {
      font-size: 10px;
    }

    .delta {
      min-width: 0;
    }

    .delta-track {
      display: none;
    }

    .delta-value {
      font-size: 9.5px;
    }

    .table-foot {
      padding-inline: 15px;
    }
  }
</style>
