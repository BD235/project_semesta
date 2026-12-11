import React, { useState } from 'react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useSidebarConfig } from '../context/SidebarConfigContext';
import {
  SIDEBAR_VARIANTS,
  SIDEBAR_COMPONENTS,
  createDefaultConfigForVariant,
  resolveSidebarColors,
} from '../sidebars';
import { SidebarVariantId } from '../types/sidebar';

export const GalleryShowcase: React.FC = () => {
  const {
    config,
    activeItemId,
    expandedGroupIds,
    searchQuery,
    setActiveItemId,
    toggleGroupExpanded,
    setSearchQuery,
    selectVariant,
    setViewMode,
    openCustomizerAtTab,
    triggerToast,
  } = useSidebarConfig();

  const [galleryCollapsed, setGalleryCollapsed] = useState(false);
  const [applyGlobalCustom, setApplyGlobalCustom] = useState(false);
  const [perCardDark, setPerCardDark] = useState<Record<SidebarVariantId, boolean>>({
    pointsale: false,
    streamline: false,
    'orbit-tree': false,
    'untitled-obsidian': true,
  });

  return (
    <div className="flex-1 h-full overflow-y-auto studio-scroll px-7 py-6 bg-[#F4F4F5]">
      <div className="max-w-[1460px] mx-auto space-y-5">
        {/* Quiet Studio Header Row */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-semibold text-zinc-900 tracking-tight">
              4 Desain Sidebar
            </h1>
            <p className="text-xs text-zinc-500 mt-0.5">
              Terpisah dalam 4 folder modular · menu seragam di seluruh varian
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setGalleryCollapsed((v) => !v)}
              className="h-8 px-3 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {galleryCollapsed ? (
                <PanelLeftOpen size={13.5} />
              ) : (
                <PanelLeftClose size={13.5} />
              )}
              <span>{galleryCollapsed ? 'Expand Semua' : 'Rail Semua'}</span>
            </button>

            <button
              type="button"
              onClick={() => setApplyGlobalCustom((v) => !v)}
              className={`h-8 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                applyGlobalCustom
                  ? 'bg-zinc-900 border-zinc-900 text-white'
                  : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
              }`}
            >
              {applyGlobalCustom ? 'Style Custom Aktif' : 'Preset 1:1 Asli'}
            </button>
          </div>
        </div>

        {/* 4 Sidebars Comparison Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-4 gap-5 items-start">
          {SIDEBAR_VARIANTS.map((meta, idx) => {
            const Comp = SIDEBAR_COMPONENTS[meta.id];
            const isSelected = config.variant === meta.id;

            const baseDefault = createDefaultConfigForVariant(meta.id);
            const cardConfig = applyGlobalCustom
              ? {
                  ...config,
                  variant: meta.id,
                  brandName: meta.defaultBrandName,
                  brandSubtitle: meta.defaultBrandSubtitle,
                  width: meta.defaultWidth,
                  collapsedWidth: meta.defaultCollapsedWidth,
                  collapsed: galleryCollapsed,
                }
              : {
                  ...baseDefault,
                  collapsed: galleryCollapsed,
                  colorMode: perCardDark[meta.id]
                    ? ('dark' as const)
                    : ('light' as const),
                };

            const cardColors = resolveSidebarColors(meta.id, cardConfig);
            const darkStage =
              meta.id === 'untitled-obsidian' ||
              (meta.id === 'streamline' && perCardDark[meta.id]);

            return (
              <div
                key={meta.id}
                className={`rounded-2xl border bg-white flex flex-col transition-colors ${
                  isSelected ? 'border-zinc-900' : 'border-zinc-200'
                }`}
              >
                {/* Card Header */}
                <div className="px-4 py-3 border-b border-zinc-100 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-mono text-zinc-400">
                        0{idx + 1}
                      </span>
                      <span className="text-[13px] font-semibold text-zinc-900 truncate">
                        {meta.name}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-zinc-400 truncate">
                      {meta.folderName}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      selectVariant(meta.id, applyGlobalCustom);
                      setViewMode('showcase');
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11.5px] font-medium shrink-0 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-zinc-900 text-white'
                        : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                    }`}
                  >
                    {isSelected ? 'Aktif' : 'Buka'}
                  </button>
                </div>

                {/* Live Interactive Sidebar Stage */}
                <div
                  className="p-5 flex justify-center items-start rounded-b-2xl overflow-visible min-h-[650px]"
                  style={{
                    backgroundColor: darkStage ? '#1E1E22' : '#E4E4E7',
                  }}
                >
                  <div className="h-[610px] flex justify-center">
                    <Comp
                      config={cardConfig}
                      resolvedColors={cardColors}
                      activeItemId={activeItemId}
                      expandedGroupIds={expandedGroupIds}
                      searchQuery={searchQuery}
                      onSelectItem={setActiveItemId}
                      onToggleGroup={toggleGroupExpanded}
                      onToggleCollapse={() => setGalleryCollapsed((v) => !v)}
                      onSearchChange={setSearchQuery}
                      onToggleDarkMode={() =>
                        setPerCardDark((prev) => ({
                          ...prev,
                          [meta.id]: !prev[meta.id],
                        }))
                      }
                      onOpenCustomizerTab={(tab) => {
                        selectVariant(meta.id);
                        openCustomizerAtTab(tab);
                      }}
                      onQuickAction={(msg) => triggerToast(msg)}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
