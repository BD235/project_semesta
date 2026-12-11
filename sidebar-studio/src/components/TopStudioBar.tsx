import React from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useSidebarConfig } from '../context/SidebarConfigContext';
import { SIDEBAR_META_MAP } from '../sidebars';

export const TopStudioBar: React.FC = () => {
  const {
    config,
    viewMode,
    customizerOpen,
    setViewMode,
    setCustomizerOpen,
  } = useSidebarConfig();

  const meta = SIDEBAR_META_MAP[config.variant];

  return (
    <header className="h-[52px] shrink-0 bg-white border-b border-zinc-200 px-5 flex items-center justify-between gap-4 z-30">
      {/* Left: Minimal Brand & Active Folder Indicator */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-6 h-6 rounded-md bg-zinc-900 text-white flex items-center justify-center text-[11px] font-bold tracking-tight shrink-0">
          S
        </div>
        <div className="flex items-baseline gap-2 min-w-0">
          <span className="text-[13px] font-semibold text-zinc-900 whitespace-nowrap">
            Sidebar Studio
          </span>
          <span className="text-[11.5px] font-mono text-zinc-400 truncate">
            {meta.folderName}
          </span>
        </div>
      </div>

      {/* Center: Clean 2-Mode Switch */}
      <nav
        aria-label="View mode"
        className="inline-flex items-center bg-zinc-100 p-0.5 rounded-lg border border-zinc-200/80"
      >
        <button
          type="button"
          onClick={() => setViewMode('showcase')}
          className={`px-3.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
            viewMode === 'showcase'
              ? 'bg-white text-zinc-900 shadow-2xs font-semibold'
              : 'text-zinc-500 hover:text-zinc-900'
          }`}
        >
          Showcase
        </button>
        <button
          type="button"
          onClick={() => setViewMode('gallery')}
          className={`px-3.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
            viewMode === 'gallery'
              ? 'bg-white text-zinc-900 shadow-2xs font-semibold'
              : 'text-zinc-500 hover:text-zinc-900'
          }`}
        >
          Gallery (4)
        </button>
      </nav>

      {/* Right: Single Primary Settings Control */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={() => setCustomizerOpen(!customizerOpen)}
          className={`h-8 px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
            customizerOpen
              ? 'bg-zinc-100 text-zinc-900 border border-zinc-300'
              : 'bg-zinc-900 text-white hover:bg-zinc-800 border border-transparent'
          }`}
        >
          <SlidersHorizontal size={13} />
          <span>Pengaturan</span>
        </button>
      </div>
    </header>
  );
};
