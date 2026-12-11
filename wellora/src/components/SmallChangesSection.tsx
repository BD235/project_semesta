import { motion } from 'framer-motion';
import { EASE_SMOOTH } from './motionConstants';
import {
  FadeIn,
  StaggerGroup,
  StaggerItem,
} from './MotionPrimitives';
import { SectionEyebrow } from './SectionEyebrow';

export function SmallChangesSection() {
  return (
    <section id="results" className="bg-[#F2F5F8] py-16 md:py-20 px-6">
      <div className="max-w-[1100px] mx-auto">
        <FadeIn className="text-center">
          <SectionEyebrow label="REAL RESULTS" />
          <h2 className="mt-3.5 text-[30px] sm:text-[36px] md:text-[40px] font-medium tracking-[-0.03em] leading-[1.12] text-[#0D1B2A]">
            Small changes. Real progress.
          </h2>
          <p className="mt-3 max-w-[470px] mx-auto text-[14px] leading-[1.55] text-[#5B6B7C]">
            Clear visual check-ins help you understand what fuels your energy
            and where gentle rest makes the biggest difference.
          </p>
        </FadeIn>

        <StaggerGroup className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Card 1: Mint-sage well + Daily Breakdown */}
          <StaggerItem className="flex">
            <article className="w-full bg-white rounded-[22px] p-3.5 border border-[#E6ECF2]/90 shadow-[0_2px_14px_rgba(13,27,42,0.03)] hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(13,27,42,0.06)] transition-all duration-300 flex flex-col">
              <div
                className="rounded-[16px] p-4 flex items-center justify-center min-h-[215px]"
                style={{
                  background:
                    'linear-gradient(145deg, #E8F6EE 0%, #F4FBF7 48%, #DDF1E6 100%)',
                }}
              >
                <div className="w-full bg-white rounded-[14px] p-3.5 shadow-[0_6px_20px_rgba(13,27,42,0.06)] border border-white/80">
                  <div className="flex items-center justify-between text-[11px] font-medium text-[#0D1B2A]">
                    <span>Daily Breakdown</span>
                    <span className="text-[#94A3B8] text-[10px]">Today</span>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2 text-left">
                    <div>
                      <div className="text-[15px] font-semibold tabular-nums text-[#0D1B2A]">
                        84
                      </div>
                      <div className="text-[9.5px] text-[#8A99A8]">Readiness</div>
                    </div>
                    <div>
                      <div className="text-[15px] font-semibold tabular-nums text-[#0D1B2A]">
                        6h 42m
                      </div>
                      <div className="text-[9.5px] text-[#8A99A8]">Rested</div>
                    </div>
                    <div>
                      <div className="text-[15px] font-semibold tabular-nums text-[#0D1B2A]">
                        92%
                      </div>
                      <div className="text-[9.5px] text-[#8A99A8]">Hydration</div>
                    </div>
                  </div>

                  <div className="mt-3.5 space-y-2.5">
                    {[
                      { label: 'Focus', pct: 88, color: '#F5B984' },
                      { label: 'Calm', pct: 24, color: '#38BDF8' },
                      { label: 'Movement', pct: 68, color: '#5BA4E6' },
                      { label: 'Recovery', pct: 76, color: '#A78BFA' },
                    ].map((bar, idx) => (
                      <div key={bar.label}>
                        <div className="flex justify-between text-[9.5px] text-[#64748B] mb-1">
                          <span>{bar.label}</span>
                          <span className="tabular-nums font-medium text-[#0D1B2A]">
                            {bar.pct}%
                          </span>
                        </div>
                        <div className="h-[5px] w-full rounded-full bg-[#F1F5F9] overflow-hidden">
                          <motion.div
                            className="h-full rounded-full"
                            style={{ backgroundColor: bar.color }}
                            initial={{ width: 0 }}
                            whileInView={{ width: `${bar.pct}%` }}
                            viewport={{ once: true, amount: 0.4 }}
                            transition={{
                              duration: 0.7,
                              delay: 0.15 + idx * 0.08,
                              ease: EASE_SMOOTH,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="px-2 pt-4 pb-1.5">
                <h3 className="text-[16px] font-medium tracking-[-0.02em] text-[#0D1B2A]">
                  Unified daily overview
                </h3>
                <p className="mt-1.5 text-[12.5px] leading-[1.55] text-[#5B6B7C]">
                  See sleep, movement, and calm check-ins together in one clear
                  daily snapshot.
                </p>
              </div>
            </article>
          </StaggerItem>

          {/* Card 2: Peach well + Energy Trend */}
          <StaggerItem className="flex">
            <article className="w-full bg-white rounded-[22px] p-3.5 border border-[#E6ECF2]/90 shadow-[0_2px_14px_rgba(13,27,42,0.03)] hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(13,27,42,0.06)] transition-all duration-300 flex flex-col">
              <div
                className="rounded-[16px] p-4 flex items-center justify-center min-h-[215px]"
                style={{
                  background:
                    'linear-gradient(145deg, #FCEEE3 0%, #FEF7F1 48%, #FADFD0 100%)',
                }}
              >
                <div className="w-full bg-white rounded-[14px] p-3.5 shadow-[0_6px_20px_rgba(13,27,42,0.06)] border border-white/80">
                  <div className="flex items-center justify-between text-[11px] font-medium text-[#0D1B2A]">
                    <span>Energy Trend</span>
                    <span className="text-[#94A3B8] text-[10px]">7 days</span>
                  </div>

                  <div className="mt-2.5 flex items-baseline justify-between">
                    <div>
                      <span className="text-[16px] font-semibold tabular-nums text-[#0D1B2A]">
                        86
                      </span>
                      <span className="ml-1.5 text-[10px] font-medium text-[#16A34A] tabular-nums">
                        +12%
                      </span>
                    </div>
                    <span className="text-[10.5px] font-medium text-[#5B6B7C]">
                      Steady
                    </span>
                  </div>

                  <div className="mt-2.5">
                    <svg
                      viewBox="0 0 220 62"
                      className="w-full h-[54px] overflow-visible"
                      aria-hidden="true"
                    >
                      <line
                        x1="0"
                        y1="14"
                        x2="220"
                        y2="14"
                        stroke="#F1F5F9"
                        strokeWidth="1"
                      />
                      <line
                        x1="0"
                        y1="34"
                        x2="220"
                        y2="34"
                        stroke="#F1F5F9"
                        strokeWidth="1"
                      />
                      <line
                        x1="0"
                        y1="54"
                        x2="220"
                        y2="54"
                        stroke="#F1F5F9"
                        strokeWidth="1"
                      />
                      <motion.path
                        d="M 4 46 C 34 45, 52 38, 78 30 C 102 22, 126 36, 152 32 C 176 28, 196 16, 216 12"
                        fill="none"
                        stroke="#5BA4E6"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        initial={{ pathLength: 0 }}
                        whileInView={{ pathLength: 1 }}
                        viewport={{ once: true, amount: 0.4 }}
                        transition={{ duration: 0.95, delay: 0.2, ease: EASE_SMOOTH }}
                      />
                      <motion.circle
                        cx="216"
                        cy="12"
                        r="3"
                        fill="#5BA4E6"
                        initial={{ scale: 0, opacity: 0 }}
                        whileInView={{ scale: 1, opacity: 1 }}
                        viewport={{ once: true, amount: 0.4 }}
                        transition={{ duration: 0.3, delay: 0.85 }}
                      />
                    </svg>
                    <div className="flex justify-between text-[8.5px] text-[#94A3B8] mt-1">
                      <span>Mon</span>
                      <span>Tue</span>
                      <span>Wed</span>
                      <span>Thu</span>
                      <span>Fri</span>
                      <span>Sat</span>
                      <span>Sun</span>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[#F1F5F9] flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-medium text-[#0D1B2A]">
                        Recovery status
                      </div>
                      <div className="text-[9px] text-[#8A99A8]">
                        Balanced pace
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-[#16A34A] text-white text-[9px] font-medium">
                      Optimal
                    </span>
                  </div>
                </div>
              </div>

              <div className="px-2 pt-4 pb-1.5">
                <h3 className="text-[16px] font-medium tracking-[-0.02em] text-[#0D1B2A]">
                  Calm trend tracking
                </h3>
                <p className="mt-1.5 text-[12.5px] leading-[1.55] text-[#5B6B7C]">
                  Spot subtle shifts across your week without noisy charts or
                  overwhelming metrics.
                </p>
              </div>
            </article>
          </StaggerItem>

          {/* Card 3: Sky-blue well + Rhythm & Balance */}
          <StaggerItem className="flex">
            <article className="w-full bg-white rounded-[22px] p-3.5 border border-[#E6ECF2]/90 shadow-[0_2px_14px_rgba(13,27,42,0.03)] hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(13,27,42,0.06)] transition-all duration-300 flex flex-col">
              <div
                className="rounded-[16px] p-4 flex items-center justify-center min-h-[215px]"
                style={{
                  background:
                    'linear-gradient(145deg, #E2F1FD 0%, #F2F9FE 48%, #D2E9FC 100%)',
                }}
              >
                <div className="w-full bg-white rounded-[14px] p-3.5 shadow-[0_6px_20px_rgba(13,27,42,0.06)] border border-white/80">
                  <div className="flex items-center justify-between text-[11px] font-medium text-[#0D1B2A]">
                    <span>Rhythm &amp; Balance</span>
                    <span className="text-[11px] font-semibold tabular-nums">
                      91%
                    </span>
                  </div>

                  <div className="mt-1.5 flex items-center gap-3 text-[9px] text-[#64748B]">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#F0B084]" />
                      Focus
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#5BA4E6]" />
                      Rest
                    </span>
                  </div>

                  <div className="mt-2">
                    <svg
                      viewBox="0 0 220 72"
                      className="w-full h-[64px] overflow-visible"
                      aria-hidden="true"
                    >
                      <line
                        x1="0"
                        y1="36"
                        x2="220"
                        y2="36"
                        stroke="#F1F5F9"
                        strokeWidth="1"
                      />
                      <motion.path
                        d="M 4 36 C 28 36, 46 12, 74 12 C 102 12, 114 48, 138 48 C 162 48, 174 22, 196 22 C 206 22, 212 30, 216 36"
                        fill="none"
                        stroke="#F0B084"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        initial={{ pathLength: 0 }}
                        whileInView={{ pathLength: 1 }}
                        viewport={{ once: true, amount: 0.4 }}
                        transition={{ duration: 1.0, delay: 0.2, ease: EASE_SMOOTH }}
                      />
                      <motion.path
                        d="M 4 36 C 28 36, 46 60, 74 60 C 102 60, 114 24, 138 24 C 162 24, 174 50, 196 50 C 206 50, 212 42, 216 36"
                        fill="none"
                        stroke="#5BA4E6"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        initial={{ pathLength: 0 }}
                        whileInView={{ pathLength: 1 }}
                        viewport={{ once: true, amount: 0.4 }}
                        transition={{ duration: 1.0, delay: 0.32, ease: EASE_SMOOTH }}
                      />
                    </svg>
                  </div>

                  <div className="mt-2 pt-2.5 border-t border-[#F1F5F9] grid grid-cols-3 gap-2">
                    <div>
                      <div className="text-[12px] font-semibold tabular-nums text-[#0D1B2A]">
                        7.8h
                      </div>
                      <div className="text-[8.5px] text-[#8A99A8]">Avg sleep</div>
                    </div>
                    <div>
                      <div className="text-[12px] font-semibold tabular-nums text-[#0D1B2A]">
                        42m
                      </div>
                      <div className="text-[8.5px] text-[#8A99A8]">Active</div>
                    </div>
                    <div>
                      <div className="text-[12px] font-semibold tabular-nums text-[#0D1B2A]">
                        94%
                      </div>
                      <div className="text-[8.5px] text-[#8A99A8]">Calm</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-2 pt-4 pb-1.5">
                <h3 className="text-[16px] font-medium tracking-[-0.02em] text-[#0D1B2A]">
                  Adaptive guidance
                </h3>
                <p className="mt-1.5 text-[12.5px] leading-[1.55] text-[#5B6B7C]">
                  Receive practical suggestions shaped by your recent sleep,
                  focus, and recovery rhythms.
                </p>
              </div>
            </article>
          </StaggerItem>
        </StaggerGroup>
      </div>
    </section>
  );
}
