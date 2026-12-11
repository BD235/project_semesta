<script lang="ts">
  import Icon from "./Icon.svelte";
  import { copyText, cx } from "#lib/selvia.ts";

  interface Props {
    text: string;
    variant?: "command" | "icon";
    label?: string;
    class?: string;
  }

  let {
    text,
    variant = "icon",
    label = "Copy command",
    class: className = "",
  }: Props = $props();

  type CopyState = "idle" | "copied" | "failed";
  let state = $state<CopyState>("idle");

  const stateLabel = $derived(
    state === "copied" ? "COPIED" : state === "failed" ? "FAILED" : "COPY",
  );

  $effect(() => {
    if (state === "idle") return;
    const timeout = window.setTimeout(() => {
      state = "idle";
    }, 1900);
    return () => window.clearTimeout(timeout);
  });

  async function handleCopy(): Promise<void> {
    const copied = await copyText(text);
    state = copied ? "copied" : "failed";
  }
</script>

{#if variant === "command"}
  <button
    type="button"
    class={cx("command-copy", className)}
    onclick={handleCopy}
    aria-label="{label}: {text}"
  >
    <span class="command-prompt" aria-hidden="true">$</span>
    <span class="command-text">{text}</span>
    <span class="command-state" data-state={state}>
      <span class="command-state-label">{stateLabel}</span>
      {#if state === "copied"}
        <Icon name="check" size={14} />
      {:else}
        <Icon name="copy" size={14} />
      {/if}
    </span>
  </button>
{:else}
  <button
    type="button"
    class={cx("icon-copy", className)}
    onclick={handleCopy}
    aria-label={state === "copied" ? "Copied to clipboard" : label}
    title={label}
  >
    {#if state === "copied"}
      <Icon name="check" size={14} />
    {:else}
      <Icon name="copy" size={14} />
    {/if}
  </button>
{/if}

<span class="sr-only" aria-live="polite">
  {state === "copied" ? "Copied to clipboard." : state === "failed" ? "Copy failed." : ""}
</span>

<style>
  .command-copy {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    min-height: 48px;
    padding: 0 14px 0 16px;
    border: 1px solid var(--accent-line);
    border-radius: var(--radius-sm);
    background:
      linear-gradient(180deg, rgba(0, 255, 102, 0.07), rgba(0, 255, 102, 0.015)),
      rgba(10, 10, 10, 0.8);
    color: var(--text);
    font-family: var(--font-mono);
    font-size: 12px;
    letter-spacing: -0.01em;
    cursor: pointer;
    transition:
      border-color 180ms var(--ease-out),
      background-color 180ms var(--ease-out),
      box-shadow 180ms var(--ease-out);
  }

  .command-copy:hover {
    border-color: var(--accent);
    background-color: rgba(0, 255, 102, 0.08);
    box-shadow: 0 0 30px rgba(0, 255, 102, 0.12);
  }

  .command-prompt {
    color: var(--accent);
    font-size: 13px;
  }

  .command-text {
    white-space: nowrap;
  }

  .command-state {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-width: 60px;
    margin-left: 8px;
    padding-left: 12px;
    border-left: 1px solid var(--line);
    color: var(--accent);
    font-size: 9px;
    letter-spacing: 0.11em;
  }

  .command-state[data-state="failed"] {
    color: #ffb2a8;
  }

  .command-state-label {
    line-height: 1;
  }

  .icon-copy {
    display: inline-grid;
    width: 28px;
    height: 28px;
    padding: 0;
    place-items: center;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--text-dim);
    cursor: pointer;
    transition:
      color 160ms var(--ease-out),
      border-color 160ms var(--ease-out),
      background-color 160ms var(--ease-out);
  }

  .icon-copy:hover {
    border-color: var(--line);
    background: rgba(250, 250, 250, 0.04);
    color: var(--text);
  }

  @media (max-width: 540px) {
    .command-copy {
      width: 100%;
      justify-content: space-between;
      font-size: 11px;
      padding-inline: 13px;
    }

    .command-state {
      min-width: auto;
      margin-left: auto;
    }

    .command-state-label {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
    }
  }
</style>
