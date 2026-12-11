import { motion } from 'framer-motion';
import { EASE_SMOOTH } from './motionConstants';

export function Navbar() {
  return (
    <motion.header
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: EASE_SMOOTH }}
      className="relative z-20 max-w-[1160px] mx-auto px-6 h-[72px] flex items-center justify-between"
    >
      <a
        href="#"
        className="text-[17px] font-semibold tracking-[-0.03em] text-[#0D1B2A] hover:opacity-80 transition-opacity"
      >
        Wellora
      </a>

      <nav className="hidden md:flex items-center gap-8 text-[13px] font-medium text-[#334155]">
        <a href="#features" className="hover:text-[#0D1B2A] transition-colors">
          Features
        </a>
        <a href="#pricing" className="hover:text-[#0D1B2A] transition-colors">
          Pricing
        </a>
        <a href="#journal" className="hover:text-[#0D1B2A] transition-colors">
          Journal
        </a>
        <a href="#faq" className="hover:text-[#0D1B2A] transition-colors">
          FAQ
        </a>
      </nav>

      <a
        href="#pricing"
        className="inline-flex items-center justify-center rounded-full bg-[#0D1F30] hover:bg-[#163047] active:scale-[0.98] text-white text-[12.5px] font-medium px-4 py-2 transition-all shadow-[0_2px_10px_rgba(13,31,48,0.16)]"
      >
        Start free trial
      </a>
    </motion.header>
  );
}
