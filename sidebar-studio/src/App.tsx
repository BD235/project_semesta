import React from 'react';
import {
  SidebarConfigProvider,
  useSidebarConfig,
} from './context/SidebarConfigContext';
import { SIDEBAR_COMPONENTS } from './sidebars';
import { TopStudioBar } from './components/TopStudioBar';
import { DashboardCanvas } from './components/DashboardCanvas';
import { GalleryShowcase } from './components/GalleryShowcase';
import { CustomizerDrawer } from './components/CustomizerDrawer';

function isColorDark(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 < 128;
}

const StudioShell: React.FC = () => {
  const {
    config,
    resolvedColors,
    activeItemId,
    expandedGroupIds,
    searchQuery,
    viewMode,
    toastMessage,
    setActiveItemId,
    toggleGroupExpanded,
    updateConfig,
    setSearchQuery,
    toggleDarkMode,
    openCustomizerAtTab,
    triggerToast,
  } = useSidebarConfig();

  const ActiveSidebar = SIDEBAR_COMPONENTS[config.variant];
  const darkWorkspace = isColorDark(resolvedColors.bg);

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#F4F4F5]">
      <TopStudioBar />

      <div className="flex-1 min-h-0 flex overflow-hidden">
        {viewMode === 'gallery' ? (
          <GalleryShowcase />
        ) : (
          <div
            className="flex-1 min-w-0 flex overflow-hidden transition-colors duration-200"
            style={{
              backgroundColor: darkWorkspace ? '#0E0E10' : '#F4F4F5',
            }}
          >
            {/* Active Modular Sidebar */}
            <div
              className={`shrink-0 h-full flex ${
                config.placement === 'floating' ? 'py-4 pl-4 pr-1' : 'p-0'
              }`}
              style={{ overflow: 'visible', zIndex: 20 }}
            >
              <ActiveSidebar
                config={config}
                resolvedColors={resolvedColors}
                activeItemId={activeItemId}
                expandedGroupIds={expandedGroupIds}
                searchQuery={searchQuery}
                onSelectItem={setActiveItemId}
                onToggleGroup={toggleGroupExpanded}
                onToggleCollapse={() =>
                  updateConfig('collapsed', !config.collapsed)
                }
                onSearchChange={setSearchQuery}
                onToggleDarkMode={toggleDarkMode}
                onOpenCustomizerTab={openCustomizerAtTab}
                onQuickAction={(msg) => triggerToast(msg)}
              />
            </div>

            {/* Live Reactive Desktop Dashboard */}
            <DashboardCanvas />
          </div>
        )}

        {/* Right Customizer Panel */}
        <CustomizerDrawer />
      </div>

      {/* Live Feedback Toast */}
      {toastMessage && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-semibold shadow-xl border border-white/10">
          {toastMessage}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <SidebarConfigProvider>
      <StudioShell />
    </SidebarConfigProvider>
  );
}
