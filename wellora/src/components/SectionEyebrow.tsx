interface SectionEyebrowProps {
  label: string;
  align?: 'center' | 'left';
}

export function SectionEyebrow({ label, align = 'center' }: SectionEyebrowProps) {
  return (
    <div
      className={`inline-flex items-center gap-2 text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#64748B] ${
        align === 'center' ? 'justify-center' : 'justify-start'
      }`}
    >
      <span className="text-[#94A3B8] font-normal select-none">[</span>
      <span>{label}</span>
      <span className="text-[#94A3B8] font-normal select-none">]</span>
    </div>
  );
}
