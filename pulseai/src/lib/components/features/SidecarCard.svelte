<script lang="ts">
  import FeatureCard from "./FeatureCard.svelte";
  import FeatureHeader from "./FeatureHeader.svelte";
</script>

<FeatureCard>
  <div class="sidecar-grid">
    <div class="sidecar-copy">
      <FeatureHeader
        index="03"
        kicker="Runtime isolation"
        title="Zero-overhead sidecar."
      >
        Read the PostgreSQL wire protocol from a read-only lane. No proxy hop,
        no eBPF probe, no packet capture. Query text stays inside the process
        boundary and is fingerprinted before storage.
      </FeatureHeader>

      <dl class="sidecar-facts">
        <div>
          <dt>Resident memory</dt>
          <dd>18.4<span>MB</span></dd>
        </div>
        <div>
          <dt>CPU envelope</dt>
          <dd>0.02<span>vCPU</span></dd>
        </div>
        <div>
          <dt>External egress</dt>
          <dd>0<span>bytes</span></dd>
        </div>
      </dl>

      <div class="memory-panel">
        <div class="memory-head">
          <span>Memory envelope</span>
          <span class="memory-value">18.4 / 128 MB</span>
        </div>
        <div class="memory-track" aria-hidden="true">
          <span></span>
        </div>
        <div class="memory-scale" aria-hidden="true">
          <span>0</span>
          <span>hard ceiling</span>
        </div>
      </div>
    </div>

    <div class="topology-panel">
      <div class="topology-head">
        <span class="topology-label">Isolation map</span>
        <span class="topology-mode">
          <span class="status-dot" aria-hidden="true"></span>
          read-only lane
        </span>
      </div>

      <div
        class="topology"
        role="img"
        aria-label="Application client connects through the PulseAI sidecar to PostgreSQL over a read-only wire-protocol lane"
      >
        <div class="node">
          <span class="node-kicker">APP</span>
          <span class="node-title">CLIENT</span>
          <span class="node-meta">pool · 5432</span>
        </div>
        <div class="wire" aria-hidden="true"><span class="packet"></span></div>
        <div class="node node--active">
          <span class="node-kicker accent">PULSE</span>
          <span class="node-title">SIDECAR</span>
          <span class="node-meta">18.4 MB · ro</span>
        </div>
        <div class="wire" aria-hidden="true"><span class="packet packet--delayed"></span></div>
        <div class="node">
          <span class="node-kicker">PRIMARY</span>
          <span class="node-title">POSTGRES</span>
          <span class="node-meta">v16.4</span>
        </div>
      </div>

      <ul class="isolation-chips" aria-label="Isolation properties">
        <li>READ-ONLY</li>
        <li>DISTROLESS</li>
        <li>NO EBPF</li>
        <li>NO EGRESS</li>
      </ul>

      <div class="topology-footer">
        <span class="footer-code">PID 1 · NON-ROOT</span>
        <span class="footer-code">0.7ms control path</span>
      </div>
    </div>
  </div>
</FeatureCard>

