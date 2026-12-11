const header = document.querySelector<HTMLElement>('[data-site-header]');
const mobileNav = document.querySelector<HTMLDetailsElement>('[data-mobile-nav]');
const navLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-nav-link]'));

let frameRequested = false;

function updateHeader(): void {
  header?.setAttribute('data-scrolled', String(window.scrollY > 8));
  frameRequested = false;
}

function onScroll(): void {
  if (frameRequested) {
    return;
  }

  frameRequested = true;
  requestAnimationFrame(updateHeader);
}

updateHeader();
window.addEventListener('scroll', onScroll, { passive: true });

if (mobileNav) {
  mobileNav.addEventListener('click', (event) => {
    const target = event.target;

    if (target instanceof Element && target.closest('a')) {
      mobileNav.open = false;
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mobileNav.open) {
      mobileNav.open = false;
      mobileNav.querySelector('summary')?.focus();
    }
  });
}

const sectionLinks = navLinks.flatMap((link) => {
  const href = link.getAttribute('href');

  if (!href?.startsWith('#')) {
    return [];
  }

  const section = document.querySelector<HTMLElement>(href);
  return section ? [{ link, section }] : [];
});

if (sectionLinks.length > 0) {
  let activeId = '';

  const setActiveSection = (id: string): void => {
    if (activeId === id) {
      return;
    }

    activeId = id;

    for (const { link, section } of sectionLinks) {
      if (section.id === id) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    }
  };

  const observer = new IntersectionObserver(
    (entries) => {
      const visibleEntries = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

      const activeEntry = visibleEntries[0];

      if (activeEntry) {
        setActiveSection(activeEntry.target.id);
      }
    },
    {
      rootMargin: '-35% 0px -55% 0px',
      threshold: 0,
    },
  );

  for (const { section } of sectionLinks) {
    observer.observe(section);
  }
}
