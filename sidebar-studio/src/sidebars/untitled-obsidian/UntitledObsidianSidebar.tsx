import React, { useState, useRef, useEffect } from 'react';
import { SidebarComponentProps, MenuItem } from '../../types/sidebar';
import { UNIFORM_MENU_ITEMS } from '../../data/menuData';
import { DynamicIcon } from '../../components/DynamicIcon';
import { UserAvatar } from '../../components/UserAvatar';
import { CollapsedTooltip } from '../../components/CollapsedTooltip';
import './untitledObsidian.css';

const SunburstLogo: React.FC<{ color: string; size?: number }> = ({
  color,
  size = 28,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="shrink-0"
  >
    {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
      <path
        key={deg}
        d="M16 11.2L14.5 3.2C15.4 2.9 16.6 2.9 17.5 3.2L16 11.2Z"
        fill={color}
        transform={`rotate(${deg} 16 16)`}
      />
    ))}
  </svg>
);

const DENSITY_PAD: Record<string, string> = {
  compact: '6px 10px',
  comfortable: '8px 11px',
  spacious: '10px 12px',
};

const SHADOW_MAP: Record<string, string> = {
  none: 'none',
  subtle: '0 2px 8px rgba(0, 0, 0, 0.15)',
  medium: '0 14px 36px -8px rgba(0, 0, 0, 0.35)',
  floating: '0 24px 56px -12px rgba(0, 0, 0, 0.5)',
};

function isColorDark(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return true;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 < 128;
}