<style>
  .sidecar-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.02fr) minmax(0, 0.98fr);
    gap: 48px;
    align-items: stretch;
  }

  .sidecar-copy {
    display: flex;
    min-width: 0;
    flex-direction: column;
  }

  .sidecar-facts {
    display: grid;
    padding-top: 20px;
    margin: auto 0 0;
    border-top: 1px solid var(--line);
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
  }

  .sidecar-facts div {
    display: flex;
    flex-direction: column-reverse;
    gap: 5px;
  }

  .sidecar-facts dt {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 7px;
    letter-spacing: 0.09em;
    text-transform: uppercase;
  }

  .sidecar-facts dd {
    margin: 0;
    color: var(--text);
    font-family: var(--font-mono);
    font-size: 18px;
    font-weight: 500;
    letter-spacing: -0.045em;
    line-height: 1;
  }

  .sidecar-facts dd span {
    margin-left: 3px;
    color: var(--text-faint);
    font-size: 7.5px;
    letter-spacing: 0;
  }

  .memory-panel {
    margin-top: 22px;
    padding: 12px 13px 10px;
    border: 1px solid rgba(250, 250, 250, 0.065);
    border-radius: var(--radius-sm);
    background: rgba(6, 8, 7, 0.42);
  }

  .memory-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 7px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .memory-value {
    color: #858d85;
    letter-spacing: 0;
    text-transform: none;
  }

  .memory-track {
    height: 4px;
    margin-top: 10px;
    overflow: hidden;
    border-radius: 999px;
    background: rgba(250, 250, 250, 0.055);
  }

  .memory-track span {
    display: block;
    width: 14.4%;
    height: 100%;
    border-radius: inherit;
    background: var(--accent);
    box-shadow: 0 0 12px rgba(0, 255, 102, 0.38);
  }

  .memory-scale {
    display: flex;
    margin-top: 6px;
    justify-content: space-between;
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 6.5px;
  }

  .topology-panel {
    display: flex;
    min-width: 0;
    padding: 16px;
    flex-direction: column;
    border: 1px solid rgba(250, 250, 250, 0.075);
    border-radius: var(--radius-sm);
    background:
      radial-gradient(circle at 50% 40%, rgba(0, 255, 102, 0.05), transparent 52%),
      rgba(6, 8, 7, 0.48);
  }

  .topology-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .topology-label {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.11em;
    text-transform: uppercase;
  }

  .topology-mode {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 6.5px;
    letter-spacing: 0.03em;
  }

  .topology-mode .status-dot {
    width: 4px;
    height: 4px;
    box-shadow: none;
  }

  .topology-mode .status-dot::after {
    display: none;
  }

  .topology {
    display: grid;
    flex: 1;
    padding-block: 32px;
    grid-template-columns: minmax(0, 1fr) minmax(18px, 0.34fr) minmax(0, 1.18fr) minmax(18px, 0.34fr) minmax(0, 1fr);
    align-items: center;
    gap: 0;
  }

  .node {
    display: flex;
    min-width: 0;
    min-height: 82px;
    padding: 10px 9px;
    flex-direction: column;
    justify-content: center;
    border: 1px solid rgba(250, 250, 250, 0.09);
    border-radius: var(--radius-sm);
    background: rgba(250, 250, 250, 0.018);
  }

  .node--active {
    border-color: var(--accent-line);
    background:
      linear-gradient(180deg, rgba(0, 255, 102, 0.08), transparent),
      rgba(8, 12, 9, 0.9);
    box-shadow: 0 0 34px rgba(0, 255, 102, 0.07);
  }

  .node-kicker {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 6.5px;
    letter-spacing: 0.13em;
  }

  .node-title {
    margin-top: 4px;
    color: #cdd2cd;
    font-family: var(--font-mono);
    font-size: 9px;
    font-weight: 520;
    letter-spacing: 0.04em;
  }

  .node--active .node-title {
    color: var(--text);
  }

  .node-meta {
    margin-top: 5px;
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 6.5px;
    white-space: nowrap;
  }

  .wire {
    position: relative;
    height: 1px;
    background: repeating-linear-gradient(
      90deg,
      rgba(250, 250, 250, 0.13) 0 3px,
      transparent 3px 7px
    );
  }

  .packet {
    position: absolute;
    top: -1.5px;
    left: 0;
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: var(--accent);
    box-shadow: 0 0 7px rgba(0, 255, 102, 0.55);
    animation: packet-travel 2.9s linear infinite;
  }

  .packet--delayed {
    animation-delay: 1.45s;
  }

  .isolation-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    margin-top: 2px;
    padding-top: 14px;
    border-top: 1px solid rgba(250, 250, 250, 0.055);
  }

  .isolation-chips li {
    padding: 4px 6px;
    border: 1px solid rgba(250, 250, 250, 0.075);
    border-radius: 3px;
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 6.5px;
    letter-spacing: 0.07em;
    line-height: 1;
  }

  .topology-footer {
    display: flex;
    padding-top: 12px;
    margin-top: 12px;
    align-items: center;
    justify-content: space-between;
    border-top: 1px solid rgba(250, 250, 250, 0.055);
    gap: 12px;
  }

  .footer-code {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 6.5px;
    letter-spacing: 0.06em;
  }

  @keyframes packet-travel {
    0% {
      left: 0;
      opacity: 0;
    }
    12%,
    82% {
      opacity: 1;
    }
    100% {
      left: calc(100% - 4px);
      opacity: 0;
    }
  }

  @media (max-width: 1000px) {
    .sidecar-grid {
      grid-template-columns: minmax(0, 1fr);
      gap: 32px;
    }

    .sidecar-facts {
      margin-top: 28px;
    }

    .topology {
      padding-block: 30px;
    }
  }

  @media (max-width: 600px) {
    .sidecar-grid {
      gap: 28px;
    }

    .sidecar-facts dd {
      font-size: 16px;
    }

    .topology-panel {
      padding: 12px;
    }

    .topology {
      grid-template-columns: minmax(0, 1fr) 14px minmax(0, 1.2fr) 14px minmax(0, 1fr);
      padding-block: 24px;
    }

    .node {
      min-height: 74px;
      padding: 8px 6px;
    }

    .node-title {
      font-size: 8px;
    }

    .node-meta {
      font-size: 6px;
      white-space: normal;
    }
  }
</style>
