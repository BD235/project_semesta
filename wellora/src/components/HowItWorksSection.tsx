import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { EASE_SMOOTH } from './motionConstants';
import { FadeIn } from './MotionPrimitives';
import { SectionEyebrow } from './SectionEyebrow';

interface StepItem {
  number: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  bullets: string[];
  ctaLabel: string;
}

const STEPS: StepItem[] = [
  {
    number: '01',
    title: 'A daily routine that moves with you',
    description:
      'Set light, flexible goals based on how you feel each morning, and let your plan shift naturally as your week unfolds.',
    image: '/images/feature-stretch.png',
    imageAlt: 'Athletic woman in lime-green activewear stretching outdoors',
    bullets: [
      'Adapts to your daily energy and schedule',
      'Gentle reminders without streak pressure',
      'Clear focus for body and mind',
    ],
    ctaLabel: 'Start your routine',
  },
  {
    number: '02',
    title: 'Restorative sleep without guesswork',
    description:
      'See how evening wind-down habits shape your deep recovery, with quiet bedtime cues tailored to your natural rhythm.',
    image: '/images/bento-sleep.png',
    imageAlt: 'Woman sleeping peacefully on crisp white pillows',
    bullets: [
      'Track sleep stages and morning readiness',
      'Calm wind-down audio and breathing cues',
      'Actionable rest insights in plain language',
    ],
    ctaLabel: 'Explore sleep tools',
  },
  {
    number: '03',
    title: 'Steady momentum across every week',
    description:
      'Notice small shifts in mood, hydration, and movement before burnout builds—so healthy choices stay effortless.',
    image: '/images/journal-movement.png',
    imageAlt: 'Fit runner warming up outdoors under clear blue sky',
    bullets: [
      'Weekly balance summaries without clutter',
      'Mindful check-ins in under thirty seconds',
      'Guided breathwork whenever focus dips',
    ],
    ctaLabel: 'See weekly insights',
  },
];

export function HowItWorksSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const current = STEPS[activeIndex];

  return (
    <section id="how-it-works" className="bg-[#F2F5F8] py-20 md:py-24 px-6">
      <div className="max-w-[1100px] mx-auto">
        <FadeIn>
          <SectionEyebrow label="HOW IT WORKS" align="left" />
          <h2 className="mt-3.5 text-[30px] sm:text-[36px] md:text-[40px] font-medium tracking-[-0.03em] leading-[1.12] text-[#0D1B2A]">
            Start with where you are.
            <br />
            Build from there.
          </h2>
        </FadeIn>

        {/* 3-segment clickable progress bar with smooth shared layout indicator */}
        <div
          className="mt-8 grid grid-cols-3 gap-2.5"
          role="tablist"
          aria-label="How Wellora works steps"
        >
          {STEPS.map((step, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={step.number}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveIndex(idx)}
                className="group relative py-2.5 text-left focus:outline-none cursor-pointer"
                title={`Step ${step.number}: ${step.title}`}
              >
                <div className="w-full h-[1.5px] rounded-full bg-[#D8E1E8] group-hover:bg-[#9FB0C0] transition-colors" />
                {isActive && (
                  <motion.div
                    layoutId="howItWorksActiveBar"
                    transition={{ duration: 0.35, ease: EASE_SMOOTH }}
                    className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2.5px] rounded-full bg-[#0D1B2A]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* 2-column split panel */}
        <div className="mt-7 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6">
            <div className="rounded-[24px] overflow-hidden aspect-[4/4.15] bg-[#E5EBF0] shadow-[0_8px_28px_rgba(13,27,42,0.05)]">
              <AnimatePresence mode="wait">
                <motion.img
                  key={current.number}
                  src={current.image}
                  alt={current.imageAlt}
                  initial={{ opacity: 0, scale: 1.03 }}
                  animate={{ opacity: 1, scale: activeIndex === 0 ? 1.18 : 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.32, ease: EASE_SMOOTH }}
                  className={`w-full h-full object-cover ${
                    activeIndex === 0 ? 'object-[50%_18%]' : 'object-center'
                  }`}
                />
              </AnimatePresence>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-between py-2 lg:py-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.number}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28, ease: EASE_SMOOTH }}
                className="flex flex-col justify-between h-full"
              >
                <div>
                  <span className="text-[13px] font-medium tabular-nums text-[#8A99A8]">
                    {current.number}
                  </span>
                  <h3 className="mt-3 text-[25px] sm:text-[30px] font-medium tracking-[-0.025em] leading-[1.16] text-[#0D1B2A] max-w-[360px]">
                    {current.title}
                  </h3>
                  <p className="mt-3.5 text-[14px] leading-[1.6] text-[#5B6B7C] max-w-[400px]">
                    {current.description}
                  </p>
                </div>

                <div className="mt-10 lg:mt-0">
                  <ul className="space-y-2.5 text-[13.5px] text-[#334155]">
                    {current.bullets.map((bullet) => (
                      <li key={bullet} className="flex items-center gap-2.5">
                        <Check
                          className="w-4 h-4 text-[#0D1B2A] shrink-0"
                          strokeWidth={2}
                        />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-6">
                    <a
                      href="#pricing"
                      className="inline-flex items-center justify-center rounded-full bg-[#0D1F30] hover:bg-[#163047] active:scale-[0.98] text-white text-[13px] font-medium px-5 py-2.5 transition-all shadow-[0_4px_14px_rgba(13,31,48,0.14)]"
                    >
                      {current.ctaLabel}
                    </a>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
