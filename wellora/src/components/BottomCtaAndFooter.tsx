import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { EASE_SMOOTH, VIEWPORT_ONCE } from './motionConstants';
import { FadeIn } from './MotionPrimitives';
import { SectionEyebrow } from './SectionEyebrow';

const FOOTER_COLUMNS = [
  {
    heading: 'Platform',
    links: ['Daily Check-in', 'Sleep Insights', 'Mind & Focus', 'Guided Audio'],
  },
  {
    heading: 'Support',
    links: ['Help Center', 'Getting Started', 'FAQ', 'Contact Us'],
  },
  {
    heading: 'Legal',
    links: ['Privacy Policy', 'Terms of Use', 'Cookie Policy', 'Security'],
  },
  {
    heading: 'Company',
    links: ['Our Approach', 'Wellness Journal', 'Careers', 'Press'],
  },
  {
    heading: 'Connect',
    links: ['Instagram', 'YouTube', 'LinkedIn', 'X (Twitter)'],
  },
];

export function BottomCtaAndFooter() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  }

  return (
    <div className="relative bg-white overflow-hidden">
      {/* Pre-Footer Soft Sky CTA with cloud framing */}
      <div className="relative pt-16 pb-20 px-6 text-center">
        <div
          className="absolute inset-0 pointer-events-none select-none"
          aria-hidden="true"
        >
          <img
            src="/images/hero-sky.png"
            alt=""
            className="w-full h-full object-cover object-bottom opacity-60"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, #FFFFFF 0%, rgba(255,255,255,0.45) 38%, rgba(226,243,252,0.55) 75%, #FFFFFF 100%)',
            }}
          />
        </div>

        <div className="relative z-10 max-w-[680px] mx-auto">
          <FadeIn>
            <SectionEyebrow label="START AT YOUR OWN PACE" />
          </FadeIn>
          <FadeIn delay={0.06}>
            <h2 className="mt-3.5 text-[32px] sm:text-[38px] md:text-[42px] font-medium tracking-[-0.03em] leading-[1.12] text-[#0D1B2A]">
              You don&apos;t have to change
              <br />
              everything today.
            </h2>
          </FadeIn>
          <FadeIn delay={0.12}>
            <p className="mt-3.5 max-w-[420px] mx-auto text-[14px] leading-[1.55] text-[#4E6174]">
              Begin with one quiet check-in and build a calmer rhythm that fits
              your real life.
            </p>
          </FadeIn>
          <FadeIn delay={0.16}>
            <div className="mt-6">
              <a
                href="#pricing"
                className="inline-flex items-center justify-center rounded-full bg-[#0D1F30] hover:bg-[#163047] active:scale-[0.98] text-white text-[13px] font-medium px-6 py-2.5 transition-all shadow-[0_4px_14px_rgba(13,31,48,0.18)]"
              >
                Start free trial
              </a>
            </div>
          </FadeIn>
        </div>
      </div>

      {/* Luminous Dark Midnight Footer Card */}
      <FadeIn className="relative z-10 max-w-[1160px] mx-auto px-4 md:px-6 pb-8">
        <footer
          className="rounded-[26px] overflow-hidden text-white pt-10 md:pt-12 px-6 md:px-10 pb-4 shadow-[0_24px_60px_rgba(6,12,35,0.28)]"
          style={{
            background:
              'radial-gradient(ellipse 85% 58% at 50% 106%, #E7F6FF 0%, #8CC8F2 30%, #203B5B 60%, #060C23 86%)',
          }}
        >
          {/* Top Newsletter Row */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-white/10">
            <h3 className="text-[22px] sm:text-[26px] font-medium tracking-[-0.025em] leading-[1.2] text-white">
              Make wellness part
              <br />
              of your inbox.
            </h3>

            <form
              onSubmit={handleSubmit}
              className="w-full md:w-[340px] bg-white rounded-full p-1 pl-4 flex items-center justify-between shadow-sm"
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (subscribed) setSubscribed(false);
                }}
                placeholder={
                  subscribed ? 'Subscribed — thank you!' : 'Enter your email'
                }
                aria-label="Email address"
                className="flex-1 bg-transparent text-[12.5px] text-[#0D1B2A] placeholder:text-[#8A99A8] focus:outline-none pr-2"
              />
              <button
                type="submit"
                className="rounded-full bg-[#0D1F30] hover:bg-[#163047] active:scale-[0.98] text-white text-[11.5px] font-medium px-4 py-2 transition-all shrink-0 cursor-pointer"
              >
                {subscribed ? 'Joined' : 'Subscribe'}
              </button>
            </form>
          </div>

          {/* 5-Column Links Grid */}
          <div className="pt-8 pb-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-8">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.heading}>
                <div className="text-[11.5px] font-semibold text-white/95 mb-3">
                  {col.heading}
                </div>
                <ul className="space-y-2 text-[11.5px] text-white/65">
                  {col.links.map((link) => (
                    <li key={link}>
                      <a
                        href="#"
                        className="hover:text-white transition-colors"
                      >
                        {link}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Giant Luminous Edge-to-Edge Wordmark */}
          <div className="pt-4 select-none text-center overflow-hidden">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_ONCE}
              transition={{ duration: 0.75, ease: EASE_SMOOTH }}
              className="text-[21vw] sm:text-[138px] md:text-[184px] lg:text-[220px] font-semibold tracking-[-0.045em] leading-[0.86] bg-gradient-to-b from-white/15 via-white/75 to-white bg-clip-text text-transparent"
            >
              Wellora
            </motion.div>
            <p className="mt-3 text-[10.5px] text-[#0D1B2A]/70 font-medium">
              © 2026 Wellora. Gentle habits for body and mind.
            </p>
          </div>
        </footer>
      </FadeIn>
    </div>
  );
}
