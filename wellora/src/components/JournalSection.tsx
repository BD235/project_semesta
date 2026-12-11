import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { EASE_SMOOTH } from './motionConstants';
import {
  FadeIn,
  StaggerGroup,
  StaggerItem,
} from './MotionPrimitives';
import { SectionEyebrow } from './SectionEyebrow';

interface Article {
  id: string;
  category: string;
  title: string;
  image: string;
  imageAlt: string;
  summary: string;
  readTime: string;
}

const ARTICLES: Article[] = [
  {
    id: 'sleep-habits',
    category: 'Sleep',
    title: 'Why your evening rhythm shapes tomorrow’s calm.',
    image: '/images/journal-sleep.png',
    imageAlt: 'Woman resting peacefully on white pillows in soft morning light',
    readTime: '4 min read',
    summary:
      'Consistent wind-down cues signal your nervous system to shift out of high alert, helping you fall asleep with less friction and wake up steady.',
  },
  {
    id: 'gentle-movement',
    category: 'Movement',
    title: 'Ten minutes of morning motion beats an intense weekend.',
    image: '/images/journal-movement.png',
    imageAlt: 'Woman runner warming up outdoors under clear blue sky',
    readTime: '5 min read',
    summary:
      'Short daily stretches and brisk walks regulate energy far better than sporadic all-out workouts that leave you drained by Tuesday.',
  },
  {
    id: 'clearer-mindset',
    category: 'Mindset',
    title: 'How to reset mental noise in under three minutes.',
    image: '/images/journal-mindset.png',
    imageAlt: 'Woman outdoors in sunglasses shading eyes against clear blue sky',
    readTime: '3 min read',
    summary:
      'Stepping into natural daylight and slowing your exhale is one of the fastest evidence-backed ways to lower afternoon tension.',
  },
];

export function JournalSection() {
  const [activeArticle, setActiveArticle] = useState<Article | null>(null);

  return (
    <section id="journal" className="bg-white py-16 md:py-20 px-6">
      <div className="max-w-[1100px] mx-auto">
        <FadeIn className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <SectionEyebrow label="WELLNESS JOURNAL" align="left" />
            <h2 className="mt-3.5 text-[30px] sm:text-[36px] md:text-[40px] font-medium tracking-[-0.03em] leading-[1.12] text-[#0D1B2A]">
              Ideas for feeling a little
              <br />
              better, every day.
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setActiveArticle(ARTICLES[0])}
            className="self-start sm:self-end inline-flex items-center justify-center rounded-full bg-[#0D1F30] hover:bg-[#163047] active:scale-[0.98] text-white text-[12.5px] font-medium px-5 py-2.5 transition-all shadow-[0_4px_14px_rgba(13,31,48,0.14)] cursor-pointer"
          >
            View all
          </button>
        </FadeIn>

        <StaggerGroup className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          {ARTICLES.map((article) => (
            <StaggerItem key={article.id}>
              <article className="group flex flex-col">
                <div className="rounded-[18px] overflow-hidden aspect-[16/10] bg-[#E5EBF0]">
                  <img
                    src={article.image}
                    alt={article.imageAlt}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                  />
                </div>

                <div className="mt-4 text-[11px] font-medium text-[#8A99A8]">
                  {article.category}
                </div>

                <h3 className="mt-1.5 text-[16px] font-medium tracking-[-0.02em] leading-[1.35] text-[#0D1B2A] min-h-[44px]">
                  {article.title}
                </h3>

                <div className="mt-3.5">
                  <button
                    type="button"
                    onClick={() => setActiveArticle(article)}
                    className="inline-flex items-center justify-center rounded-full border border-[#CBD5E1] hover:border-[#0D1B2A] active:scale-[0.98] text-[#0D1B2A] text-[11.5px] font-medium px-3.5 py-1.5 transition-all cursor-pointer"
                  >
                    Read more
                  </button>
                </div>
              </article>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </div>

      <AnimatePresence>
        {activeArticle && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-[#060C23]/40 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setActiveArticle(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.24, ease: EASE_SMOOTH }}
              className="bg-white rounded-[24px] max-w-[540px] w-full overflow-hidden shadow-2xl border border-[#E2E8F0]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative aspect-[16/9] bg-[#E5EBF0]">
                <img
                  src={activeArticle.image}
                  alt={activeArticle.imageAlt}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setActiveArticle(null)}
                  aria-label="Close article"
                  className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-[#0D1B2A] flex items-center justify-center shadow cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6">
                <div className="flex items-center gap-2 text-[11px] font-medium text-[#8A99A8]">
                  <span>{activeArticle.category}</span>
                  <span>·</span>
                  <span>{activeArticle.readTime}</span>
                </div>
                <h3 className="mt-2 text-[22px] font-medium tracking-[-0.02em] text-[#0D1B2A]">
                  {activeArticle.title}
                </h3>
                <p className="mt-3 text-[14px] leading-[1.65] text-[#5B6B7C]">
                  {activeArticle.summary}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
