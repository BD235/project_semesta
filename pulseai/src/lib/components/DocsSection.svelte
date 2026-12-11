<script lang="ts">
  import Icon from "./Icon.svelte";

  const SPEC_ROWS = [
    {
      id: "DOC-01",
      title: "Wire-level observation",
      body: "PostgreSQL protocol v3 is sampled from a read-only lane. Query rewriting never enters the hot path, and the engine can be detached without a deploy.",
      tag: "READ-ONLY",
    },
    {
      id: "DOC-02",
      title: "Fingerprint before storage",
      body: "Literal values are normalized into stable query fingerprints at the edge. Raw SQL never leaves the sidecar process boundary.",
      tag: "NO EGRESS",
    },
    {
      id: "DOC-03",
      title: "Reversible migrations",
      body: "Every index build is emitted with CONCURRENTLY, IF NOT EXISTS, and a rollback predicate. Drizzle schema diffs stay typed end to end.",
      tag: "REVERSIBLE",
    },
    {
      id: "DOC-04",
      title: "Fail-closed CI gate",
      body: "A proposal ships only when p99 and lock-wait deltas fit the configured budget. Regressions exit non-zero before merge.",
      tag: "FAIL-CLOSED",
    },
    {
      id: "DOC-05",
      title: "Open core",
      body: "The optimization engine and benchmark harness are Apache 2.0. Every decision log is exportable as JSON for post-incident review.",
      tag: "APACHE 2.0",
    },
  ] as const;
</script>

<section class="section section--hairline docs" id="docs" aria-labelledby="docs-title">
  <div class="container">
    <div class="docs-grid">
      <div class="docs-intro">
        <span class="eyebrow">Docs / architecture spec</span>
        <h2 class="display-2" id="docs-title">A black box that shows its work.</h2>
        <p class="lede">
          Every recommendation carries its query fingerprint, candidate index,
          buffer deltas, and rollback condition. If the engine cannot explain a
          change, it does not ship it.
        </p>

        <blockquote>
          “The engine is allowed to be wrong. It is not allowed to be opaque.”
        </blockquote>

        <div class="docs-actions">
          <a class="btn btn--accent" href="/pulse-architecture.md" download>
            Download spec.md
            <Icon name="arrow-right" size={14} />
          </a>
          <span class="docs-rev">SPEC_REV 2.4</span>
        </div>
      </div>

      <ol class="spec-list">
        {#each SPEC_ROWS as row (row.id)}
          <li>
            <span class="spec-id">{row.id}</span>
            <div class="spec-copy">
              <h3>{row.title}</h3>
              <p>{row.body}</p>
            </div>
            <span class="spec-tag">{row.tag}</span>
          </li>
        {/each}
      </ol>
    </div>

    <div class="docs-foot">
      <span><i aria-hidden="true"></i>Decision log: append-only</span>
      <span><i aria-hidden="true"></i>Audit trail: exportable</span>
      <span class="docs-date">LAST AUDIT 2026-10-18</span>
    </div>
  </div>
</section>

<style>
  .docs {
    background:
      radial-gradient(ellipse 42% 55% at 10% 44%, rgba(0, 255, 102, 0.03), transparent 70%),
      var(--bg);
  }

  .docs-grid {
    display: grid;
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
    gap: 76px;
    align-items: start;
  }

  .docs-intro {
    position: sticky;
    top: calc(var(--nav-height) + 36px);
  }

  .docs-intro .display-2 {
    max-width: 13ch;
  }

  .docs-intro .lede {
    margin-top: 22px;
  }

  blockquote {
    max-width: 35ch;
    padding: 2px 0 2px 16px;
    margin: 30px 0 0;
    border-left: 1px solid var(--accent);
    color: #b0b6b0;
    font-family: var(--font-mono);
    font-size: 0.76rem;
    line-height: 1.65;
  }

  .docs-actions {
    display: flex;
    margin-top: 30px;
    align-items: center;
    flex-wrap: wrap;
    gap: 14px;
  }

  .docs-rev {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.07em;
  }

  .spec-list {
    border-top: 1px solid var(--line);
  }

  .spec-list li {
    display: grid;
    padding: 21px 0 23px;
    grid-template-columns: 68px minmax(0, 1fr) auto;
    gap: 18px;
    border-bottom: 1px solid var(--line);
    align-items: start;
    transition:
      background-color 180ms var(--ease-out),
      padding 180ms var(--ease-out);
  }

  .spec-list li:hover {
    padding-inline: 12px;
    background: rgba(250, 250, 250, 0.018);
  }

  .spec-id {
    padding-top: 3px;
    color: var(--accent);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.04em;
  }

  .spec-copy h3 {
    color: var(--text);
    font-size: 1rem;
    font-weight: 510;
    letter-spacing: -0.018em;
    line-height: 1.35;
  }

  .spec-copy p {
    max-width: 54ch;
    margin-top: 7px;
    color: var(--text-muted);
    font-size: 0.82rem;
    line-height: 1.58;
  }

  .spec-tag {
    padding: 4px 6px;
    margin-top: 1px;
    border: 1px solid var(--line);
    border-radius: 3px;
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 6.5px;
    letter-spacing: 0.07em;
    line-height: 1;
    white-space: nowrap;
  }

  .docs-foot {
    display: flex;
    padding-top: 18px;
    margin-top: 52px;
    flex-wrap: wrap;
    align-items: center;
    gap: 9px 24px;
    border-top: 1px solid var(--line);
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 8px;
  }

  .docs-foot span {
    display: inline-flex;
    align-items: center;
    gap: 7px;
  }

  .docs-foot i {
    display: inline-block;
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: var(--accent);
    opacity: 0.75;
  }

  .docs-date {
    margin-left: auto;
    color: var(--text-faint);
    letter-spacing: 0.06em;
  }

  @media (max-width: 1000px) {
    .docs-grid {
      grid-template-columns: minmax(0, 1fr);
      gap: 46px;
    }

    .docs-intro {
      position: relative;
      top: auto;
    }

    .docs-intro .display-2 {
      max-width: 15ch;
    }

    .docs-date {
      display: none;
    }
  }

  @media (max-width: 640px) {
    .spec-list li {
      grid-template-columns: 52px minmax(0, 1fr);
      gap: 12px;
    }

    .spec-tag {
      display: none;
    }

    .spec-copy p {
      font-size: 0.8rem;
    }
  }
</style>
