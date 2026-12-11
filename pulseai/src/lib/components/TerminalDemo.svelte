<script lang="ts">
  import { toCodeLines } from "#lib/highlight.ts";
  import CopyButton from "./CopyButton.svelte";
  import Icon from "./Icon.svelte";

  const QUERY_SOURCE = `-- slow path · 412.8ms p99
EXPLAIN ANALYZE
SELECT u.email, count(q.id) AS query_count
FROM users u
JOIN query_logs q ON q.user_id = u.id
WHERE q.occurred_at > now() - interval '7 days'
  AND q.status = 'error'
GROUP BY u.email
ORDER BY query_count DESC
LIMIT 25;`;

  const OPTIMIZED_SOURCE = `-- pulse rewrite · accepted in 0.8 ms
CREATE INDEX CONCURRENTLY IF NOT EXISTS
  query_logs_status_occurred_user_idx
  ON query_logs (status, occurred_at DESC, user_id);

SELECT u.email, count(q.id) AS query_count
FROM users u
JOIN query_logs q ON q.user_id = u.id
WHERE q.occurred_at > now() - interval '7 days'
  AND q.status = 'error'
GROUP BY u.email
ORDER BY query_count DESC
LIMIT 25;`;

  const TABS = [
    { id: "query", label: "INPUT.SQL" },
    { id: "optimized", label: "OPTIMIZED.SQL" },
  ] as const;

  type TabId = (typeof TABS)[number]["id"];

  let activeTab = $state<TabId>("query");

  const activeSource = $derived(
    activeTab === "query" ? QUERY_SOURCE : OPTIMIZED_SOURCE,
  );
  const lines = $derived(toCodeLines(activeSource, "sql"));
  const lineLabel = $derived(`${lines.length} lines`);

  function selectTab(tab: TabId): void {
    activeTab = tab;
  }

  function handleTabKeydown(event: KeyboardEvent): void {
    const target = event.currentTarget;
    if (!(target instanceof HTMLButtonElement)) return;

    const isHorizontal = event.key === "ArrowLeft" || event.key === "ArrowRight";
    const isEdge = event.key === "Home" || event.key === "End";
    if (!isHorizontal && !isEdge) return;

    event.preventDefault();
    const current = TABS.findIndex((tab) => tab.id === activeTab);
    let next = current;

    if (event.key === "ArrowLeft") next = (current - 1 + TABS.length) % TABS.length;
    if (event.key === "ArrowRight") next = (current + 1) % TABS.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = TABS.length - 1;

    const nextTab = TABS[next];
    if (nextTab) {
      activeTab = nextTab.id;
      target.parentElement
        ?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
        .item(next)
        ?.focus();
    }
  }
</script>