export const UntitledObsidianSidebar: React.FC<SidebarComponentProps> = ({
  config,
  resolvedColors,
  activeItemId,
  expandedGroupIds,
  searchQuery,
  onSelectItem,
  onToggleGroup,
  onToggleCollapse,
  onSearchChange,
  onOpenCustomizerTab,
  onQuickAction,
}) => {
  const { collapsed, modules } = config;
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileAreaRef = useRef<HTMLDivElement>(null);
  const darkSurface = isColorDark(resolvedColors.bg);
  const query = searchQuery.trim().toLowerCase();

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        profileAreaRef.current &&
        !profileAreaRef.current.contains(e.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };
    if (profileMenuOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [profileMenuOpen]);

  const filterItem = (item: MenuItem): boolean => {
    if (!query) return true;
    if (item.label.toLowerCase().includes(query)) return true;
    return !!item.children?.some((c) => c.label.toLowerCase().includes(query));
  };

  // Uniform menu partitioned matching Reference 04's exact grouping
  const primaryIds = new Set(['dashboard', 'ai', 'inbox', 'orders']);
  const accordionIds = new Set([
    'analytics',
    'schedules',
    'finance',
    'customers',
    'preferences',
    'help',
    'trash',
  ]);

  const primaryItems = UNIFORM_MENU_ITEMS.filter(
    (i) => primaryIds.has(i.id) && filterItem(i)
  );
  const accordionItems = UNIFORM_MENU_ITEMS.filter(
    (i) => accordionIds.has(i.id) && filterItem(i)
  );
  const notifItem = UNIFORM_MENU_ITEMS.find((i) => i.id === 'notifications');

  const isItemActive = (item: MenuItem) =>
    activeItemId === item.id ||
    Boolean(item.children?.some((c) => c.id === activeItemId));

  const activeClass = darkSurface
    ? 'uo-item-active-dark'
    : 'uo-item-active-light';

  const renderBadge = (badge?: string) => {
    if (!modules.showBadges || !badge) return null;
    return (
      <span
        className="ml-2 min-w-[24px] h-[22px] px-1.5 rounded-[6px] flex items-center justify-center text-[11.5px] font-medium tabular-nums"
        style={{
          backgroundColor: resolvedColors.badgeBg,
          color: resolvedColors.badgeText,
          border: `1px solid ${resolvedColors.border}`,
        }}
      >
        {badge}
      </span>
    );
  };

  const renderRow = (item: MenuItem) => {
    const active = isItemActive(item);
    const hasChildren =
      modules.showSubmenus && item.children && item.children.length > 0;
    const isExpanded = expandedGroupIds.includes(item.id);

    if (collapsed) {
      return (
        <CollapsedTooltip
          key={item.id}
          label={item.label}
          enabled={modules.showCollapsedTooltips}
          bg={darkSurface ? '#1E1E22' : '#18181B'}
          textColor="#FFFFFF"
          borderColor={darkSurface ? '#323236' : '#27272A'}
        >
          <button
            type="button"
            onClick={() => onSelectItem(item.id)}
            className={`uo-item justify-center ${active ? activeClass : ''}`}
            style={{
              width: 42,
              height: 40,
              borderRadius: config.itemRadius,
              color: active ? resolvedColors.activeText : resolvedColors.mutedText,
            }}
          >
            <DynamicIcon
              name={item.icon}
              pack={config.iconPack}
              size={config.iconSize}
              strokeWidth={config.iconStroke}
            />
          </button>
        </CollapsedTooltip>
      );
    }

    return (
      <div key={item.id}>
        <button
          type="button"
          onClick={() => {
            if (hasChildren) {
              onToggleGroup(item.id);
            } else {
              onSelectItem(item.id);
            }
          }}
          className={`uo-item ${active && !isExpanded ? activeClass : ''}`}
          style={{
            padding: DENSITY_PAD[config.density],
            borderRadius: config.itemRadius,
            color:
              active || isExpanded
                ? resolvedColors.activeText
                : resolvedColors.text,
            fontWeight: active || isExpanded ? 600 : config.fontWeight,
          }}
        >
          <span
            className="mr-2.5 flex items-center"
            style={{
              color:
                active || isExpanded
                  ? resolvedColors.activeText
                  : resolvedColors.mutedText,
            }}
          >
            <DynamicIcon
              name={item.icon}
              pack={config.iconPack}
              size={config.iconSize}
              strokeWidth={config.iconStroke}
            />
          </span>
          <span className="flex-1 truncate">{item.label}</span>
          {renderBadge(item.badge)}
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
                size={15}
                strokeWidth={config.iconStroke}
              />
            </span>
          )}
        </button>

        {/* Vertical Timeline + Glowing Dot Submenu */}
        {hasChildren && isExpanded && (
          <div className="uo-timeline">
            {item.children!.map((sub) => {
              const subActive = activeItemId === sub.id;
              return (
                <div key={sub.id} className="uo-timeline-row">
                  {subActive && <span className="uo-timeline-dot" />}
                  <button
                    type="button"
                    onClick={() => onSelectItem(sub.id)}
                    className={`uo-item ${subActive ? activeClass : ''}`}
                    style={{
                      padding: '7px 11px',
                      borderRadius: config.itemRadius,
                      color: subActive
                        ? resolvedColors.activeText
                        : resolvedColors.mutedText,
                      fontWeight: subActive ? 600 : config.fontWeight,
                    }}
                  >
                    <span className="truncate">{sub.label}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside
      className="uo-sidebar"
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
          '--sb-border': resolvedColors.border,
          '--sb-dot': darkSurface ? '#FFFFFF' : resolvedColors.accent,
          '--sb-dot-glow': darkSurface
            ? 'rgba(255, 255, 255, 0.65)'
            : resolvedColors.accent,
        } as React.CSSProperties
      }
    >
      {/* Top Brand Header */}
      <div
        className={`flex items-center shrink-0 ${collapsed ? 'justify-center py-4' : 'justify-between px-4 pt-4 pb-3'}`}
      >
        <button
          type="button"
          onClick={onToggleCollapse}
          className="flex items-center gap-2.5 min-w-0 text-left group"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <SunburstLogo color={resolvedColors.accent} size={28} />
          {!collapsed && (
            <div className="leading-tight min-w-0">
              <div
                className="font-bold truncate"
                style={{
                  color: resolvedColors.activeText,
                  fontSize: `${Math.max(14, config.fontSize)}px`,
                }}
              >
                {config.brandName}
              </div>
              <div
                className="text-[11.5px] truncate"
                style={{ color: resolvedColors.mutedText }}
              >
                {config.brandSubtitle}
              </div>
            </div>
          )}
        </button>

        {!collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="p-1 rounded-md transition-colors hover:bg-white/5"
            style={{ color: resolvedColors.mutedText }}
            title="Collapse sidebar"
          >
            <DynamicIcon
              name="chevronsUpDown"
              pack={config.iconPack}
              size={15}
              strokeWidth={config.iconStroke}
            />
          </button>
        )}
      </div>

      {/* Bordered Dark Search Box */}
      {modules.showSearch && (
        <div
          className={`shrink-0 ${collapsed ? 'pb-3 flex justify-center' : 'px-4 pb-3'}`}
        >
          {collapsed ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="w-10 h-9 rounded-lg flex items-center justify-center transition-colors hover:bg-white/5"
              style={{ color: resolvedColors.mutedText }}
              title="Search"
            >
              <DynamicIcon
                name="search"
                pack={config.iconPack}
                size={config.iconSize}
                strokeWidth={config.iconStroke}
              />
            </button>
          ) : (
            <div
              className="flex items-center gap-2 px-3 h-9 rounded-lg"
              style={{
                backgroundColor: darkSurface ? '#18181B' : resolvedColors.surface,
                border: `1px solid ${resolvedColors.border}`,
              }}
            >
              <span style={{ color: resolvedColors.mutedText }}>
                <DynamicIcon
                  name="search"
                  pack={config.iconPack}
                  size={15}
                  strokeWidth={config.iconStroke}
                />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search"
                className="w-full bg-transparent outline-none"
                style={{
                  color: resolvedColors.activeText,
                  fontSize: `${config.fontSize}px`,
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Scrollable Menu Groups */}
      <div
        className={`flex-1 overflow-y-auto sidebar-scroll flex flex-col ${collapsed ? 'px-2 py-1 items-center' : 'px-3 py-1'}`}
      >
        <div className="flex flex-col w-full" style={{ gap: `${config.itemGap}px` }}>
          {primaryItems.map(renderRow)}
        </div>

        <div className="my-3 shrink-0" />

        <div className="flex flex-col w-full" style={{ gap: `${config.itemGap}px` }}>
          {accordionItems.map(renderRow)}
        </div>
      </div>

      {/* Bottom Notifications Row with Lime Accent Dot */}
      {notifItem && filterItem(notifItem) && (
        <div className={`shrink-0 ${collapsed ? 'px-2 pt-2 flex justify-center' : 'px-3 pt-2'}`}>
          {collapsed ? (
            <CollapsedTooltip
              label={notifItem.label}
              enabled={modules.showCollapsedTooltips}
              bg={darkSurface ? '#1E1E22' : '#18181B'}
              textColor="#FFFFFF"
              borderColor={darkSurface ? '#323236' : '#27272A'}
            >
              <button
                type="button"
                onClick={() => onSelectItem(notifItem.id)}
                className={`uo-item justify-center ${activeItemId === notifItem.id ? activeClass : ''}`}
                style={{
                  width: 42,
                  height: 40,
                  borderRadius: config.itemRadius,
                  color:
                    activeItemId === notifItem.id
                      ? resolvedColors.activeText
                      : resolvedColors.mutedText,
                }}
              >
                <div className="relative">
                  <DynamicIcon
                    name={notifItem.icon}
                    pack={config.iconPack}
                    size={config.iconSize}
                    strokeWidth={config.iconStroke}
                  />
                  <span
                    className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full"
                    style={{
                      backgroundColor: resolvedColors.accent,
                      boxShadow: `0 0 0 2px ${resolvedColors.bg}`,
                    }}
                  />
                </div>
              </button>
            </CollapsedTooltip>
          ) : (
            <button
              type="button"
              onClick={() => onSelectItem(notifItem.id)}
              className={`uo-item ${activeItemId === notifItem.id ? activeClass : ''}`}
              style={{
                padding: DENSITY_PAD[config.density],
                borderRadius: config.itemRadius,
                color:
                  activeItemId === notifItem.id
                    ? resolvedColors.activeText
                    : resolvedColors.text,
                fontWeight:
                  activeItemId === notifItem.id ? 600 : config.fontWeight,
              }}
            >
              <span
                className="relative mr-2.5 flex items-center"
                style={{
                  color:
                    activeItemId === notifItem.id
                      ? resolvedColors.activeText
                      : resolvedColors.mutedText,
                }}
              >
                <DynamicIcon
                  name={notifItem.icon}
                  pack={config.iconPack}
                  size={config.iconSize}
                  strokeWidth={config.iconStroke}
                />
                <span
                  className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full"
                  style={{
                    backgroundColor: resolvedColors.accent,
                    boxShadow: `0 0 0 2px ${resolvedColors.bg}`,
                  }}
                />
              </span>
              <span className="flex-1 truncate">{notifItem.label}</span>
              {renderBadge(notifItem.badge)}
            </button>
          )}
        </div>
      )}

      {/* Profile Card + Floating Popover (1:1 Reference 04) */}
      {modules.showProfile && (
        <div
          ref={profileAreaRef}
          className={`relative shrink-0 ${collapsed ? 'py-3.5 flex justify-center' : 'p-3'}`}
        >
          {collapsed ? (
            <button
              type="button"
              onClick={() => setProfileMenuOpen((v) => !v)}
              className="rounded-full transition-transform hover:scale-105"
              title="Mia de Silva"
            >
              <UserAvatar size={34} variant="mia" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setProfileMenuOpen((v) => !v)}
              className="w-full flex items-center justify-between p-2.5 rounded-[10px] transition-colors text-left"
              style={{
                backgroundColor: resolvedColors.surface,
                border: `1px solid ${resolvedColors.border}`,
              }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <UserAvatar size={34} variant="mia" />
                <div className="leading-tight min-w-0">
                  <div
                    className="text-[13px] font-semibold truncate"
                    style={{ color: resolvedColors.activeText }}
                  >
                    Mia de Silva
                  </div>
                  <div
                    className="text-[11.5px] truncate"
                    style={{ color: resolvedColors.mutedText }}
                  >
                    mia@untitledui.com
                  </div>
                </div>
              </div>
              <span style={{ color: resolvedColors.mutedText }}>
                <DynamicIcon
                  name="chevronsUpDown"
                  pack={config.iconPack}
                  size={15}
                  strokeWidth={config.iconStroke}
                />
              </span>
            </button>
          )}

          {/* Floating Popover Menu */}
          {profileMenuOpen && (
            <div
              className="uo-popover"
              style={{
                backgroundColor: resolvedColors.surface,
                border: `1px solid ${resolvedColors.border}`,
                color: resolvedColors.text,
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  onQuickAction?.('Viewing Mia de Silva profile');
                }}
                className={`uo-item ${darkSurface ? 'uo-item-active-dark' : 'uo-item-active-light'}`}
                style={{
                  padding: '8px 10px',
                  borderRadius: 7,
                  fontWeight: 600,
                }}
              >
                <span className="mr-2.5" style={{ color: resolvedColors.activeText }}>
                  <DynamicIcon
                    name="user"
                    pack={config.iconPack}
                    size={15}
                    strokeWidth={config.iconStroke}
                  />
                </span>
                View profile
              </button>

              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  onOpenCustomizerTab('design');
                }}
                className="uo-item mt-0.5"
                style={{ padding: '8px 10px', borderRadius: 7 }}
              >
                <span className="mr-2.5" style={{ color: resolvedColors.mutedText }}>
                  <DynamicIcon
                    name="settings"
                    pack={config.iconPack}
                    size={15}
                    strokeWidth={config.iconStroke}
                  />
                </span>
                Account settings
              </button>

              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  onSelectItem('analytics');
                }}
                className="uo-item mt-0.5"
                style={{ padding: '8px 10px', borderRadius: 7 }}
              >
                <span className="mr-2.5" style={{ color: resolvedColors.mutedText }}>
                  <DynamicIcon
                    name="analytics"
                    pack={config.iconPack}
                    size={15}
                    strokeWidth={config.iconStroke}
                  />
                </span>
                Analytics
              </button>

              <div
                className="my-1.5"
                style={{ height: 1, backgroundColor: resolvedColors.border }}
              />

              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  onQuickAction?.('Signed out from demo session');
                }}
                className="uo-item justify-between"
                style={{ padding: '8px 10px', borderRadius: 7 }}
              >
                <span className="flex items-center">
                  <span className="mr-2.5" style={{ color: resolvedColors.mutedText }}>
                    <DynamicIcon
                      name="logout"
                      pack={config.iconPack}
                      size={15}
                      strokeWidth={config.iconStroke}
                    />
                  </span>
                  Log out
                </span>
                <span
                  className="text-[11px]"
                  style={{ color: resolvedColors.mutedText }}
                >
                  v3.6
                </span>
              </button>
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
