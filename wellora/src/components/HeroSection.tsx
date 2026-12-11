import { motion } from 'framer-motion';
import { EASE_SMOOTH } from './motionConstants';
import { Navbar } from './Navbar';
import { SectionEyebrow } from './SectionEyebrow';

const HERO_CARDS = [
  {
    src: '/images/hero-card-1.png',
    alt: 'Woman carrying a pastel yoga mat in morning sunlight',
    wrapperClass:
      'hidden sm:block -rotate-[24deg] translate-y-[52px] md:translate-y-[74px] -mr-2 md:-mr-3 z-[1]',
    fadeBottom: true,
    delay: 0.3,
  },
  {
    src: '/images/hero-card-2.png',
    alt: 'Smiling woman hydrating with an insulated water bottle outdoors',
    wrapperClass: '-rotate-[12deg] translate-y-[14px] md:translate-y-[20px] z-[2]',
    fadeBottom: false,
    delay: 0.24,
  },
  {
    src: '/images/hero-card-3.png',
    alt: 'Athletic woman holding a white tennis racket under clear blue sky',
    wrapperClass: 'rotate-0 translate-y-0 z-[5]',
    fadeBottom: false,
    delay: 0.18,
  },
  {
    src: '/images/hero-card-4.png',
    alt: 'Woman relaxing and stretching outdoors on green grass',
    wrapperClass: 'rotate-[12deg] translate-y-[14px] md:translate-y-[20px] z-[2]',
    fadeBottom: false,
    delay: 0.24,
  },
  {
    src: '/images/hero-card-5.png',
    alt: 'Woman resting peacefully on sunlit grass against pale blue sky',
    wrapperClass:
      'hidden sm:block rotate-[24deg] translate-y-[52px] md:translate-y-[74px] -ml-2 md:-ml-3 z-[1]',
    fadeBottom: true,
    delay: 0.3,
  },
];

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-white">
      {/* Sky gradient + gentle cloud drift */}
      <div
        className="absolute inset-x-0 top-0 h-[690px] pointer-events-none select-none overflow-hidden"
        aria-hidden="true"
      >
        <motion.img
          src="/images/hero-sky.png"
          alt=""
          animate={{ scale: [1, 1.035, 1] }}
          transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
          className="w-full h-full object-cover object-top opacity-90"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(168,214,238,0.45) 0%, rgba(216,238,249,0.28) 42%, rgba(255,255,255,0.86) 80%, #FFFFFF 100%)',
          }}
        />
      </div>

      <Navbar />

      <div className="relative z-10 max-w-[1160px] mx-auto px-6 pt-10 md:pt-14 pb-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_SMOOTH }}
        >
          <SectionEyebrow label="YOUR WELLNESS SPACE" />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.05, ease: EASE_SMOOTH }}
          className="mt-4 text-[38px] sm:text-[50px] md:text-[56px] font-medium tracking-[-0.035em] leading-[1.06] text-[#0D1B2A]"
        >
          Feel better in your body.
          <br />
          Clearer in your mind.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.1, ease: EASE_SMOOTH }}
          className="mt-4 max-w-[430px] mx-auto text-[14.5px] leading-[1.55] text-[#4E6174]"
        >
          Simple daily habits and gentle guidance built to support your energy,
          focus, and mood without overwhelming you.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.15, ease: EASE_SMOOTH }}
          className="mt-6 flex items-center justify-center gap-2.5"
        >
          <a
            href="#pricing"
            className="inline-flex items-center justify-center rounded-full bg-[#0D1F30] hover:bg-[#163047] active:scale-[0.98] text-white text-[13px] font-medium px-5 py-2.5 transition-all shadow-[0_4px_14px_rgba(13,31,48,0.18)]"
          >
            Get started
          </a>
          <a
            href="#features"
            className="inline-flex items-center justify-center rounded-full bg-white/80 hover:bg-white active:scale-[0.98] border border-[#CBD5E1]/80 text-[#0D1B2A] text-[13px] font-medium px-5 py-2.5 transition-all backdrop-blur-sm"
          >
            Explore features
          </a>
        </motion.div>

        {/* 5-card arched fan + dashed semicircular arc */}
        <div className="relative max-w-[1040px] mx-auto mt-14 md:mt-16 pt-2 pb-16 sm:pb-24">
          <div className="relative z-10 flex items-end justify-center gap-3 sm:gap-4 md:gap-6 px-2">
            {HERO_CARDS.map((card) => (
              <div
                key={card.src}
                className={`relative w-[125px] sm:w-[148px] md:w-[172px] shrink-0 ${card.wrapperClass}`}
              >
                <motion.div
                  initial={{ opacity: 0, y: 26 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.6,
                    delay: card.delay,
                    ease: EASE_SMOOTH,
                  }}
                  className="group relative aspect-[4/4.35] rounded-[20px] overflow-hidden ring-1 ring-white/80 shadow-[0_14px_34px_rgba(13,27,42,0.09)] bg-[#E2EEF7] hover:-translate-y-2 transition-transform duration-300"
                >
                  <img
                    src={card.src}
                    alt={card.alt}
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                  />
                  {card.fadeBottom && (
                    <div
                      className="absolute inset-x-0 bottom-0 h-1/2 pointer-events-none"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.85) 100%)',
                      }}
                    />
                  )}
                </motion.div>
              </div>
            ))}
          </div>

          {/* Semicircular dashed arc directly beneath the 5-card fan */}
          <svg
            viewBox="0 0 920 140"
            fill="none"
            className="pointer-events-none select-none w-full max-w-[860px] mx-auto -mt-4 sm:-mt-8 md:-mt-10 relative z-0"
            aria-hidden="true"
          >
            <motion.path
              d="M 40 132 A 540 340 0 0 1 880 132"
              stroke="#CBD5E1"
              strokeWidth="1.25"
              strokeDasharray="4 6"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 1.0, delay: 0.25, ease: EASE_SMOOTH }}
            />
          </svg>
        </div>
      </div>
    </section>
  );
}
