<script lang="ts">
  export type IconName =
    | "arrow-right"
    | "arrow-up-right"
    | "check"
    | "close"
    | "copy"
    | "github"
    | "menu";

  interface Props {
    name: IconName;
    size?: number;
    strokeWidth?: number;
  }

  let { name, size = 16, strokeWidth = 1.6 }: Props = $props();
</script>

<svg
  class="icon"
  width={size}
  height={size}
  viewBox="0 0 16 16"
  fill="none"
  stroke="currentColor"
  stroke-width={strokeWidth}
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
  focusable="false"
>
  {#if name === "arrow-right"}
    <path d="M2.5 8h11M9 3.5 13.5 8 9 12.5" />
  {:else if name === "arrow-up-right"}
    <path d="M4 12 12 4M5.5 4H12v6.5" />
  {:else if name === "check"}
    <path d="m3 8.5 3.2 3.2L13 5" />
  {:else if name === "close"}
    <path d="m4 4 8 8M12 4l-8 8" />
  {:else if name === "copy"}
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.2" />
    <path d="M10.5 5.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2" />
  {:else if name === "github"}
    <path
      d="M8 1.6a6.4 6.4 0 0 0-2 12.5c.3.1.5-.1.5-.4v-1.3c-1.7.4-2.1-.8-2.1-.8-.3-.7-.7-.9-.7-.9-.6-.4 0-.4 0-.4.6 0 1 .6 1 .6.6 1 1.5.7 1.9.5 0-.4.2-.7.4-.9-1.4-.2-2.9-.7-2.9-3.1 0-.7.2-1.2.6-1.7-.1-.2-.3-.8.1-1.6 0 0 .5-.2 1.7.6a5.8 5.8 0 0 1 3.1 0c1.2-.8 1.7-.6 1.7-.6.4.8.1 1.4.1 1.6.4.5.6 1 .6 1.7 0 2.4-1.5 2.9-2.9 3.1.2.2.4.6.4 1.2v1.7c0 .3.2.5.5.4A6.4 6.4 0 0 0 8 1.6Z"
      fill="currentColor"
      stroke="none"
    />
  {:else if name === "menu"}
    <path d="M2 4.5h12M2 8h12M2 11.5h12" />
  {/if}
</svg>
