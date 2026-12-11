import { prefersReducedMotion } from '../lib/motion';

const REVEAL_SELECTOR = '[data-reveal]';

async function setupMotion(): Promise<void> {
  if (prefersReducedMotion()) {
    return;
  }

  const [{ gsap }, { ScrollTrigger }] = await Promise.all([
    import('gsap'),
    import('gsap/ScrollTrigger'),
  ]);

  gsap.registerPlugin(ScrollTrigger);

  const heroImage = document.querySelector<HTMLElement>('[data-hero-visual] img');

  if (heroImage) {
    gsap.fromTo(
      heroImage,
      { scale: 1.06 },
      { scale: 1, duration: 1.4, ease: 'power2.out', clearProps: 'transform' },
    );
  }

  const heroCard = document.querySelector<HTMLElement>('[data-hero-card]');

  if (heroCard) {
    gsap.from(heroCard, {
      y: 18,
      opacity: 0,
      duration: 0.8,
      delay: 0.35,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
    });
  }

  const reveals = gsap.utils.toArray<HTMLElement>(REVEAL_SELECTOR);

  for (const element of reveals) {
    gsap.from(element, {
      y: 28,
      opacity: 0,
      duration: 0.7,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: {
        trigger: element,
        start: 'top 88%',
        once: true,
      },
    });
  }

  if (document.fonts) {
    await document.fonts.ready;
    ScrollTrigger.refresh();
  }
}

void setupMotion().catch(() => undefined);
