import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { EASE_SMOOTH } from './motionConstants';
import {
  FadeIn,
  StaggerGroup,
  StaggerItem,
} from './MotionPrimitives';
import { SectionEyebrow } from './SectionEyebrow';

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const FAQS: FaqItem[] = [
  {
    id: 'who-is-it-for',
    question: 'Who is Wellora designed for?',
    answer:
      'Wellora is built for anyone looking for calmer, sustainable daily habits around sleep, movement, and mental clarity without rigid rules or streak guilt.',
  },
  {
    id: 'different',
    question: 'What makes Wellora different from other wellness apps?',
    answer:
      'Instead of overwhelming dashboards or punishing streak counters, Wellora adapts gently to how you actually feel each morning—connecting sleep, movement, and mindset in one calm view.',
  },
  {
    id: 'wearable',
    question: 'Do I need a smartwatch or fitness tracker?',
    answer:
      'Not at all. Wellora works great with simple 30-second daily check-ins, and optionally syncs with Apple Health or wearables whenever you want extra detail.',
  },
  {
    id: 'cancel',
    question: 'Can I pause or cancel anytime?',
    answer:
      'Yes. You can switch plans, pause your subscription, or cancel in two clicks right from your account settings with zero cancellation fees.',
  },
  {
    id: 'privacy',
    question: 'How is my personal health data protected?',
    answer:
      'Your entries are encrypted in transit and at rest, never sold to advertisers, and you stay in complete control to export or delete your history at any time.',
  },
];

export function FaqSection() {
  // Item #2 open by default to match reference screenshot
  const [openId, setOpenId] = useState<string | null>('different');

  return (
    <section id="faq" className="bg-white pt-16 pb-24 px-6">
      <div className="max-w-[680px] mx-auto">
        <FadeIn className="text-center">
          <SectionEyebrow label="COMMON QUESTIONS" />
          <h2 className="mt-3.5 text-[30px] sm:text-[36px] md:text-[40px] font-medium tracking-[-0.03em] leading-[1.12] text-[#0D1B2A]">
            Questions before you begin?
          </h2>
          <p className="mt-3 max-w-[420px] mx-auto text-[14px] leading-[1.55] text-[#5B6B7C]">
            Clear answers about how Wellora supports your daily pace.
          </p>
        </FadeIn>

        <StaggerGroup className="mt-10 space-y-2.5">
          {FAQS.map((item) => {
            const isOpen = openId === item.id;
            return (
              <StaggerItem key={item.id}>
                <div className="bg-[#F5F7FA] rounded-[14px] border border-[#EBF0F5] overflow-hidden transition-colors hover:border-[#DCE5EE]">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenId(isOpen ? null : item.id)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="text-[13.5px] font-medium text-[#0D1B2A]">
                      {item.question}
                    </span>
                    <motion.span
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.22, ease: EASE_SMOOTH }}
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        isOpen
                          ? 'bg-[#E2E8F0] text-[#0D1B2A]'
                          : 'bg-[#0D1F30] text-white'
                      }`}
                    >
                      <ChevronDown className="w-3 h-3" strokeWidth={2.4} />
                    </motion.span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.24, ease: EASE_SMOOTH }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 pb-4 text-[12.5px] leading-[1.6] text-[#5B6B7C]">
                          {item.answer}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerGroup>
      </div>
    </section>
  );
}
