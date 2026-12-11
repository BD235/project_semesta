<script lang="ts">
  import { GITHUB_URL, LICENSE_URL } from "#lib/site.ts";
  import Icon from "./Icon.svelte";
  import Logo from "./Logo.svelte";
</script>

<footer class="site-footer">
  <div class="container">
    <div class="footer-top">
      <div class="footer-brand">
        <Logo />
        <p>Deterministic index migrations for high-scale PostgreSQL.</p>
      </div>
      <a class="back-to-top" href="#top">
        <span>Back to top</span>
        <span aria-hidden="true">↑</span>
      </a>
    </div>

    <div class="footer-grid">
      <div class="footer-col">
        <span class="footer-label">System status</span>
        <span class="status-badge">
          <span class="status-dot" aria-hidden="true"></span>
          <span>Operational</span>
        </span>
        <span class="footer-meta">99.997% uptime / 90d</span>
      </div>

      <div class="footer-col">
        <span class="footer-label">Source</span>
        <a class="footer-link" href={GITHUB_URL} target="_blank" rel="noreferrer noopener">
          <Icon name="github" size={14} />
          <span>pulseai/pulseai</span>
        </a>
        <span class="footer-meta">Engine + benchmark harness</span>
      </div>

      <div class="footer-col">
        <span class="footer-label">License</span>
        <a class="footer-link" href={LICENSE_URL} target="_blank" rel="noreferrer noopener">
          <span>Apache 2.0</span>
          <Icon name="arrow-up-right" size={12} />
        </a>
        <span class="footer-meta">Optimization core is open source</span>
      </div>

      <div class="footer-col">
        <span class="footer-label">Copyright</span>
        <span class="footer-copy">© 2026 PulseAI</span>
        <span class="footer-meta">Apache 2.0 code · Geist under OFL</span>
      </div>
    </div>
  </div>
</footer>

<style>
  .site-footer {
    padding-block: 46px 54px;
    border-top: 1px solid var(--line);
    background:
      linear-gradient(180deg, #090a09, #070807),
      var(--bg-deep);
  }

  .footer-top {
    display: flex;
    padding-bottom: 32px;
    align-items: flex-start;
    justify-content: space-between;
    gap: 28px;
    border-bottom: 1px solid var(--line);
  }

  .footer-brand {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px 24px;
  }

  .footer-brand p {
    color: var(--text-faint);
    font-size: 0.76rem;
    letter-spacing: -0.005em;
  }

  .back-to-top {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.04em;
    transition: color 160ms var(--ease-out);
  }

  .back-to-top:hover {
    color: var(--accent);
  }

  .footer-grid {
    display: grid;
    padding-top: 30px;
    grid-template-columns: 1.15fr 1fr 0.9fr 1.2fr;
    gap: 28px;
  }

  .footer-col {
    display: flex;
    min-width: 0;
    align-items: flex-start;
    flex-direction: column;
    gap: 9px;
  }

  .footer-label {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 7px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .status-badge {
    display: inline-flex;
    min-height: 24px;
    padding: 0 8px;
    align-items: center;
    gap: 7px;
    border: 1px solid var(--accent-line);
    border-radius: 4px;
    color: var(--accent);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.01em;
  }

  .status-badge .status-dot {
    width: 4px;
    height: 4px;
  }

  .footer-link {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    color: #abb2ab;
    font-family: var(--font-mono);
    font-size: 9px;
    transition: color 160ms var(--ease-out);
  }

  .footer-link:hover {
    color: var(--accent);
  }

  .footer-copy {
    color: #abb2ab;
    font-family: var(--font-mono);
    font-size: 9px;
  }

  .footer-meta {
    color: var(--text-faint);
    font-size: 0.69rem;
    line-height: 1.45;
  }

  @media (max-width: 840px) {
    .footer-top {
      flex-direction: column;
    }

    .footer-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 30px;
    }
  }

  @media (max-width: 520px) {
    .site-footer {
      padding-block: 36px 42px;
    }

    .footer-brand {
      align-items: flex-start;
      flex-direction: column;
      gap: 10px;
    }

    .footer-grid {
      grid-template-columns: minmax(0, 1fr);
      gap: 24px;
    }
  }
</style>
