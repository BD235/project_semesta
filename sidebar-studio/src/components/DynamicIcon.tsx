import React from 'react';
import {
  LayoutGrid,
  Inbox,
  Bell,
  BarChart3,
  FileText,
  CalendarDays,
  PieChart,
  Users,
  SlidersHorizontal,
  HelpCircle,
  Trash2,
  Search,
  Moon,
  Sun,
  Palette,
  Sparkles,
  Zap,
  Plus,
  LogOut,
  User,
  PanelLeft,
  Menu,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  ChevronsUpDown,
  MoreHorizontal,
  type LucideProps,
} from 'lucide-react';
import {
  IconLayoutGrid,
  IconInbox,
  IconBell,
  IconChartBar,
  IconFileText,
  IconCalendar,
  IconChartPie,
  IconUsers,
  IconAdjustmentsHorizontal,
  IconHelpCircle,
  IconTrash,
  IconSearch,
  IconMoon,
  IconSun,
  IconPalette,
  IconSparkles,
  IconBolt,
  IconPlus,
  IconLogout,
  IconUser,
  IconLayoutSidebar,
  IconMenu2,
  IconChevronDown,
  IconChevronRight,
  IconChevronLeft,
  IconSelector,
  IconDots,
} from '@tabler/icons-react';
import {
  SquaresFour,
  Tray,
  Bell as PhBell,
  ChartBar,
  FileText as PhFileText,
  CalendarBlank,
  ChartPieSlice,
  Users as PhUsers,
  SlidersHorizontal as PhSlidersHorizontal,
  Question,
  Trash as PhTrash,
  MagnifyingGlass,
  Moon as PhMoon,
  Sun as PhSun,
  Palette as PhPalette,
  Sparkle,
  Lightning,
  Plus as PhPlus,
  SignOut,
  User as PhUser,
  SidebarSimple,
  List,
  CaretDown,
  CaretRight,
  CaretLeft,
  CaretUpDown,
  DotsThree,
  type IconProps as PhosphorIconProps,
} from '@phosphor-icons/react';
import { IconPackId, SemanticIconName } from '../types/sidebar';

interface DynamicIconProps {
  name: SemanticIconName;
  pack: IconPackId;
  size?: number;
  strokeWidth?: number;
  className?: string;
  color?: string;
}

const LUCIDE_MAP: Record<SemanticIconName, React.ComponentType<LucideProps>> = {
  dashboard: LayoutGrid,
  inbox: Inbox,
  bell: Bell,
  analytics: BarChart3,
  orders: FileText,
  calendar: CalendarDays,
  finance: PieChart,
  customers: Users,
  settings: SlidersHorizontal,
  help: HelpCircle,
  trash: Trash2,
  search: Search,
  moon: Moon,
  sun: Sun,
  palette: Palette,
  sparkles: Sparkles,
  bolt: Zap,
  plus: Plus,
  logout: LogOut,
  user: User,
  panelLeft: PanelLeft,
  menu: Menu,
  chevronDown: ChevronDown,
  chevronRight: ChevronRight,
  chevronLeft: ChevronLeft,
  chevronsUpDown: ChevronsUpDown,
  moreHorizontal: MoreHorizontal,
};

type TablerComponent = React.ComponentType<{
  size?: number | string;
  stroke?: number | string;
  className?: string;
  color?: string;
}>;

const TABLER_MAP: Record<SemanticIconName, TablerComponent> = {
  dashboard: IconLayoutGrid,
  inbox: IconInbox,
  bell: IconBell,
  analytics: IconChartBar,
  orders: IconFileText,
  calendar: IconCalendar,
  finance: IconChartPie,
  customers: IconUsers,
  settings: IconAdjustmentsHorizontal,
  help: IconHelpCircle,
  trash: IconTrash,
  search: IconSearch,
  moon: IconMoon,
  sun: IconSun,
  palette: IconPalette,
  sparkles: IconSparkles,
  bolt: IconBolt,
  plus: IconPlus,
  logout: IconLogout,
  user: IconUser,
  panelLeft: IconLayoutSidebar,
  menu: IconMenu2,
  chevronDown: IconChevronDown,
  chevronRight: IconChevronRight,
  chevronLeft: IconChevronLeft,
  chevronsUpDown: IconSelector,
  moreHorizontal: IconDots,
};

const PHOSPHOR_MAP: Record<
  SemanticIconName,
  React.ComponentType<PhosphorIconProps>
> = {
  dashboard: SquaresFour,
  inbox: Tray,
  bell: PhBell,
  analytics: ChartBar,
  orders: PhFileText,
  calendar: CalendarBlank,
  finance: ChartPieSlice,
  customers: PhUsers,
  settings: PhSlidersHorizontal,
  help: Question,
  trash: PhTrash,
  search: MagnifyingGlass,
  moon: PhMoon,
  sun: PhSun,
  palette: PhPalette,
  sparkles: Sparkle,
  bolt: Lightning,
  plus: PhPlus,
  logout: SignOut,
  user: PhUser,
  panelLeft: SidebarSimple,
  menu: List,
  chevronDown: CaretDown,
  chevronRight: CaretRight,
  chevronLeft: CaretLeft,
  chevronsUpDown: CaretUpDown,
  moreHorizontal: DotsThree,
};

export const DynamicIcon: React.FC<DynamicIconProps> = ({
  name,
  pack,
  size = 18,
  strokeWidth = 1.75,
  className = '',
  color,
}) => {
  if (pack === 'tabler') {
    const IconComp = TABLER_MAP[name];
    return (
      <IconComp
        size={size}
        stroke={strokeWidth}
        className={`shrink-0 ${className}`}
        color={color}
      />
    );
  }

  if (
    pack === 'phosphor-regular' ||
    pack === 'phosphor-duotone' ||
    pack === 'phosphor-fill'
  ) {
    const IconComp = PHOSPHOR_MAP[name];
    const weight =
      pack === 'phosphor-duotone'
        ? 'duotone'
        : pack === 'phosphor-fill'
          ? 'fill'
          : strokeWidth >= 2.15
            ? 'bold'
            : strokeWidth <= 1.4
              ? 'light'
              : 'regular';
    return (
      <IconComp
        size={size}
        weight={weight}
        className={`shrink-0 ${className}`}
        color={color}
      />
    );
  }

  const LucideComp = LUCIDE_MAP[name];
  return (
    <LucideComp
      size={size}
      strokeWidth={strokeWidth}
      className={`shrink-0 ${className}`}
      color={color}
    />
  );
};
