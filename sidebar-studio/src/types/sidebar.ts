export type SidebarVariantId =
  | 'pointsale'
  | 'streamline'
  | 'orbit-tree'
  | 'untitled-obsidian';

export type IconPackId =
  | 'lucide'
  | 'tabler'
  | 'phosphor-regular'
  | 'phosphor-duotone'
  | 'phosphor-fill';

export type FontFamilyId =
  | 'Inter'
  | 'Plus Jakarta Sans'
  | 'DM Sans'
  | 'Outfit'
  | 'Space Grotesk'
  | 'JetBrains Mono';

export type DensityId = 'compact' | 'comfortable' | 'spacious';

export type ShadowLevel = 'none' | 'subtle' | 'medium' | 'floating';

export type PlacementMode = 'floating' | 'docked';

export type ColorMode = 'preset' | 'light' | 'dark' | 'custom';

export type CustomizerTabId =
  | 'design'
  | 'icons'
  | 'typography'
  | 'colors'
  | 'layout'
  | 'modules';

export type SemanticIconName =
  | 'dashboard'
  | 'inbox'
  | 'bell'
  | 'analytics'
  | 'orders'
  | 'calendar'
  | 'finance'
  | 'customers'
  | 'settings'
  | 'help'
  | 'trash'
  | 'search'
  | 'moon'
  | 'sun'
  | 'palette'
  | 'sparkles'
  | 'bolt'
  | 'plus'
  | 'logout'
  | 'user'
  | 'panelLeft'
  | 'menu'
  | 'chevronDown'
  | 'chevronRight'
  | 'chevronLeft'
  | 'chevronsUpDown'
  | 'moreHorizontal';

export interface SidebarColors {
  bg: string;
  surface: string;
  activeBg: string;
  activeText: string;
  hoverBg: string;
  text: string;
  mutedText: string;
  accent: string;
  accentText: string;
  border: string;
  badgeBg: string;
  badgeText: string;
}

export interface SidebarModulesConfig {
  showSearch: boolean;
  showBadges: boolean;
  showSubmenus: boolean;
  showThemeToggle: boolean;
  showProfile: boolean;
  showCollapsedTooltips: boolean;
}

export interface SidebarConfig {
  variant: SidebarVariantId;
  collapsed: boolean;
  brandName: string;
  brandSubtitle: string;
  iconPack: IconPackId;
  iconSize: number;
  iconStroke: number;
  fontFamily: FontFamilyId;
  fontSize: number;
  fontWeight: 400 | 500 | 600;
  letterSpacing: number;
  colorMode: ColorMode;
  colorPresetId: string;
  customColors: SidebarColors;
  width: number;
  collapsedWidth: number;
  density: DensityId;
  itemGap: number;
  outerRadius: number;
  itemRadius: number;
  shadow: ShadowLevel;
  placement: PlacementMode;
  modules: SidebarModulesConfig;
}

export interface MenuSubItem {
  id: string;
  label: string;
  badge?: string;
}

export interface MenuItem {
  id: string;
  label: string;
  icon: SemanticIconName;
  group: 'alerts' | 'workspace' | 'utility';
  badge?: string;
  badgeTone?: 'neutral' | 'mint' | 'peach' | 'accent';
  statusDot?: boolean;
  hasQuickAdd?: boolean;
  children?: MenuSubItem[];
}

export interface SidebarComponentProps {
  config: SidebarConfig;
  resolvedColors: SidebarColors;
  activeItemId: string;
  expandedGroupIds: string[];
  searchQuery: string;
  onSelectItem: (id: string) => void;
  onToggleGroup: (id: string) => void;
  onToggleCollapse: () => void;
  onSearchChange: (query: string) => void;
  onToggleDarkMode: () => void;
  onOpenCustomizerTab: (tab: CustomizerTabId) => void;
  onQuickAction?: (actionLabel: string) => void;
}

export interface SidebarVariantMeta {
  id: SidebarVariantId;
  name: string;
  folderName: string;
  referenceLabel: string;
  tagline: string;
  description: string;
  defaultBrandName: string;
  defaultBrandSubtitle: string;
  defaultWidth: number;
  defaultCollapsedWidth: number;
  defaultOuterRadius: number;
  defaultItemRadius: number;
  defaultShadow: ShadowLevel;
  defaultPlacement: PlacementMode;
  lightTokens: SidebarColors;
  darkTokens: SidebarColors;
  defaultMode: 'light' | 'dark';
}
