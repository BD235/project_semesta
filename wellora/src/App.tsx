import { MotionConfig } from 'framer-motion';
import { BentoFeaturesSection } from './components/BentoFeaturesSection';
import { BottomCtaAndFooter } from './components/BottomCtaAndFooter';
import { FaqSection } from './components/FaqSection';
import { HeroSection } from './components/HeroSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { IntroSection } from './components/IntroSection';
import { JournalSection } from './components/JournalSection';
import { PricingSection } from './components/PricingSection';
import { SmallChangesSection } from './components/SmallChangesSection';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-white text-[#0D1B2A]">
        <main>
          <HeroSection />
          <IntroSection />
          <HowItWorksSection />
          <SmallChangesSection />
          <BentoFeaturesSection />
          <PricingSection />
          <JournalSection />
          <FaqSection />
        </main>
        <BottomCtaAndFooter />
      </div>
    </MotionConfig>
  );
}

export default App;
