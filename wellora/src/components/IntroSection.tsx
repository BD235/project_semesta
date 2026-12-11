import { FadeIn } from './MotionPrimitives';
import { SectionEyebrow } from './SectionEyebrow';

export function IntroSection() {
  return (
    <section className="bg-white pt-2 pb-20 md:pb-24 px-6 text-center">
      <div className="max-w-[740px] mx-auto">
        <FadeIn>
          <SectionEyebrow label="OUR APPROACH" />
        </FadeIn>
        <FadeIn delay={0.06}>
          <h2 className="mt-4 text-[30px] sm:text-[36px] md:text-[40px] font-medium tracking-[-0.03em] leading-[1.12] text-[#0D1B2A]">
            Wellness shouldn&apos;t feel like
            <br />
            another thing to keep up with.
          </h2>
        </FadeIn>
        <FadeIn delay={0.12}>
          <p className="mt-4 max-w-[460px] mx-auto text-[14px] leading-[1.6] text-[#5B6B7C]">
            Wellora brings gentle structure to your everyday health, helping you
            build energy, rest deeper, and feel steady over time.
          </p>
        </FadeIn>
      </div>
    </section>
  );
}
