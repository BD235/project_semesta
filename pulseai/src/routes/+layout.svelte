<script lang="ts">
  import "../app.css";
  import Navbar from "#lib/components/Navbar.svelte";
  import SiteFooter from "#lib/components/SiteFooter.svelte";
  import type { LayoutProps } from "./$types";

  let { children }: LayoutProps = $props();
</script>

<svelte:head>
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  <link rel="manifest" href="/site.webmanifest" />
</svelte:head>

<a class="skip-link" href="#main-content">Skip to content</a>
<Navbar />
<main id="main-content">
  {@render children()}
</main>
<SiteFooter />
