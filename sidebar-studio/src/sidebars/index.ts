import React from 'react';
import {
  SidebarColors,
  SidebarComponentProps,
  SidebarConfig,
  SidebarVariantId,
  SidebarVariantMeta,
} from '../types/sidebar';
import { PointsaleSidebar, POINTSALE_META } from './pointsale';
import { StreamlineSidebar, STREAMLINE_META } from './streamline';
import { OrbitTreeSidebar, ORBIT_TREE_META } from './orbit-tree';
import {
  UntitledObsidianSidebar,
  UNTITLED_OBSIDIAN_META,
} from './untitled-obsidian';

export const SIDEBAR_VARIANTS: SidebarVariantMeta[] = [
  POINTSALE_META,
  STREAMLINE_META,
  ORBIT_TREE_META,
  UNTITLED_OBSIDIAN_META,
];

export const SIDEBAR_META_MAP: Record<SidebarVariantId, SidebarVariantMeta> = {
  pointsale: POINTSALE_META,
  streamline: STREAMLINE_META,
  'orbit-tree': ORBIT_TREE_META,
  'untitled-obsidian': UNTITLED_OBSIDIAN_META,
};

export const SIDEBAR_COMPONENTS: Record<
  SidebarVariantId,
  React.FC<SidebarComponentProps>
> = {
  pointsale: PointsaleSidebar,
  streamline: StreamlineSidebar,
  'orbit-tree': OrbitTreeSidebar,
  'untitled-obsidian': UntitledObsidianSidebar,
};

export function resolveSidebarColors(
  variant: SidebarVariantId,
  config: Pick<SidebarConfig, 'colorMode' | 'customColors'>
): SidebarColors {
  const meta = SIDEBAR_META_MAP[variant];
  if (config.colorMode === 'custom') {
    return config.customColors;
  }
  if (config.colorMode === 'light') {
    return meta.lightTokens;
  }
  if (config.colorMode === 'dark') {
    return meta.darkTokens;
  }
  return meta.defaultMode === 'dark' ? meta.darkTokens : meta.lightTokens;
}

export function createDefaultConfigForVariant(
  variant: SidebarVariantId
): SidebarConfig {
  const meta = SIDEBAR_META_MAP[variant];
  const baseTokens =
    meta.defaultMode === 'dark' ? meta.darkTokens : meta.lightTokens;

  return {
    variant,
    collapsed: false,
    brandName: meta.defaultBrandName,
    brandSubtitle: meta.defaultBrandSubtitle,
    iconPack: 'lucide',
    iconSize: 18,
    iconStroke: 1.75,
    fontFamily: 'Inter',
    fontSize: 14,
    fontWeight: 500,
    letterSpacing: -0.01,
    colorMode: 'preset',
    colorPresetId: 'original',
    customColors: { ...baseTokens },
    width: meta.defaultWidth,
    collapsedWidth: meta.defaultCollapsedWidth,
    density: 'comfortable',
    itemGap: 4,
    outerRadius: meta.defaultOuterRadius,
    itemRadius: meta.defaultItemRadius,
    shadow: meta.defaultShadow,
    placement: meta.defaultPlacement,
    modules: {
      showSearch: true,
      showBadges: true,
      showSubmenus: true,
      showThemeToggle: true,
      showProfile: true,
      showCollapsedTooltips: true,
    },
  };
}

export const CURATED_COLOR_PALETTES: Array<{
  id: string;
  name: string;
  colors: SidebarColors;
}> = [
  {
    id: 'indigo-frost',
    name: 'Indigo Frost',
    colors: {
      bg: '#F6F7FB',
      surface: '#FFFFFF',
      activeBg: '#FFFFFF',
      activeText: '#1E1B4B',
      hoverBg: '#EAECEF',
      text: '#374151',
      mutedText: '#6B7280',
      accent: '#4F46E5',
      accentText: '#FFFFFF',
      border: '#E2E5EE',
      badgeBg: '#E0E7FF',
      badgeText: '#3730A3',
    },
  },
  {
    id: 'emerald-mint',
    name: 'Emerald Studio',
    colors: {
      bg: '#F4F9F6',
      surface: '#FFFFFF',
      activeBg: '#FFFFFF',
      activeText: '#064E3B',
      hoverBg: '#E7F2EC',
      text: '#1F3A30',
      mutedText: '#5B766B',
      accent: '#059669',
      accentText: '#FFFFFF',
      border: '#DCE9E2',
      badgeBg: '#D1FAE5',
      badgeText: '#065F46',
    },
  },
  {
    id: 'warm-paper',
    name: 'Warm Paper',
    colors: {
      bg: '#FAF8F5',
      surface: '#FFFFFF',
      activeBg: '#FFFFFF',
      activeText: '#1C1917',
      hoverBg: '#F1EDE7',
      text: '#44403C',
      mutedText: '#78716C',
      accent: '#D97706',
      accentText: '#FFFFFF',
      border: '#E7E2DA',
      badgeBg: '#FEF3C7',
      badgeText: '#92400E',
    },
  },
  {
    id: 'midnight-navy',
    name: 'Midnight Navy',
    colors: {
      bg: '#0D1321',
      surface: '#161F33',
      activeBg: '#1E2A45',
      activeText: '#F8FAFC',
      hoverBg: '#172136',
      text: '#CBD5E1',
      mutedText: '#94A3B8',
      accent: '#38BDF8',
      accentText: '#082F49',
      border: '#24314D',
      badgeBg: '#1E2A45',
      badgeText: '#7DD3FC',
    },
  },
  {
    id: 'obsidian-lime',
    name: 'Obsidian Lime',
    colors: UNTITLED_OBSIDIAN_META.darkTokens,
  },
  {
    id: 'crimson-noir',
    name: 'Crimson Noir',
    colors: {
      bg: '#131114',
      surface: '#1D191F',
      activeBg: '#2A222D',
      activeText: '#FFFFFF',
      hoverBg: '#1F1A22',
      text: '#E4D8EA',
      mutedText: '#9F8FA8',
      accent: '#F43F5E',
      accentText: '#FFFFFF',
      border: '#2E2633',
      badgeBg: '#2D1B24',
      badgeText: '#FDA4AF',
    },
  },
  {
    id: 'violet-dusk',
    name: 'Violet Dusk',
    colors: {
      bg: '#151221',
      surface: '#1F1B30',
      activeBg: '#2C2645',
      activeText: '#FFFFFF',
      hoverBg: '#211D34',
      text: '#DDD6FE',
      mutedText: '#A78BFA',
      accent: '#A855F7',
      accentText: '#FFFFFF',
      border: '#312A4A',
      badgeBg: '#2E254B',
      badgeText: '#E9D5FF',
    },
  },
  {
    id: 'nordic-slate',
    name: 'Nordic Slate',
    colors: {
      bg: '#1E242B',
      surface: '#262E37',
      activeBg: '#323C48',
      activeText: '#F8FAFC',
      hoverBg: '#28303A',
      text: '#CBD5E1',
      mutedText: '#94A3B8',
      accent: '#2DD4BF',
      accentText: '#042F2E',
      border: '#343F4C',
      badgeBg: '#293440',
      badgeText: '#5EEAD4',
    },
  },
];
