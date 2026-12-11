<script lang="ts">
  import { tokenize, type SyntaxToken } from "#lib/highlight.ts";
  import CopyButton from "../CopyButton.svelte";
  import FeatureCard from "./FeatureCard.svelte";
  import FeatureHeader from "./FeatureHeader.svelte";

  type DiffKind = "context" | "added" | "removed";

  interface DiffLine {
    readonly kind: DiffKind;
    readonly marker: string;
    readonly tokens: ReadonlyArray<SyntaxToken>;
  }

  interface DiffSourceLine {
    readonly kind: DiffKind;
    readonly text: string;
  }

  const SOURCE_LINES: ReadonlyArray<DiffSourceLine> = [
    {
      kind: "context",
      text: 'export const queryLogs = pgTable("query_logs", {',
    },
    {
      kind: "context",
      text: '  userId: uuid("user_id").notNull(),',
    },
    {
      kind: "context",
      text: '  occurredAt: timestamp("occurred_at").notNull(),',
    },
    {
      kind: "added",
      text: '  status: queryStatus("status").notNull(),',
    },
    { kind: "context", text: "}, (table) => [" },
    {
      kind: "removed",
      text: '  index("query_logs_user_idx").on(table.userId),',
    },
    {
      kind: "added",
      text: '  index("query_logs_user_occurred_idx")',
    },
    {
      kind: "added",
      text: "    .on(table.userId, table.occurredAt)",
    },
    {
      kind: "added",
      text: "    .concurrently(),",
    },
    { kind: "context", text: "]);" },
  ];

  const DIFF_LINES: ReadonlyArray<DiffLine> = SOURCE_LINES.map((line) => ({
    kind: line.kind,
    marker: line.kind === "added" ? "+" : line.kind === "removed" ? "−" : " ",
    tokens: tokenize(line.text, "ts"),
  }));

  const SCHEMA_SOURCE = SOURCE_LINES.filter((line) => line.kind !== "removed")
    .map((line) => line.text)
    .join("\n");
</script>

<FeatureCard>
  <FeatureHeader
    index="02"
    kicker="Migration engine"
    title="Automated index migration."
  >
    Every proposal lands as a typed Drizzle diff, a concurrent index build, and
    a rollback predicate. Review it like any other pull request.
  </FeatureHeader>

  <div class="diff-panel">
    <div class="diff-head">
      <span class="diff-file">
        <span class="diff-dot" aria-hidden="true"></span>
        db/schema.ts
      </span>
      <span class="diff-stats" aria-label="Four additions, one removal">
        <span class="added-stat">+4</span>
        <span class="removed-stat">−1</span>
        <CopyButton text={SCHEMA_SOURCE} label="Copy Drizzle schema diff" />
      </span>
    </div>

    <pre class="diff-code" aria-label="Drizzle schema diff adding a composite query log index"><code>{#each DIFF_LINES as line, index (index)}<span
          class="diff-line"
          data-kind={line.kind}
        ><span class="diff-marker" aria-hidden="true">{line.marker}</span><span class="diff-text">{#each line.tokens as token, tokenIndex (tokenIndex)}<span class={`code-token--${token.kind}`}>{token.text}</span>{/each}</span></span>{/each}</code></pre>

    <div class="diff-footer">
      <span class="gate">
        <span class="gate-light" aria-hidden="true"></span>
        CI gate passed
      </span>
      <span class="gate-meta">412ms apply · 0 writes blocked</span>
    </div>
  </div>

  <ul class="safety-chips" aria-label="Migration safeguards">
    <li>CONCURRENTLY</li>
    <li>IF NOT EXISTS</li>
    <li>ROLLBACK-SAFE</li>
  </ul>
</FeatureCard>

<style>
  .diff-panel {
    position: relative;
    z-index: 1;
    margin-top: 22px;
    overflow: hidden;
    border: 1px solid rgba(250, 250, 250, 0.08);
    border-radius: var(--radius-sm);
    background: rgba(6, 8, 7, 0.55);
  }

  .diff-head {
    display: flex;
    min-height: 34px;
    padding: 0 7px 0 12px;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    border-bottom: 1px solid rgba(250, 250, 250, 0.06);
  }

  .diff-file {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.02em;
  }

  .diff-dot {
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: var(--accent);
    box-shadow: 0 0 6px rgba(0, 255, 102, 0.45);
  }

  .diff-stats {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-family: var(--font-mono);
    font-size: 8px;
  }

  .added-stat {
    color: var(--accent);
  }

  .removed-stat {
    color: var(--text-faint);
  }

  .diff-code {
    padding: 12px 0;
    margin: 0;
    overflow-x: auto;
    color: #b7bdb7;
    font-family: var(--font-mono);
    font-size: 9.5px;
    font-variant-ligatures: none;
    line-height: 1.58;
  }

  .diff-line {
    display: flex;
    min-width: max-content;
    padding-right: 14px;
  }

  .diff-line[data-kind="added"] {
    background: rgba(0, 255, 102, 0.055);
    box-shadow: inset 2px 0 0 var(--accent);
  }

  .diff-line[data-kind="removed"] {
    opacity: 0.56;
  }

  .diff-marker {
    width: 2.4em;
    flex: 0 0 auto;
    color: var(--text-faint);
    text-align: center;
    user-select: none;
  }

  .diff-line[data-kind="added"] .diff-marker {
    color: var(--accent);
  }

  .diff-line[data-kind="removed"] .diff-marker {
    color: #8a928a;
  }

  .diff-text {
    white-space: pre;
  }

  .diff-footer {
    display: flex;
    min-height: 34px;
    padding-inline: 12px;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    border-top: 1px solid rgba(250, 250, 250, 0.06);
  }

  .gate {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--accent);
    font-family: var(--font-mono);
    font-size: 8px;
    letter-spacing: 0.04em;
  }

  .gate-light {
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: var(--accent);
    box-shadow: 0 0 7px rgba(0, 255, 102, 0.5);
  }

  .gate-meta {
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 7px;
    letter-spacing: 0.01em;
  }

  .safety-chips {
    position: relative;
    z-index: 1;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: auto;
    padding-top: 18px;
  }

  .safety-chips li {
    padding: 5px 7px;
    border: 1px solid var(--line);
    border-radius: 4px;
    color: var(--text-faint);
    font-family: var(--font-mono);
    font-size: 7px;
    letter-spacing: 0.08em;
    line-height: 1;
  }

  @media (max-width: 760px) {
    .diff-code {
      font-size: 9px;
    }

    .gate-meta {
      display: none;
    }
  }
</style>
