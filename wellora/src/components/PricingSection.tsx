import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Crown, Leaf, ShieldCheck } from 'lucide-react';
import { EASE_SMOOTH } from './motionConstants';
import {
  FadeIn,
  StaggerGroup,
  StaggerItem,
} from './MotionPrimitives';
import { SectionEyebrow } from './SectionEyebrow';

interface Plan {
  id: string;
  ribbon: string;
  featured: boolean;
  name: string;
  description: string;
  price: string;
  pillText: string;
  ctaText: string;
  features: string[];
  icon: 'leaf' | 'shield' | 'crown';
}

const PLANS: Plan[] = [
  {
    id: 'essential',
    ribbon: 'STARTER',
    featured: false,
    name: 'Essential',
    description:
      'Build gentle daily routines with core mood, hydration, and rest check-ins.',
    price: '$0',
    pillText: 'Free',
    ctaText: 'Get started',
    features: [
      'Daily wellness check-ins',
      'Basic habit reminders',
      '7-day energy overview',
      'Guided 3-minute breathing',
    ],
    icon: 'leaf',
  },
  {
    id: 'guided-plus',
    ribbon: 'MOST POPULAR',
    featured: true,
    name: 'Guided Plus',
    description:
      'Full adaptive guidance for sleep, movement, and calm energy across every week.',
    price: '$19',
    pillText: '14-day free',
    ctaText: 'Start Plus',
    features: [
      'Everything in Essential',
      'Adaptive daily routine builder',
      'Deep sleep & recovery insights',
      'Mind & stress balance index',
      'Weekly progress digest',
      'Full audio calm library',
      'Wearable & calendar sync',
    ],
    icon: 'shield',
  },
  {
    id: 'all-access',
    ribbon: 'COMPLETE CARE',
    featured: false,
    name: 'All-Access',
    description:
      'Personalized coaching notes and tailored long-term wellness programs.',
    price: '$39',
    pillText: '14-day free',
    ctaText: 'Start All-Access',
    features: [
      'Everything in Guided Plus',
      '1-on-1 monthly wellness review',
      'Custom recovery & sleep plans',
      'Nutrition & hydration coaching',
      'Quarterly holistic summary',
      'Shareable family profile (up to 4)',
      'Priority support access',
    ],
    icon: 'crown',
  },
];

function PlanBadgeIcon({ icon }: { icon: Plan['icon'] }) {
  if (icon === 'leaf') {
    return (
      <div className="w-8 h-8 rounded-full bg-[#0D1B2A] text-white flex items-center justify-center">
        <Leaf className="w-4 h-4" strokeWidth={2} />
      </div>
    );
  }
  if (icon === 'shield') {
    return (
      <div className="w-8 h-8 rounded-full bg-[#F1F5F9] text-[#0D1B2A] border border-[#E2E8F0] flex items-center justify-center">
        <ShieldCheck className="w-4 h-4" strokeWidth={2} />
      </div>
    );
  }
  return (
    <div className="w-8 h-8 rounded-full bg-[#0D1B2A] text-white flex items-center justify-center">
      <Crown className="w-4 h-4" strokeWidth={2} />
    </div>
  );
}

export function PricingSection() {
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);

  return (
    <section id="pricing" className="bg-white py-20 md:py-24 px-6">
      <div className="max-w-[1100px] mx-auto">
        <FadeIn className="text-center">
          <SectionEyebrow label="PRICING" />
          <h2 className="mt-3.5 text-[30px] sm:text-[36px] md:text-[40px] font-medium tracking-[-0.03em] leading-[1.12] text-[#0D1B2A]">
            Support that meets you where you are.
          </h2>
          <p className="mt-3 max-w-[460px] mx-auto text-[14px] leading-[1.55] text-[#5B6B7C]">
            Start free and upgrade whenever you want deeper daily insights,
            adaptive routines, and calm audio support.
          </p>
        </FadeIn>

        <StaggerGroup className="mt-11 grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {PLANS.map((plan) => (
            <StaggerItem key={plan.id} className="flex">
              <div
                className={`w-full rounded-[22px] overflow-hidden bg-white flex flex-col border transition-all duration-300 hover:-translate-y-1 ${
                  plan.featured
                    ? 'border-[#070B16]/20 shadow-[0_12px_34px_rgba(13,27,42,0.08)] hover:shadow-[0_18px_40px_rgba(13,27,42,0.12)]'
                    : 'border-[#E2E8F0] shadow-[0_4px_20px_rgba(13,27,42,0.03)] hover:shadow-[0_14px_30px_rgba(13,27,42,0.07)]'
                }`}
              >
                {/* Top Ribbon */}
                <div
                  className={`py-2 text-center text-[10px] font-semibold uppercase tracking-[0.14em] ${
                    plan.featured
                      ? 'bg-[#070B16] text-white'
                      : 'bg-[#E9F2FA] text-[#4E6174]'
                  }`}
                >
                  {plan.ribbon}
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <PlanBadgeIcon icon={plan.icon} />
                    <h3 className="mt-4 text-[18px] font-semibold tracking-[-0.02em] text-[#0D1B2A]">
                      {plan.name}
                    </h3>
                    <p className="mt-1.5 text-[12.5px] leading-[1.55] text-[#5B6B7C] min-h-[38px]">
                      {plan.description}
                    </p>

                    <div className="my-5 h-px bg-[#EDF2F7]" />

                    <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8A99A8] mb-3">
                      INCLUDED
                    </div>

                    <ul className="space-y-2.5 text-[12.5px] text-[#334155]">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <span className="mt-0.5 w-4 h-4 rounded-[4px] bg-[#22C55E] text-white flex items-center justify-center shrink-0">
                            <Check className="w-2.5 h-2.5" strokeWidth={3} />
                          </span>
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-7 pt-5 border-t border-[#EDF2F7]">
                    <div className="flex items-baseline gap-1">
                      <span className="text-[28px] font-semibold tracking-[-0.03em] tabular-nums text-[#0D1B2A]">
                        {plan.price}
                      </span>
                      <span className="text-[12px] text-[#8A99A8]">/ month</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedPlan(plan.name)}
                      className="mt-4 w-full rounded-full bg-[#070B16] hover:bg-[#142338] active:scale-[0.985] p-1 flex items-center justify-between transition-all cursor-pointer group"
                    >
                      <span className="rounded-full bg-white text-[#0D1B2A] text-[11px] font-semibold px-3.5 py-1.5 group-hover:translate-x-0.5 transition-transform">
                        {plan.pillText}
                      </span>
                      <span className="flex-1 text-center text-white text-[12px] font-medium pr-2">
                        {plan.ctaText}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerGroup>

        <AnimatePresence>
          {selectedPlan && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25, ease: EASE_SMOOTH }}
              className="mt-6 text-center text-[13px] text-[#0D1B2A] bg-[#F2F5F8] border border-[#DCE5EE] rounded-full py-2 px-5 max-w-md mx-auto"
            >
              Selected <span className="font-semibold">{selectedPlan}</span> —
              your personalized space is ready to start.
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
