import { motion } from 'framer-motion';
import { MoonStar } from 'lucide-react';
import { EASE_SMOOTH } from './motionConstants';
import { FadeIn } from './MotionPrimitives';
import { SectionEyebrow } from './SectionEyebrow';

const SLEEP_CIRCUMFERENCE = 2 * Math.PI * 32;
const RUN_CIRCUMFERENCE = 2 * Math.PI * 18;

export function BentoFeaturesSection() {
  return (
    <section id="features" className="bg-[#F2F5F8] pt-14 pb-24 px-6">
      <div className="max-w-[1100px] mx-auto">
        <FadeIn className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <SectionEyebrow label="EVERYTHING IN ONE PLACE" align="left" />
            <h2 className="mt-3.5 text-[30px] sm:text-[36px] md:text-[40px] font-medium tracking-[-0.03em] leading-[1.12] text-[#0D1B2A]">
              Better health starts with
              <br />
              understanding the whole picture.
            </h2>
          </div>

          <a
            href="#pricing"
            className="self-start sm:self-end inline-flex items-center justify-center rounded-full bg-[#0D1F30] hover:bg-[#163047] active:scale-[0.98] text-white text-[12.5px] font-medium px-5 py-2.5 transition-all shadow-[0_4px_14px_rgba(13,31,48,0.14)]"
          >
            Explore all
          </a>
        </FadeIn>

        {/* Top Composite Bento Grid */}
        <div className="mt-9 grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Tall Card: Sleep recovery */}
          <FadeIn
            delay={0.05}
            className="lg:col-span-5 bg-white rounded-[22px] p-5 border border-[#E6ECF2]/90 shadow-[0_2px_14px_rgba(13,27,42,0.03)] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(13,27,42,0.06)] transition-all duration-300 flex flex-col"
          >
            <h3 className="text-[16px] font-medium tracking-[-0.02em] text-[#0D1B2A]">
              Sleep recovery
            </h3>
            <p className="mt-1 text-[12.5px] text-[#5B6B7C]">
              Understand how deeply you rest and recharge overnight.
            </p>

            <div className="mt-4 relative flex-1 min-h-[290px] rounded-[16px] overflow-hidden bg-[#E5EBF0]">
              <img
                src="/images/bento-sleep.png"
                alt="Woman sleeping peacefully on white pillows"
                className="w-full h-full object-cover object-[40%_44%] scale-[1.32]"
              />

              {/* Floating Sleep score gauge overlay */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.5, delay: 0.25, ease: EASE_SMOOTH }}
                className="absolute right-3.5 bottom-3.5 w-[132px] bg-white rounded-[16px] p-3.5 shadow-[0_10px_28px_rgba(13,27,42,0.14)] text-center"
              >
                <div className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[#5B6B7C]">
                  <MoonStar className="w-3 h-3 text-[#22C55E]" />
                  <span>Sleep</span>
                </div>

                <div className="mt-2 relative w-[72px] h-[72px] mx-auto flex items-center justify-center">
                  <svg
                    viewBox="0 0 80 80"
                    className="w-full h-full -rotate-90"
                    aria-hidden="true"
                  >
                    <circle
                      cx="40"
                      cy="40"
                      r="32"
                      fill="none"
                      stroke="#EEF2F6"
                      strokeWidth="6"
                    />
                    <motion.circle
                      cx="40"
                      cy="40"
                      r="32"
                      fill="none"
                      stroke="#22C55E"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={SLEEP_CIRCUMFERENCE}
                      initial={{ strokeDashoffset: SLEEP_CIRCUMFERENCE }}
                      whileInView={{
                        strokeDashoffset: SLEEP_CIRCUMFERENCE * (1 - 0.86),
                      }}
                      viewport={{ once: true, amount: 0.4 }}
                      transition={{
                        duration: 1.0,
                        delay: 0.3,
                        ease: EASE_SMOOTH,
                      }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-[15px] font-semibold tabular-nums leading-none text-[#0D1B2A]">
                      86%
                    </span>
                    <span className="mt-0.5 text-[9px] tabular-nums text-[#8A99A8]">
                      7h 48m
                    </span>
                  </div>
                </div>
              </motion.div>
            </div>
          </FadeIn>

          {/* Right Stack: Mind & wellbeing + Movement/Nutrition */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {/* Mind & wellbeing */}
            <FadeIn
              delay={0.1}
              className="bg-white rounded-[22px] p-5 border border-[#E6ECF2]/90 shadow-[0_2px_14px_rgba(13,27,42,0.03)] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(13,27,42,0.06)] transition-all duration-300"
            >
              <h3 className="text-[16px] font-medium tracking-[-0.02em] text-[#0D1B2A]">
                Mind &amp; wellbeing
              </h3>
              <p className="mt-1 text-[12.5px] text-[#5B6B7C]">
                Notice stress and calm balance across your day.
              </p>

              <div className="mt-4 rounded-[14px] border border-[#EBF0F5] p-4 bg-[#FCFEFF]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[#0D1B2A]">
                    Balance index
                  </span>
                  <span className="text-[10px] text-[#8A99A8]">Today</span>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  <div>
                    <div className="text-[14px] font-semibold tabular-nums text-[#0D1B2A]">
                      12%
                    </div>
                    <div className="text-[9.5px] text-[#8A99A8]">Light</div>
                  </div>
                  <div className="text-center">
                    <div className="text-[14px] font-semibold tabular-nums text-[#0D1B2A]">
                      76%
                    </div>
                    <div className="text-[9.5px] text-[#8A99A8]">Calm</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[14px] font-semibold tabular-nums text-[#0D1B2A]">
                      12%
                    </div>
                    <div className="text-[9.5px] text-[#8A99A8]">Peak</div>
                  </div>
                </div>

                {/* Segmented horizontal bar */}
                <div className="mt-3 h-[7px] w-full rounded-full overflow-hidden flex gap-0.5 bg-[#F1F5F9]">
                  <motion.div
                    className="h-full bg-[#FACC15] origin-left"
                    style={{ width: '12%' }}
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 0.65, delay: 0.2, ease: EASE_SMOOTH }}
                  />
                  <motion.div
                    className="h-full bg-[#22C55E] origin-left"
                    style={{ width: '76%' }}
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 0.65, delay: 0.28, ease: EASE_SMOOTH }}
                  />
                  <motion.div
                    className="h-full bg-[#38BDF8] origin-left"
                    style={{ width: '12%' }}
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 0.65, delay: 0.36, ease: EASE_SMOOTH }}
                  />
                </div>

                <div className="mt-2 flex justify-between text-[9px] tabular-nums text-[#94A3B8]">
                  <span>8am</span>
                  <span>11am</span>
                  <span>2pm</span>
                  <span>5pm</span>
                  <span>8pm</span>
                  <span>11pm</span>
                </div>
              </div>
            </FadeIn>

            {/* Bottom 2-column subgrid: Movement & Nutrition */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
              {/* Movement */}
              <FadeIn
                delay={0.14}
                className="bg-white rounded-[22px] p-5 border border-[#E6ECF2]/90 shadow-[0_2px_14px_rgba(13,27,42,0.03)] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(13,27,42,0.06)] transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <h3 className="text-[16px] font-medium tracking-[-0.02em] text-[#0D1B2A]">
                    Movement
                  </h3>
                  <p className="mt-1 text-[12.5px] text-[#5B6B7C]">
                    Gentle daily motion.
                  </p>
                </div>

                <div className="mt-4 rounded-[14px] border border-[#EBF0F5] p-3.5 bg-[#FCFEFF]">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[15px] font-semibold tabular-nums text-[#0D1B2A]">
                      48 min
                    </span>
                    <span className="text-[10px] font-medium text-[#16A34A] tabular-nums">
                      +14%
                    </span>
                  </div>

                  <div className="mt-3 h-[56px] flex items-end justify-between gap-1.5">
                    {[
                      { h: 28, active: false, day: 'M' },
                      { h: 36, active: false, day: 'T' },
                      { h: 42, active: false, day: 'W' },
                      { h: 32, active: false, day: 'T' },
                      { h: 52, active: true, day: 'F' },
                      { h: 48, active: true, day: 'S' },
                      { h: 40, active: true, day: 'S' },
                    ].map((bar, i) => (
                      <div
                        key={i}
                        className="flex-1 flex flex-col items-center gap-1"
                      >
                        <motion.div
                          className="w-full rounded-t-[4px] origin-bottom"
                          style={{
                            height: `${bar.h}px`,
                            backgroundColor: bar.active ? '#22C55E' : '#EDF2F7',
                          }}
                          initial={{ scaleY: 0 }}
                          whileInView={{ scaleY: 1 }}
                          viewport={{ once: true, amount: 0.4 }}
                          transition={{
                            duration: 0.55,
                            delay: 0.15 + i * 0.05,
                            ease: EASE_SMOOTH,
                          }}
                        />
                        <span className="text-[8.5px] text-[#94A3B8]">
                          {bar.day}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </FadeIn>

              {/* Nutrition */}
              <FadeIn
                delay={0.18}
                className="bg-white rounded-[22px] p-5 border border-[#E6ECF2]/90 shadow-[0_2px_14px_rgba(13,27,42,0.03)] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(13,27,42,0.06)] transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <h3 className="text-[16px] font-medium tracking-[-0.02em] text-[#0D1B2A]">
                    Nutrition
                  </h3>
                  <p className="mt-1 text-[12.5px] text-[#5B6B7C]">
                    Mindful nourishment.
                  </p>
                </div>

                <div className="mt-4 rounded-[14px] border border-[#EBF0F5] p-3.5 bg-[#FCFEFF]">
                  <div className="flex items-center justify-between text-[11px] font-medium text-[#0D1B2A] mb-2.5">
                    <span>Daily nourishment</span>
                    <span className="text-[9.5px] text-[#8A99A8]">Balanced</span>
                  </div>

                  <div className="space-y-2">
                    {[
                      { label: 'Hydration', val: '2.2L', pct: 84, color: '#22C55E' },
                      { label: 'Greens', val: '4 srv', pct: 76, color: '#38BDF8' },
                      { label: 'Protein', val: '78g', pct: 64, color: '#60A5FA' },
                      { label: 'Minerals', val: '90%', pct: 48, color: '#A78BFA' },
                    ].map((item, i) => (
                      <div key={item.label}>
                        <div className="flex justify-between text-[9px] text-[#64748B] mb-0.5">
                          <span>{item.label}</span>
                          <span className="tabular-nums font-medium text-[#0D1B2A]">
                            {item.val}
                          </span>
                        </div>
                        <div className="h-[4px] w-full rounded-full bg-[#F1F5F9] overflow-hidden">
                          <motion.div
                            className="h-full rounded-full"
                            style={{ backgroundColor: item.color }}
                            initial={{ width: 0 }}
                            whileInView={{ width: `${item.pct}%` }}
                            viewport={{ once: true, amount: 0.4 }}
                            transition={{
                              duration: 0.65,
                              delay: 0.15 + i * 0.07,
                              ease: EASE_SMOOTH,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </FadeIn>
            </div>
          </div>
        </div>

        {/* Bottom Bento Row */}
        <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Bottom-Left: Daily habits */}
          <FadeIn
            delay={0.14}
            className="lg:col-span-5 bg-white rounded-[22px] p-5 border border-[#E6ECF2]/90 shadow-[0_2px_14px_rgba(13,27,42,0.03)] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(13,27,42,0.06)] transition-all duration-300 flex flex-col justify-between"
          >
            <div className="rounded-[16px] bg-[#F8FAFC] border border-[#EDF2F7] p-3.5 overflow-hidden flex gap-3 items-stretch min-h-[154px]">
              <div className="flex-1 bg-white rounded-[12px] p-3.5 border border-[#EBF0F5] shadow-[0_2px_10px_rgba(13,27,42,0.03)] flex flex-col justify-between">
                <div className="flex items-center justify-between text-[10.5px] font-medium text-[#0D1B2A]">
                  <span>Daily Goals</span>
                  <span className="text-[9.5px] text-[#8A99A8]">On track</span>
                </div>

                <div className="mt-2.5 grid grid-cols-3 gap-2">
                  <div>
                    <div className="text-[13px] font-semibold tabular-nums text-[#0D1B2A]">
                      7,840
                    </div>
                    <div className="text-[8.5px] text-[#8A99A8]">Steps</div>
                  </div>
                  <div>
                    <div className="text-[13px] font-semibold tabular-nums text-[#0D1B2A]">
                      2.2L
                    </div>
                    <div className="text-[8.5px] text-[#8A99A8]">Water</div>
                  </div>
                  <div>
                    <div className="text-[13px] font-semibold tabular-nums text-[#0D1B2A]">
                      15m
                    </div>
                    <div className="text-[8.5px] text-[#8A99A8]">Breath</div>
                  </div>
                </div>

                <div className="mt-3">
                  <div className="h-[6px] w-full rounded-full bg-[#EEF2F6] overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-[#38BDF8]"
                      initial={{ width: 0 }}
                      whileInView={{ width: '68%' }}
                      viewport={{ once: true, amount: 0.4 }}
                      transition={{ duration: 0.7, delay: 0.2, ease: EASE_SMOOTH }}
                    />
                  </div>
                </div>
              </div>

              <div className="w-[108px] bg-white rounded-[12px] p-3.5 border border-[#EBF0F5] shadow-[0_2px_10px_rgba(13,27,42,0.03)] flex flex-col justify-between shrink-0">
                <span className="text-[10.5px] font-medium text-[#0D1B2A]">
                  Focus
                </span>
                <div>
                  <div className="text-[15px] font-semibold tabular-nums text-[#0D1B2A]">
                    45m
                  </div>
                  <div className="text-[8.5px] text-[#8A99A8] mt-0.5">
                    Deep calm
                  </div>
                </div>
                <div className="h-[6px] w-full rounded-full bg-[#EEF2F6] overflow-hidden">
                  <motion.div
                    className="h-full rounded-full bg-[#22C55E]"
                    initial={{ width: 0 }}
                    whileInView={{ width: '78%' }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 0.7, delay: 0.28, ease: EASE_SMOOTH }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-4">
              <h3 className="text-[16px] font-medium tracking-[-0.02em] text-[#0D1B2A]">
                Daily habits
              </h3>
              <p className="mt-1 text-[12.5px] text-[#5B6B7C]">
                Build gentle consistency around hydration, steps, and mindful
                breaks.
              </p>
            </div>
          </FadeIn>

          {/* Bottom-Right: Energy & focus */}
          <FadeIn
            delay={0.2}
            className="lg:col-span-7 bg-white rounded-[22px] p-5 border border-[#E6ECF2]/90 shadow-[0_2px_14px_rgba(13,27,42,0.03)] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(13,27,42,0.06)] transition-all duration-300 flex flex-col justify-between"
          >
            <div className="relative h-[168px] rounded-[16px] overflow-hidden bg-[#E5E7EA]">
              <img
                src="/images/bento-runner.png"
                alt="Woman in lime-green activewear jogging against minimalist light backdrop"
                className="w-full h-full object-cover object-right"
              />

              {/* Left floating workout card */}
              <motion.div
                initial={{ opacity: 0, x: -12 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.5, delay: 0.22, ease: EASE_SMOOTH }}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 bg-white rounded-[14px] p-3.5 shadow-[0_8px_24px_rgba(13,27,42,0.1)] flex items-center gap-4 min-w-[205px]"
              >
                <div>
                  <div className="text-[10.5px] font-medium text-[#5B6B7C]">
                    Morning Run
                  </div>
                  <div className="mt-1 text-[16px] font-semibold tabular-nums text-[#0D1B2A]">
                    32 min
                  </div>
                  <div className="mt-0.5 text-[9.5px] text-[#8A99A8] tabular-nums">
                    4.8 km · Steady
                  </div>
                </div>

                <div className="relative w-[42px] h-[42px] shrink-0 flex items-center justify-center">
                  <svg
                    viewBox="0 0 48 48"
                    className="w-full h-full -rotate-90"
                    aria-hidden="true"
                  >
                    <circle
                      cx="24"
                      cy="24"
                      r="18"
                      fill="none"
                      stroke="#EEF2F6"
                      strokeWidth="4.5"
                    />
                    <motion.circle
                      cx="24"
                      cy="24"
                      r="18"
                      fill="none"
                      stroke="#22C55E"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeDasharray={RUN_CIRCUMFERENCE}
                      initial={{ strokeDashoffset: RUN_CIRCUMFERENCE }}
                      whileInView={{
                        strokeDashoffset: RUN_CIRCUMFERENCE * (1 - 0.74),
                      }}
                      viewport={{ once: true, amount: 0.4 }}
                      transition={{
                        duration: 0.9,
                        delay: 0.3,
                        ease: EASE_SMOOTH,
                      }}
                    />
                  </svg>
                </div>
              </motion.div>
            </div>

            <div className="mt-4">
              <h3 className="text-[16px] font-medium tracking-[-0.02em] text-[#0D1B2A]">
                Energy &amp; focus
              </h3>
              <p className="mt-1 text-[12.5px] text-[#5B6B7C]">
                Pair physical activity with steady mental clarity throughout the
                day.
              </p>
            </div>
          </FadeIn>
        </div>
      </div>
    </section>
  );
}
