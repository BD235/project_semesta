<script lang="ts">
  import { NAV_LINKS } from "#lib/site.ts";
  import Icon from "./Icon.svelte";
  import Logo from "./Logo.svelte";

  let mobileOpen = $state(false);
  let activeSection = $state<string | null>(null);

  $effect(() => {
    if (!("IntersectionObserver" in window)) return;

    const sections = NAV_LINKS.map((link) =>
      document.getElementById(link.sectionId),
    ).filter((section): section is HTMLElement => section !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (left, right) =>
              left.boundingClientRect.top - right.boundingClientRect.top,
          );
        const leader = visible[0];
        if (leader) activeSection = leader.target.id;
      },
      { rootMargin: "-18% 0px -64% 0px", threshold: 0 },
    );

    for (const section of sections) observer.observe(section);

    const desktop = window.matchMedia("(min-width: 961px)");
    const handleDesktop = (event: MediaQueryListEvent): void => {
      if (event.matches) mobileOpen = false;
    };
    desktop.addEventListener("change", handleDesktop);

    return () => {
      observer.disconnect();
      desktop.removeEventListener("change", handleDesktop);
    };
  });

  function handleKeydown(event: KeyboardEvent): void {
    if (event.key === "Escape") mobileOpen = false;
  }

  function closeMenu(): void {
    mobileOpen = false;
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<header class="site-header">
  <div class="nav-shell">
    <Logo />

    <nav class="desktop-nav" aria-label="Primary">
      <ul>
        {#each NAV_LINKS as link (link.href)}
          <li>
            <a
              class="nav-link"
              class:active={activeSection === link.sectionId}
              href={link.href}
              aria-current={activeSection === link.sectionId ? "location" : undefined}
            >
              {link.label}
            </a>
          </li>
        {/each}
      </ul>
    </nav>

    <div class="nav-actions">
      <a class="cli-cta" href="#quickstart">
        <span class="cli-prompt" aria-hidden="true">&gt;_</span>
        <span>CLI Quickstart</span>
      </a>
      <button
        type="button"
        class="menu-button"
        aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
        aria-expanded={mobileOpen}
        aria-controls="mobile-nav"
        onclick={() => (mobileOpen = !mobileOpen)}
      >
        <Icon name={mobileOpen ? "close" : "menu"} size={18} />
      </button>
    </div>
  </div>

  <div class="scroll-meter" aria-hidden="true"></div>

  {#if mobileOpen}
    <nav id="mobile-nav" class="mobile-nav" aria-label="Mobile primary">
      <ul>
        {#each NAV_LINKS as link (link.href)}
          <li>
            <a
              href={link.href}
              onclick={closeMenu}
              aria-current={activeSection === link.sectionId ? "location" : undefined}
            >
              <span>{link.label}</span>
              <span class="mobile-index">0{NAV_LINKS.indexOf(link) + 1}</span>
            </a>
          </li>
        {/each}
      </ul>
      <a class="mobile-cta" href="#quickstart" onclick={closeMenu}>
        <span class="cli-prompt" aria-hidden="true">&gt;_</span>
        <span>Run the CLI quickstart</span>
        <Icon name="arrow-right" size={15} />
      </a>
    </nav>
  {/if}
</header>

<style>
  .site-header {
    position: sticky;
    top: 0;
    z-index: 80;
    border-bottom: 1px solid rgba(250, 250, 250, 0.1);
    background: rgba(10, 10, 10, 0.8);
    backdrop-filter: blur(16px) saturate(120%);
    -webkit-backdrop-filter: blur(16px) saturate(120%);
  }

  .nav-shell {
    display: flex;
    width: min(calc(100% - 48px), var(--container));
    height: var(--nav-height);
    margin-inline: auto;
    align-items: center;
    justify-content: space-between;
    gap: 28px;
  }

  .desktop-nav {
    margin-left: auto;
  }

  .desktop-nav ul {
    display: flex;
    align-items: center;
    gap: 30px;
  }

  .nav-link {
    position: relative;
    display: inline-flex;
    padding-block: 8px;
    color: #929992;
    font-family: var(--font-mono);
    font-size: 11px;
    letter-spacing: 0.02em;
    transition: color 160ms var(--ease-out);
  }

  .nav-link::after {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    height: 1px;
    background: var(--accent);
    content: "";
    transform: scaleX(0);
    transform-origin: left;
    transition: transform 220ms var(--ease-out);
  }

  .nav-link:hover,
  .nav-link.active {
    color: var(--text);
  }

  .nav-link.active::after {
    transform: scaleX(1);
  }

  .nav-actions {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .cli-cta {
    display: inline-flex;
    min-height: 36px;
    padding: 0 12px;
    align-items: center;
    gap: 8px;
    border: 1px solid var(--accent-line);
    border-radius: var(--radius-sm);
    color: var(--accent);
    font-family: var(--font-mono);
    font-size: 10px;
    font-weight: 520;
    letter-spacing: 0.015em;
    line-height: 1;
    transition:
      color 180ms var(--ease-out),
      background-color 180ms var(--ease-out),
      border-color 180ms var(--ease-out),
      box-shadow 180ms var(--ease-out);
  }

  .cli-cta:hover {
    border-color: var(--accent);
    background: var(--accent);
    color: var(--accent-ink);
    box-shadow: 0 0 28px rgba(0, 255, 102, 0.16);
  }

  .cli-prompt {
    font-size: 9px;
    letter-spacing: -0.06em;
  }

  .menu-button {
    display: none;
    width: 38px;
    height: 38px;
    padding: 0;
    place-items: center;
    border: 1px solid var(--line);
    border-radius: var(--radius-sm);
    background: transparent;
    cursor: pointer;
  }

  .menu-button:hover {
    border-color: var(--line-strong);
    background: rgba(250, 250, 250, 0.04);
  }

  .scroll-meter {
    position: absolute;
    right: 0;
    bottom: -1px;
    left: 0;
    height: 1px;
    background: var(--accent);
    opacity: 0;
    transform: scaleX(0);
    transform-origin: 0 50%;
  }

  @supports (animation-timeline: scroll()) {
    .scroll-meter {
      opacity: 1;
      animation: nav-progress linear both;
      animation-timeline: scroll(root);
    }
  }

  .mobile-nav {
    display: none;
    padding: 10px 24px 22px;
    border-bottom: 1px solid var(--line);
    background: rgba(10, 10, 10, 0.96);
  }

  .mobile-nav ul {
    margin-bottom: 14px;
  }

  .mobile-nav a {
    display: flex;
    min-height: 52px;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid var(--line);
    color: var(--text-muted);
    font-family: var(--font-mono);
    font-size: 12px;
  }

  .mobile-nav a[aria-current="location"] {
    color: var(--accent);
  }

  .mobile-index {
    color: var(--text-dim);
    font-size: 9px;
    letter-spacing: 0.1em;
  }

  .mobile-nav .mobile-cta {
    min-height: 44px;
    margin-top: 16px;
    padding-inline: 14px;
    border: 1px solid var(--accent-line);
    border-radius: var(--radius-sm);
    color: var(--accent);
  }

  @keyframes nav-progress {
    from {
      transform: scaleX(0);
    }
    to {
      transform: scaleX(1);
    }
  }

  @media (max-width: 960px) {
    .desktop-nav {
      display: none;
    }

    .menu-button {
      display: grid;
    }

    .mobile-nav {
      display: block;
      animation: menu-in 180ms var(--ease-out);
    }
  }

  @media (max-width: 560px) {
    .nav-shell {
      width: min(calc(100% - 32px), var(--container));
    }

    .cli-cta {
      display: none;
    }

    .mobile-nav {
      padding-inline: 16px;
    }
  }

  @keyframes menu-in {
    from {
      opacity: 0;
      transform: translateY(-6px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
</style>
