import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  CustomizerTabId,
  SidebarColors,
  SidebarConfig,
  SidebarModulesConfig,
  SidebarVariantId,
} from '../types/sidebar';
import {
  createDefaultConfigForVariant,
  resolveSidebarColors,
  SIDEBAR_META_MAP,
} from '../sidebars';

export type StudioViewMode = 'showcase' | 'gallery';

interface SidebarConfigContextValue {
  config: SidebarConfig;
  resolvedColors: SidebarColors;
  activeItemId: string;
  expandedGroupIds: string[];
  searchQuery: string;
  viewMode: StudioViewMode;
  customizerOpen: boolean;
  customizerTab: CustomizerTabId;
  toastMessage: string | null;
  setViewMode: (mode: StudioViewMode) => void;
  setCustomizerOpen: (open: boolean) => void;
  openCustomizerAtTab: (tab: CustomizerTabId) => void;
  setActiveItemId: (id: string) => void;
  toggleGroupExpanded: (id: string) => void;
  setSearchQuery: (q: string) => void;
  selectVariant: (variant: SidebarVariantId, preserveCustomStyle?: boolean) => void;
  updateConfig: <K extends keyof SidebarConfig>(key: K, value: SidebarConfig[K]) => void;
  updateModules: (patch: Partial<SidebarModulesConfig>) => void;
  updateCustomColor: (key: keyof SidebarColors, value: string) => void;
  applyColorPalette: (presetId: string, colors: SidebarColors) => void;
  toggleDarkMode: () => void;
  resetToOriginal: () => void;
  triggerToast: (msg: string) => void;
}

const STORAGE_KEY = 'sidebar-studio-config-v1';

const SidebarConfigContext = createContext<SidebarConfigContextValue | null>(null);

function loadInitialConfig(): SidebarConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SidebarConfig>;
      if (parsed.variant && SIDEBAR_META_MAP[parsed.variant]) {
        const base = createDefaultConfigForVariant(parsed.variant);
        return {
          ...base,
          ...parsed,
          customColors: { ...base.customColors, ...(parsed.customColors ?? {}) },
          modules: { ...base.modules, ...(parsed.modules ?? {}) },
        };
      }
    }
  } catch {
    // ignore corrupted storage
  }
  return createDefaultConfigForVariant('pointsale');
}

export const SidebarConfigProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [config, setConfig] = useState<SidebarConfig>(loadInitialConfig);
  const [activeItemId, setActiveItemId] = useState<string>('dashboard');
  const [expandedGroupIds, setExpandedGroupIds] = useState<string[]>(['finance']);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<StudioViewMode>('showcase');
  const [customizerOpen, setCustomizerOpen] = useState<boolean>(false);
  const [customizerTab, setCustomizerTab] = useState<CustomizerTabId>('design');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // ignore storage quota errors
    }
  }, [config]);

  const triggerToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2400);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const resolvedColors = resolveSidebarColors(config.variant, config);

  const selectVariant = useCallback(
    (variant: SidebarVariantId, preserveCustomStyle = true) => {
      setConfig((prev) => {
        const meta = SIDEBAR_META_MAP[variant];
        const baseTokens =
          meta.defaultMode === 'dark' ? meta.darkTokens : meta.lightTokens;

        if (!preserveCustomStyle) {
          return createDefaultConfigForVariant(variant);
        }

        return {
          ...prev,
          variant,
          brandName: meta.defaultBrandName,
          brandSubtitle: meta.defaultBrandSubtitle,
          width: meta.defaultWidth,
          collapsedWidth: meta.defaultCollapsedWidth,
          outerRadius: meta.defaultOuterRadius,
          itemRadius: meta.defaultItemRadius,
          shadow: meta.defaultShadow,
          placement: meta.defaultPlacement,
          customColors:
            prev.colorMode === 'custom' ? prev.customColors : { ...baseTokens },
        };
      });
    },
    []
  );

  const updateConfig = useCallback(
    <K extends keyof SidebarConfig>(key: K, value: SidebarConfig[K]) => {
      setConfig((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const updateModules = useCallback((patch: Partial<SidebarModulesConfig>) => {
    setConfig((prev) => ({
      ...prev,
      modules: { ...prev.modules, ...patch },
    }));
  }, []);

  const updateCustomColor = useCallback(
    (key: keyof SidebarColors, value: string) => {
      setConfig((prev) => {
        const currentResolved = resolveSidebarColors(prev.variant, prev);
        return {
          ...prev,
          colorMode: 'custom',
          colorPresetId: 'custom',
          customColors: {
            ...currentResolved,
            ...prev.customColors,
            [key]: value,
          },
        };
      });
    },
    []
  );

  const applyColorPalette = useCallback(
    (presetId: string, colors: SidebarColors) => {
      setConfig((prev) => ({
        ...prev,
        colorMode: 'custom',
        colorPresetId: presetId,
        customColors: { ...colors },
      }));
    },
    []
  );

  const toggleDarkMode = useCallback(() => {
    setConfig((prev) => {
      const meta = SIDEBAR_META_MAP[prev.variant];
      const currentlyDark =
        prev.colorMode === 'dark' ||
        (prev.colorMode === 'preset' && meta.defaultMode === 'dark');

      return {
        ...prev,
        colorMode: currentlyDark ? 'light' : 'dark',
        colorPresetId: currentlyDark ? 'light' : 'dark',
      };
    });
  }, []);

  const resetToOriginal = useCallback(() => {
    setConfig((prev) => createDefaultConfigForVariant(prev.variant));
    setSearchQuery('');
    triggerToast('Reset ke desain 1:1 original');
  }, [triggerToast]);

  const toggleGroupExpanded = useCallback((id: string) => {
    setExpandedGroupIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const openCustomizerAtTab = useCallback((tab: CustomizerTabId) => {
    setCustomizerTab(tab);
    setCustomizerOpen(true);
  }, []);

  return (
    <SidebarConfigContext.Provider
      value={{
        config,
        resolvedColors,
        activeItemId,
        expandedGroupIds,
        searchQuery,
        viewMode,
        customizerOpen,
        customizerTab,
        toastMessage,
        setViewMode,
        setCustomizerOpen,
        openCustomizerAtTab,
        setActiveItemId,
        toggleGroupExpanded,
        setSearchQuery,
        selectVariant,
        updateConfig,
        updateModules,
        updateCustomColor,
        applyColorPalette,
        toggleDarkMode,
        resetToOriginal,
        triggerToast,
      }}
    >
      {children}
    </SidebarConfigContext.Provider>
  );
};

export function useSidebarConfig(): SidebarConfigContextValue {
  const ctx = useContext(SidebarConfigContext);
  if (!ctx) {
    throw new Error('useSidebarConfig must be used inside SidebarConfigProvider');
  }
  return ctx;
}
