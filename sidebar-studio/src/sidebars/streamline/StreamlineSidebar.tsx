import React from 'react';
import { SidebarComponentProps, MenuItem } from '../../types/sidebar';
import { UNIFORM_MENU_ITEMS } from '../../data/menuData';
import { DynamicIcon } from '../../components/DynamicIcon';
import { UserAvatar } from '../../components/UserAvatar';
import { CollapsedTooltip } from '../../components/CollapsedTooltip';
import './streamline.css';

const StreamPlayMark: React.FC<{ color: string }> = ({ color }) => (
  <svg
    width="26"
    height="19"
    viewBox="0 0 28 20"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="shrink-0"
  >
    <rect width="28" height="20" rx="5.5" fill={color} />
    <path d="M11.5 6L18.5 10L11.5 14V6Z" fill="#FFFFFF" />
  </svg>
);

const DENSITY_PAD: Record<string, string> = {
  compact: '6px 12px',
  comfortable: '9px 12px',
  spacious: '11px 14px',
};

const SHADOW_MAP: Record<string, string> = {
  none: 'none',
  subtle: '0 2px 8px rgba(0, 0, 0, 0.06)',
  medium: '0 14px 36px -8px rgba(0, 0, 0, 0.14)',
  floating: '0 22px 48px -12px rgba(0, 0, 0, 0.22)',
};

function isColorDark(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 < 128;
}

