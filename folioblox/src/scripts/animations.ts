import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

interface EmberSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
  hue: number;
}

function initEmberParticles(heroSection: HTMLElement) {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-hero-embers]');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let dpr = 1;
  const sparks: EmberSpark[] = [];
  const SPARK_COUNT = 30;
  let pointerX = -9999;
  let pointerY = -9999;

  function spawnSpark(randomY = false): EmberSpark {
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : height + Math.random() * 40,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -(0.32 + Math.random() * 0.65),
      radius: 1.4 + Math.random() * 2.8,
      alpha: 0.28 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      hue: 16 + Math.random() * 22,
    };
  }

  function resize() {
    if (!canvas) return;
    const rect = heroSection.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    if (sparks.length === 0 && width > 0 && height > 0) {
      for (let i = 0; i < SPARK_COUNT; i++) {
        sparks.push(spawnSpark(true));
      }
    }
  }

  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(heroSection);

  heroSection.addEventListener('mousemove', (e: MouseEvent) => {
    const rect = heroSection.getBoundingClientRect();
    pointerX = e.clientX - rect.left;
    pointerY = e.clientY - rect.top;
  });

  heroSection.addEventListener('mouseleave', () => {
    pointerX = -9999;
    pointerY = -9999;
  });

  let tick = 0;
  function frame() {
    if (!ctx) return;
    tick += 0.018;
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < sparks.length; i++) {
      const s = sparks[i];
      s.x += s.vx + Math.sin(tick + s.phase) * 0.28;
      s.y += s.vy;

      // Subtle pointer repulsion
      const dx = s.x - pointerX;
      const dy = s.y - pointerY;
      const distSq = dx * dx + dy * dy;
      if (distSq < 11000 && distSq > 1) {
        const dist = Math.sqrt(distSq);
        const push = (1 - dist / 105) * 1.4;
        s.x += (dx / dist) * push;
        s.y += (dy / dist) * push;
      }

      if (s.y < -24 || s.x < -30 || s.x > width + 30) {
        sparks[i] = spawnSpark(false);
        continue;
      }

      const lifeFade =
        Math.min(1, s.y / (height * 0.18)) *
        Math.min(1, (height - s.y) / (height * 0.12));
      const twinkle = 0.72 + Math.sin(tick * 2.2 + s.phase) * 0.28;
      const finalAlpha = Math.max(0, s.alpha * lifeFade * twinkle);

      const grad = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.radius * 3.4);
      grad.addColorStop(0, `hsla(${s.hue}, 100%, 72%, ${finalAlpha})`);
      grad.addColorStop(0.45, `hsla(${s.hue}, 98%, 55%, ${finalAlpha * 0.55})`);
      grad.addColorStop(1, `hsla(${s.hue}, 98%, 45%, 0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius * 3.4, 0, Math.PI * 2);
      ctx.fill();
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

function initMotion() {
  // 1. Smooth inertia scroll synced with GSAP ScrollTrigger
  const lenis = new Lenis({
    duration: 1.1,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });

  lenis.on('scroll', ScrollTrigger.update);

  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);

  // Smooth anchor scrolling via Lenis
  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector<HTMLElement>(href);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: 0, duration: 1.05 });
    });
  });

  // 2. Top glowing scroll progress bar
  const scrollProgressEl = document.querySelector<HTMLElement>(
    '[data-scroll-progress]'
  );
  if (scrollProgressEl) {
    gsap.to(scrollProgressEl, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: document.documentElement,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
      },
    });
  }

  // 3. Hero Ember Particles
  const heroSection = document.getElementById('home');
  if (heroSection) {
    initEmberParticles(heroSection);
  }

  // 4. Bold Choreographed Hero Entrance Timeline
  const heroTl = gsap.timeline({ defaults: { ease: 'expo.out' } });

  heroTl
    .from(
      '[data-hero-portrait]',
      {
        scale: 1.18,
        opacity: 0.4,
        duration: 1.5,
        ease: 'power3.out',
      },
      0
    )
    .from(
      '[data-hero-nav]',
      {
        y: -26,
        opacity: 0,
        duration: 0.85,
        stagger: 0.07,
        ease: 'power3.out',
      },
      0.06
    )
    .from(
      '[data-hero-eyebrow]',
      {
        y: 26,
        opacity: 0,
        filter: 'blur(8px)',
        duration: 0.9,
        ease: 'power3.out',
      },
      0.16
    )
    .from(
      '[data-hero-line]',
      {
        yPercent: 120,
        rotateZ: 2.5,
        opacity: 0,
        duration: 1.15,
        stagger: 0.1,
      },
      0.18
    )
    .from(
      '[data-hero-subcopy]',
      {
        y: 28,
        opacity: 0,
        filter: 'blur(6px)',
        duration: 0.95,
        ease: 'power3.out',
      },
      0.38
    )
    .from(
      '[data-hero-service]',
      {
        y: 36,
        opacity: 0,
        duration: 0.9,
        stagger: 0.1,
        ease: 'power3.out',
      },
      0.46
    );

  // 5. Pronounced Multi-Layer Hero Mouse Parallax + Global Cursor Aura
  const isFinePointer = window.matchMedia('(pointer: fine)').matches;
  const cursorAura = document.querySelector<HTMLElement>('[data-cursor-aura]');

  if (isFinePointer && cursorAura) {
    const auraX = gsap.quickTo(cursorAura, 'x', {
      duration: 0.55,
      ease: 'power3.out',
    });
    const auraY = gsap.quickTo(cursorAura, 'y', {
      duration: 0.55,
      ease: 'power3.out',
    });
    let auraVisible = false;

    window.addEventListener('mousemove', (e: MouseEvent) => {
      if (!auraVisible) {
        cursorAura.style.opacity = '1';
        auraVisible = true;
      }
      auraX(e.clientX);
      auraY(e.clientY);
    });

    document.addEventListener('mouseleave', () => {
      cursorAura.style.opacity = '0';
      auraVisible = false;
    });
  }

  const portraitMouseEl = document.querySelector<HTMLElement>(
    '[data-hero-portrait-mouse]'
  );
  const glowEl = document.querySelector<HTMLElement>('[data-hero-glow]');
  const heroTextParallax = document.querySelector<HTMLElement>(
    '[data-hero-text-parallax]'
  );

  if (isFinePointer && heroSection && portraitMouseEl && glowEl) {
    const portraitX = gsap.quickTo(portraitMouseEl, 'x', {
      duration: 0.85,
      ease: 'power3.out',
    });
    const portraitY = gsap.quickTo(portraitMouseEl, 'y', {
      duration: 0.85,
      ease: 'power3.out',
    });
    const glowX = gsap.quickTo(glowEl, 'x', {
      duration: 1.1,
      ease: 'power2.out',
    });
    const glowY = gsap.quickTo(glowEl, 'y', {
      duration: 1.1,
      ease: 'power2.out',
    });
    const textX = heroTextParallax
      ? gsap.quickTo(heroTextParallax, 'x', { duration: 0.9, ease: 'power3.out' })
      : null;
    const textY = heroTextParallax
      ? gsap.quickTo(heroTextParallax, 'y', { duration: 0.9, ease: 'power3.out' })
      : null;

    heroSection.addEventListener('mousemove', (e: MouseEvent) => {
      const rect = heroSection.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;

      portraitX(nx * 64);
      portraitY(ny * 44);
      glowX(-nx * 150);
      glowY(-ny * 100);
      textX?.(-nx * 20);
      textY?.(-ny * 14);
    });

    heroSection.addEventListener('mouseleave', () => {
      portraitX(0);
      portraitY(0);
      glowX(0);
      glowY(0);
      textX?.(0);
      textY?.(0);
    });
  }

  // 6. Hero Portrait Scroll Parallax
  const portraitScrollEl = document.querySelector<HTMLElement>(
    '[data-hero-portrait-scroll]'
  );
  if (heroSection && portraitScrollEl) {
    gsap.to(portraitScrollEl, {
      yPercent: 14,
      ease: 'none',
      scrollTrigger: {
        trigger: heroSection,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
      },
    });
  }

  // 7. Magnetic CTA Pills (fine pointer only)
  if (isFinePointer) {
    document
      .querySelectorAll<HTMLElement>('[data-magnetic]')
      .forEach((button) => {
        const moveX = gsap.quickTo(button, 'x', {
          duration: 0.4,
          ease: 'power3.out',
        });
        const moveY = gsap.quickTo(button, 'y', {
          duration: 0.4,
          ease: 'power3.out',
        });

        button.addEventListener('mousemove', (e: MouseEvent) => {
          const rect = button.getBoundingClientRect();
          const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
          const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
          moveX(dx * 10);
          moveY(dy * 7);
        });

        button.addEventListener('mouseleave', () => {
          gsap.to(button, {
            x: 0,
            y: 0,
            duration: 0.7,
            ease: 'elastic.out(1, 0.4)',
          });
        });
      });
  }

  // 8. Reversible "Behind the Designs" Scroll Reveal
  const aboutSection = document.getElementById('about');
  if (aboutSection) {
    const aboutTl = gsap.timeline({
      scrollTrigger: {
        trigger: aboutSection,
        start: 'top 84%',
        toggleActions: 'play none none reverse',
      },
    });

    aboutTl
      .from(
        '[data-about-eyebrow]',
        {
          y: 26,
          opacity: 0,
          duration: 0.8,
          ease: 'power3.out',
        },
        0
      )
      .from(
        '[data-about-line]',
        {
          yPercent: 125,
          rotateZ: 2,
          opacity: 0,
          duration: 1.05,
          stagger: 0.11,
          ease: 'expo.out',
        },
        0.08
      )
      .from(
        '[data-about-copy]',
        {
          y: 34,
          opacity: 0,
          filter: 'blur(6px)',
          duration: 0.95,
          ease: 'power3.out',
        },
        0.18
      )
      .from(
        '[data-about-cta]',
        {
          y: 28,
          scale: 0.92,
          opacity: 0,
          duration: 0.85,
          ease: 'back.out(1.4)',
        },
        0.28
      );
  }

  // 9. 3-Card Portfolio Grid: Bold Scroll Entrance + Inner Scrub Parallax + 3D Tilt & Spotlight Glare
  const projectsGrid = document.getElementById('projects');
  const cards = document.querySelectorAll<HTMLElement>('[data-portfolio-card]');

  if (projectsGrid && cards.length > 0) {
    gsap.from(cards, {
      y: 80,
      opacity: 0,
      scale: 0.92,
      duration: 1.0,
      stagger: 0.16,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: projectsGrid,
        start: 'top 86%',
        toggleActions: 'play none none reverse',
      },
    });

    cards.forEach((card) => {
      const parallaxEl = card.querySelector<HTMLElement>('[data-card-parallax]');
      if (parallaxEl) {
        gsap.fromTo(
          parallaxEl,
          { yPercent: -8 },
          {
            yPercent: 8,
            ease: 'none',
            scrollTrigger: {
              trigger: card,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }

      if (isFinePointer) {
        const glareEl = card.querySelector<HTMLElement>('.card-glare');

        card.addEventListener('mousemove', (e: MouseEvent) => {
          const rect = card.getBoundingClientRect();
          const px = (e.clientX - rect.left) / rect.width;
          const py = (e.clientY - rect.top) / rect.height;
          const nx = px - 0.5;
          const ny = py - 0.5;

          if (glareEl) {
            glareEl.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
            glareEl.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
          }

          gsap.to(card, {
            rotateY: nx * 12,
            rotateX: -ny * 12,
            y: -8,
            transformPerspective: 1000,
            duration: 0.45,
            ease: 'power2.out',
            overwrite: 'auto',
          });
        });

        card.addEventListener('mouseleave', () => {
          gsap.to(card, {
            rotateX: 0,
            rotateY: 0,
            y: 0,
            duration: 0.7,
            ease: 'elastic.out(1, 0.5)',
            overwrite: 'auto',
          });
        });
      }
    });
  }
}

initMotion();