<div class="terminal-frame">
  <div class="terminal" aria-label="PulseAI query optimization preview">
    <div class="terminal-titlebar">
      <div class="window-controls" aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
      </div>
      <div class="terminal-path">
        <span class="path-home">~/pulse</span><span class="path-leaf">/ci</span>
      </div>
      <div class="terminal-connection">
        <span class="status-dot" aria-hidden="true"></span>
        <span>CONNECTED</span>
      </div>
    </div>

    <div class="terminal-tabs-row">
      <div class="terminal-tabs" role="tablist" aria-label="Query view">
        {#each TABS as tab (tab.id)}
          <button
            type="button"
            role="tab"
            id="tab-{tab.id}"
            aria-selected={activeTab === tab.id}
            aria-controls="terminal-panel"
            tabindex={activeTab === tab.id ? 0 : -1}
            class:active={activeTab === tab.id}
            onclick={() => selectTab(tab.id)}
            onkeydown={handleTabKeydown}
          >
            <span class="tab-marker" aria-hidden="true"></span>
            {tab.label}
          </button>
        {/each}
      </div>
      <span class="tab-meta">{lineLabel}</span>
    </div>

    <div
      class="terminal-panel"
      id="terminal-panel"
      role="tabpanel"
      aria-labelledby="tab-{activeTab}"
      tabindex="0"
    >
      <div class="code-toolbar">
        <span class="code-file">
          <span class="status-dot" aria-hidden="true"></span>
          {activeTab === "query" ? "query.sql" : "query.optimized.sql"}
        </span>
        <CopyButton
          text={activeSource}
          label={activeTab === "query" ? "Copy SQL query" : "Copy optimized SQL"}
        />
      </div>

      <div class="code-scroll">
        <pre class="code-block"><code>{#each lines as line (line.number)}<span
              class="code-line"
              class:accent-line={activeTab === "optimized" && line.number >= 2 && line.number <= 4}
            ><span class="line-number">{String(line.number).padStart(2, "0")}</span><span
                class="line-content"
              >{#each line.tokens as token, tokenIndex (tokenIndex)}<span class={`code-token--${token.kind}`}>{token.text}</span>{/each}</span></span>{/each}</code></pre>
      </div>

      <div class="readout">
        {#if activeTab === "query"}
          <div class="readout-head">
            <span class="readout-status">
              <span class="status-dot" aria-hidden="true"></span>
              PLAN ANALYSIS
            </span>
            <span class="readout-checksum">checksum 8f2c·91ae</span>
          </div>
          <dl class="readout-metrics">
            <div>
              <dt>P99 LATENCY</dt>
              <dd>412.8<span>ms</span></dd>
            </div>
            <div>
              <dt>ROWS SCANNED</dt>
              <dd>1.24<span>M</span></dd>
            </div>
            <div>
              <dt>ACCESS PATH</dt>
              <dd class="readout-text">Seq Scan</dd>
            </div>
          </dl>
          <button class="readout-action" type="button" onclick={() => selectTab("optimized")}>
            <span>View generated index</span>
            <Icon name="arrow-right" size={13} />
          </button>
        {:else}
          <div class="readout-head">
            <span class="readout-status readout-status--accent">
              <span class="status-dot" aria-hidden="true"></span>
              REWRITE APPLIED
            </span>
            <span class="readout-checksum">0 write locks</span>
          </div>
          <dl class="readout-metrics">
            <div>
              <dt>P99 LATENCY</dt>
              <dd class="accent">66.0<span>ms</span></dd>
            </div>
            <div>
              <dt>REDUCTION</dt>
              <dd class="accent">−84.0<span>%</span></dd>
            </div>
            <div>
              <dt>ACCESS PATH</dt>
              <dd class="readout-text">Index Scan</dd>
            </div>
          </dl>
          <div class="latency-compare" aria-label="Latency comparison">
            <span class="latency-label">BEFORE</span>
            <span class="latency-track"><span class="latency-fill latency-fill--before"></span></span>
            <span class="latency-value">412.8ms</span>
            <span class="latency-label accent">AFTER</span>
            <span class="latency-track"><span class="latency-fill"></span></span>
            <span class="latency-value">66.0ms</span>
          </div>
        {/if}
      </div>
    </div>

    <div class="terminal-footer">
      <span>pulse/engine v2.4.0</span>
      <span class="terminal-footer-meta">postgres 16.4 · ci mode</span>
    </div>
  </div>
</div>

<style>
  .terminal-frame {
    position: relative;
  }

  .terminal-frame::before {
    position: absolute;
    inset: 8% 8% -4%;
    z-index: -1;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(0, 255, 102, 0.11), transparent 68%);
    content: "";
    filter: blur(40px);
  }

  .terminal {
    overflow: hidden;
    border: 1px solid rgba(250, 250, 250, 0.13);
    border-radius: var(--radius-md);
    background:
      linear-gradient(150deg, rgba(250, 250, 250, 0.045), transparent 26%),
      rgba(11, 13, 12, 0.94);
    box-shadow:
      0 40px 100px -40px rgba(0, 0, 0, 1),
      0 0 0 1px rgba(0, 0, 0, 0.5),
      inset 0 1px 0 rgba(250, 250, 250, 0.05);
    backdrop-filter: blur(20px);
  }

  .terminal-titlebar {
    display: grid;
    height: 44px;
    padding-inline: 14px;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    border-bottom: 1px solid var(--line);
    background: rgba(250, 250, 250, 0.018);
  }

  .window-controls {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .window-controls span {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: rgba(250, 250, 250, 0.16);
  }

  .window-controls span:nth-child(2) {
    background: rgba(250, 250, 250, 0.1);
  }

  .window-controls span:nth-child(3) {
    background: rgba(250, 250, 250, 0.06);
  }

  .terminal-path {
    color: var(--text-dim);
    font-family: var(--font-mono);
    font-size: 10px;
    letter-spacing: 0.01em;
  }

  .path-home {
    color: #939b93;
  }

  .path-leaf {
    color: var(--text);
  }

  .terminal-connection {
    display: flex;
    justify-self: end;
    align-items: center;
    gap: 7px;
    color: var(--accent);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.13em;
  }

  .terminal-tabs-row {
    display: flex;
    min-height: 43px;
    padding-inline: 14px;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    border-bottom: 1px solid var(--line);
    background: rgba(8, 9, 8, 0.48);
  }

  .terminal-tabs {
    display: flex;
    align-self: stretch;
    gap: 22px;
  }

  .terminal-tabs button {
    position: relative;
    display: inline-flex;
    padding: 0;
    align-items: center;
    gap: 7px;
    border: 0;
    background: transparent;
    color: var(--text-dim);
    font-family: var(--font-mono);
    font-size: 9px;
    letter-spacing: 0.09em;
    cursor: pointer;
    transition: color 160ms var(--ease-out);
  }

  .terminal-tabs button:hover {
    color: var(--text-muted);
  }

  .terminal-tabs button.active {
    color: var(--text);
  }

  .terminal-tabs button.active::after {
    position: absolute;
    right: 0;
    bottom: -1px;
    left: 0;
    height: 1px;
    background: var(--accent);
    box-shadow: 0 0 12px rgba(0, 255, 102, 0.6);
    content: "";
  }

  .tab-marker {
    width: 4px;
    height: 4px;
    border: 1px solid currentColor;
    border-radius: 50%;
  }

  .terminal-tabs button.active .tab-marker {
    border-color: var(--accent);
    background: var(--accent);
    box-shadow: 0 0 8px rgba(0, 255, 102, 0.5);
  }

  .tab-meta {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .terminal-panel {
    outline-offset: -2px;
  }

  .code-toolbar {
    display: flex;
    height: 36px;
    padding-inline: 16px 10px;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid rgba(250, 250, 250, 0.055);
  }

  .code-file {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    color: var(--text-dim);
    font-family: var(--font-mono);
    font-size: 9px;
    letter-spacing: 0.02em;
  }

  .code-file .status-dot {
    width: 4px;
    height: 4px;
    box-shadow: none;
  }

  .code-file .status-dot::after {
    display: none;
  }

  .code-scroll {
    min-height: 304px;
    padding: 17px 0 18px;
    overflow-x: auto;
    background:
      radial-gradient(circle at 100% 0%, rgba(0, 255, 102, 0.035), transparent 38%),
      rgba(6, 8, 7, 0.44);
  }

  .code-block {
    margin: 0;
    color: #d6dad6;
    font-family: var(--font-mono);
    font-size: 11.5px;
    font-variant-ligatures: none;
    line-height: 1.62;
    tab-size: 2;
  }

  .code-line {
    display: flex;
    min-width: max-content;
    padding-inline: 16px 22px;
  }

  .code-line.accent-line {
    background: linear-gradient(90deg, rgba(0, 255, 102, 0.075), rgba(0, 255, 102, 0.012));
    box-shadow: inset 2px 0 0 var(--accent);
  }

  .line-number {
    width: 2.4em;
    flex: 0 0 auto;
    padding-right: 1.15em;
    color: var(--text-faint);
    font-size: 9.5px;
    text-align: right;
    user-select: none;
  }

  .accent-line .line-number {
    color: var(--accent);
    opacity: 0.7;
  }

  .line-content {
    white-space: pre;
  }

  .readout {
    padding: 14px 16px 15px;
    border-top: 1px solid var(--line);
    background: rgba(250, 250, 250, 0.016);
  }

  .readout-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 12px;
  }

  .readout-status {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    color: var(--text-muted);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.12em;
  }

  .readout-status .status-dot {
    width: 4px;
    height: 4px;
    box-shadow: none;
  }

  .readout-status .status-dot::after {
    display: none;
  }

  .readout-status--accent {
    color: var(--accent);
  }

  .readout-checksum {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.04em;
  }

  .readout-metrics {
    display: grid;
    margin: 0;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
  }

  .readout-metrics div {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .readout-metrics dt {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 7.5px;
    letter-spacing: 0.1em;
  }

  .readout-metrics dd {
    margin: 0;
    color: var(--text);
    font-family: var(--font-mono);
    font-size: 15px;
    font-weight: 500;
    letter-spacing: -0.04em;
    line-height: 1.1;
  }

  .readout-metrics dd span {
    margin-left: 1px;
    color: var(--text-dim);
    font-size: 9px;
    letter-spacing: 0;
  }

  .readout-metrics .readout-text {
    padding-top: 3px;
    color: var(--text-muted);
    font-size: 11px;
    letter-spacing: 0;
  }

  .readout-action {
    display: flex;
    width: 100%;
    padding: 10px 0 0;
    margin-top: 11px;
    align-items: center;
    justify-content: space-between;
    border: 0;
    border-top: 1px solid var(--line);
    background: transparent;
    color: var(--accent);
    font-family: var(--font-mono);
    font-size: 9px;
    letter-spacing: 0.04em;
    cursor: pointer;
  }

  .readout-action:hover {
    color: #6bffa7;
  }

  .latency-compare {
    display: grid;
    margin-top: 12px;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 7px 8px;
  }

  .latency-label {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 7.5px;
    letter-spacing: 0.08em;
  }

  .latency-track {
    display: block;
    height: 3px;
    border-radius: 999px;
    background: rgba(250, 250, 250, 0.05);
    overflow: hidden;
  }

  .latency-fill {
    display: block;
    width: 16%;
    height: 100%;
    border-radius: inherit;
    background: var(--accent);
    box-shadow: 0 0 10px rgba(0, 255, 102, 0.35);
  }

  .latency-fill--before {
    width: 100%;
    background: #4a514a;
    box-shadow: none;
  }

  .latency-value {
    color: var(--text-muted);
    font-family: var(--font-mono);
    font-size: 8px;
  }

  .terminal-footer {
    display: flex;
    min-height: 32px;
    padding-inline: 16px;
    align-items: center;
    justify-content: space-between;
    border-top: 1px solid var(--line);
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.03em;
  }

  .terminal-footer-meta {
    color: var(--text-faint);
  }

  @media (max-width: 760px) {
    .code-block {
      font-size: 10.5px;
    }

    .code-scroll {
      min-height: 286px;
    }

    .terminal-path,
    .tab-meta {
      display: none;
    }

    .terminal-titlebar {
      grid-template-columns: 1fr auto;
    }

    .readout-metrics dd {
      font-size: 13px;
    }
  }

  @media (max-width: 420px) {
    .terminal-tabs {
      gap: 15px;
    }

    .terminal-tabs button {
      font-size: 8px;
    }

    .code-toolbar {
      padding-left: 12px;
    }

    .readout {
      padding-inline: 13px;
    }

    .readout-metrics {
      gap: 8px;
    }
  }
</style>