export const StreamlineSidebar: React.FC<SidebarComponentProps> = ({
  config,
  resolvedColors,
  activeItemId,
  expandedGroupIds,
  searchQuery,
  onSelectItem,
  onToggleGroup,
  onToggleCollapse,
  onSearchChange,
  onToggleDarkMode,
}) => {
  const { collapsed, modules } = config;
  const query = searchQuery.trim().toLowerCase();
  const darkSurface = isColorDark(resolvedColors.bg);

  const filterItem = (item: MenuItem): boolean => {
    if (!query) return true;
    if (item.label.toLowerCase().includes(query)) return true;
    return !!item.children?.some((c) => c.label.toLowerCase().includes(query));
  };

  // Group into 3 exact clean sections matching Reference 02
  const sectionOneIds = new Set(['dashboard', 'ai', 'inbox', 'notifications', 'analytics']);
  const sectionTwoIds = new Set(['orders', 'schedules', 'finance', 'customers']);
  const sectionThreeIds = new Set(['preferences', 'help', 'trash']);

  const sectionOne = UNIFORM_MENU_ITEMS.filter(
    (i) => sectionOneIds.has(i.id) && filterItem(i)
  );
  const sectionTwo = UNIFORM_MENU_ITEMS.filter(
    (i) => sectionTwoIds.has(i.id) && filterItem(i)
  );
  const sectionThree = UNIFORM_MENU_ITEMS.filter(
    (i) => sectionThreeIds.has(i.id) && filterItem(i)
  );

  const isItemActive = (item: MenuItem) =>
    activeItemId === item.id ||
    Boolean(item.children?.some((c) => c.id === activeItemId));

  const renderItem = (item: MenuItem) => {
    const active = isItemActive(item);
    const hasChildren =
      modules.showSubmenus && item.children && item.children.length > 0;
    const isExpanded = expandedGroupIds.includes(item.id);

    const handleClick = () => {
      if (hasChildren && !collapsed) {
        onToggleGroup(item.id);
      }
      onSelectItem(item.id);
    };

    if (collapsed) {
      return (
        <CollapsedTooltip
          key={item.id}
          label={item.label}
          enabled={modules.showCollapsedTooltips}
          bg={darkSurface ? '#27272A' : '#18181B'}
          textColor="#FFFFFF"
        >
          <button
            type="button"
            onClick={() => onSelectItem(item.id)}
            className={`sl-item justify-center ${active ? 'sl-item-active' : ''}`}
            style={{
              width: 44,
              height: 44,
              borderRadius: config.itemRadius,
              color: active ? resolvedColors.activeText : resolvedColors.text,
            }}
          >
            <DynamicIcon
              name={item.icon}
              pack={config.iconPack}
              size={config.iconSize}
              strokeWidth={active ? Math.min(2.4, config.iconStroke + 0.25) : config.iconStroke}
            />
          </button>
        </CollapsedTooltip>
      );
    }

    return (
      <div key={item.id}>
        <button
          type="button"
          onClick={handleClick}
          className={`sl-item ${active ? 'sl-item-active' : ''}`}
          style={{
            padding: DENSITY_PAD[config.density],
            borderRadius: config.itemRadius,
            color: active ? resolvedColors.activeText : resolvedColors.text,
            fontWeight: active ? 600 : config.fontWeight,
          }}
        >
          <span
            className="mr-3.5 flex items-center"
            style={{
              color: active ? resolvedColors.activeText : resolvedColors.text,
            }}
          >
            <DynamicIcon
              name={item.icon}
              pack={config.iconPack}
              size={config.iconSize}
              strokeWidth={active ? Math.min(2.4, config.iconStroke + 0.25) : config.iconStroke}
            />
          </span>
          <span className="flex-1 truncate">{item.label}</span>
          {modules.showBadges && item.badge && (
            <span
              className="ml-2 px-1.5 py-0.5 rounded text-[11px] font-medium tabular-nums"
              style={{
                backgroundColor: resolvedColors.badgeBg,
                color: resolvedColors.badgeText,
              }}
            >
              {item.badge}
            </span>
          )}
          {hasChildren && (
            <span
              className="ml-1.5 flex items-center transition-transform duration-150"
              style={{
                color: resolvedColors.mutedText,
                transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
              }}
            >
              <DynamicIcon
                name="chevronDown"
                pack={config.iconPack}
                size={14}
                strokeWidth={config.iconStroke}
              />
            </span>
          )}
        </button>

        {hasChildren && isExpanded && (
          <div className="mt-1 ml-8 flex flex-col gap-0.5">
            {item.children!.map((sub) => {
              const subActive = activeItemId === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => onSelectItem(sub.id)}
                  className="w-full text-left px-3 py-1.5 rounded-lg transition-colors text-[0.92em]"
                  style={{
                    backgroundColor: subActive
                      ? resolvedColors.activeBg
                      : 'transparent',
                    color: subActive
                      ? resolvedColors.activeText
                      : resolvedColors.mutedText,
                    fontWeight: subActive ? 600 : config.fontWeight,
                  }}
                >
                  {sub.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside
      className="sl-sidebar"
      style={
        {
          width: collapsed ? config.collapsedWidth : config.width,
          backgroundColor: resolvedColors.bg,
          color: resolvedColors.text,
          borderRadius: config.placement === 'docked' ? 0 : config.outerRadius,
          border: `1px solid ${resolvedColors.border}`,
          boxShadow: SHADOW_MAP[config.shadow],
          fontFamily: `'${config.fontFamily}', sans-serif`,
          fontSize: `${config.fontSize}px`,
          letterSpacing: `${config.letterSpacing}em`,
          '--sb-hover': resolvedColors.hoverBg,
          '--sb-active-bg': resolvedColors.activeBg,
          '--sb-active-text': resolvedColors.activeText,
          '--sb-surface': resolvedColors.surface,
        } as React.CSSProperties
      }
    >
      {/* Header Row: Hamburger + Brand Logo */}
      <div
        className={`flex items-center shrink-0 ${collapsed ? 'justify-center pt-5 pb-3.5' : 'gap-3 px-5 pt-5 pb-3.5'}`}
      >
        <button
          type="button"
          onClick={onToggleCollapse}
          className="p-1.5 rounded-lg transition-colors hover:bg-black/5"
          style={{ color: resolvedColors.activeText }}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <DynamicIcon
            name="menu"
            pack={config.iconPack}
            size={20}
            strokeWidth={config.iconStroke}
          />
        </button>

        {!collapsed && (
          <div className="flex items-center gap-2 min-w-0">
            <StreamPlayMark color={resolvedColors.accent} />
            <span
              className="font-bold tracking-tight truncate"
              style={{
                color: resolvedColors.activeText,
                fontSize: `${Math.max(16, config.fontSize + 3)}px`,
              }}
            >
              {config.brandName}
            </span>
          </div>
        )}
      </div>

      {/* Optional Compact Search Input */}
      {modules.showSearch && !collapsed && (
        <div className="px-4 pb-2 shrink-0">
          <div
            className="flex items-center gap-2 px-3 py-1.5 rounded-full"
            style={{
              backgroundColor: resolvedColors.surface,
              border: `1px solid ${resolvedColors.border}`,
            }}
          >
            <span style={{ color: resolvedColors.mutedText }}>
              <DynamicIcon
                name="search"
                pack={config.iconPack}
                size={14}
                strokeWidth={config.iconStroke}
              />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter menu..."
              className="w-full bg-transparent outline-none text-[0.9em]"
              style={{ color: resolvedColors.text }}
            />
          </div>
        </div>
      )}

      {/* Main Scrollable 3-Group Menu */}
      <div
        className={`flex-1 overflow-y-auto sidebar-scroll flex flex-col ${collapsed ? 'px-2 py-2' : 'px-3.5 py-2'}`}
      >
        {/* Group 1 */}
        <div className="flex flex-col" style={{ gap: `${config.itemGap}px` }}>
          {sectionOne.map(renderItem)}
        </div>

        {/* Hairline Divider */}
        <div
          className="my-3 shrink-0"
          style={{ height: 1, backgroundColor: resolvedColors.border }}
        />

        {/* Group 2 */}
        <div className="flex flex-col" style={{ gap: `${config.itemGap}px` }}>
          {sectionTwo.map(renderItem)}
        </div>

        {/* Hairline Divider */}
        <div
          className="my-3 shrink-0"
          style={{ height: 1, backgroundColor: resolvedColors.border }}
        />

        {/* Group 3 */}
        <div className="flex flex-col" style={{ gap: `${config.itemGap}px` }}>
          {sectionThree.map(renderItem)}
        </div>
      </div>

      {/* Segmented Sun / Moon Theme Switcher (Horizontal when expanded, Vertical capsule when collapsed!) */}
      {modules.showThemeToggle && (
        <div className={`shrink-0 ${collapsed ? 'py-3 flex justify-center' : 'px-4 py-3'}`}>
          {collapsed ? (
            <div
              className="sl-theme-pill flex flex-col items-center gap-1"
              style={{ width: 42 }}
            >
              <button
                type="button"
                onClick={() => darkSurface && onToggleDarkMode()}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${!darkSurface ? 'sl-theme-thumb-active' : ''}`}
                style={{
                  color: !darkSurface ? '#111111' : resolvedColors.mutedText,
                }}
                title="Light mode"
              >
                <DynamicIcon
                  name="sun"
                  pack={config.iconPack}
                  size={15}
                  strokeWidth={config.iconStroke}
                />
              </button>
              <button
                type="button"
                onClick={() => !darkSurface && onToggleDarkMode()}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${darkSurface ? 'sl-theme-thumb-active' : ''}`}
                style={{
                  color: darkSurface ? '#111111' : resolvedColors.mutedText,
                }}
                title="Dark mode"
              >
                <DynamicIcon
                  name="moon"
                  pack={config.iconPack}
                  size={15}
                  strokeWidth={config.iconStroke}
                />
              </button>
            </div>
          ) : (
            <div className="sl-theme-pill grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => darkSurface && onToggleDarkMode()}
                className={`py-2 rounded-full flex items-center justify-center transition-all ${!darkSurface ? 'sl-theme-thumb-active' : ''}`}
                style={{
                  color: !darkSurface ? '#111111' : resolvedColors.mutedText,
                }}
                title="Light mode"
              >
                <DynamicIcon
                  name="sun"
                  pack={config.iconPack}
                  size={16}
                  strokeWidth={config.iconStroke}
                />
              </button>
              <button
                type="button"
                onClick={() => !darkSurface && onToggleDarkMode()}
                className={`py-2 rounded-full flex items-center justify-center transition-all ${darkSurface ? 'sl-theme-thumb-active' : ''}`}
                style={{
                  color: darkSurface ? '#111111' : resolvedColors.mutedText,
                }}
                title="Dark mode"
              >
                <DynamicIcon
                  name="moon"
                  pack={config.iconPack}
                  size={16}
                  strokeWidth={config.iconStroke}
                />
              </button>
            </div>
          )}
        </div>
      )}

      {/* User Profile Footer */}
      {modules.showProfile && (
        <div
          className={`shrink-0 flex items-center ${collapsed ? 'justify-center py-3.5' : 'justify-between px-4 py-3.5'}`}
          style={{ borderTop: `1px solid ${resolvedColors.border}` }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <UserAvatar size={34} variant="ronald" />
            {!collapsed && (
              <span
                className="text-[13.5px] font-medium truncate"
                style={{ color: resolvedColors.activeText }}
              >
                Ronald Richards
              </span>
            )}
          </div>
          {!collapsed && (
            <span style={{ color: resolvedColors.mutedText }}>
              <DynamicIcon
                name="moreHorizontal"
                pack={config.iconPack}
                size={18}
                strokeWidth={config.iconStroke}
              />
            </span>
          )}
        </div>
      )}
    </aside>
  );
};
