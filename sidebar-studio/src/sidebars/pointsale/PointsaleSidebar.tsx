import React from 'react';
import { SidebarComponentProps, MenuItem } from '../../types/sidebar';
import { UNIFORM_MENU_ITEMS } from '../../data/menuData';
import { DynamicIcon } from '../../components/DynamicIcon';
import { UserAvatar } from '../../components/UserAvatar';
import { CollapsedTooltip } from '../../components/CollapsedTooltip';
import './pointsale.css';

const PinwheelLogo: React.FC<{ color: string; size?: number }> = ({
  color,
  size = 24,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="shrink-0"
  >
    {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, idx) => (
      <path
        key={deg}
        d="M16 14.5L13.6 3.6C15.1 3.1 16.9 3.1 18.4 3.6L16 14.5Z"
        fill={color}
        fillOpacity={idx % 2 === 0 ? 1 : 0.72}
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
  subtle: '0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)',
  medium: '0 8px 24px -4px rgba(15, 23, 42, 0.12)',
  floating: '0 18px 40px -10px rgba(15, 23, 42, 0.18)',
};

export const PointsaleSidebar: React.FC<SidebarComponentProps> = ({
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

  const filterItem = (item: MenuItem): boolean => {
    if (!query) return true;
    if (item.label.toLowerCase().includes(query)) return true;
    return !!item.children?.some((c) => c.label.toLowerCase().includes(query));
  };

  const alertItems = UNIFORM_MENU_ITEMS.filter(
    (i) => i.group === 'alerts' && filterItem(i)
  );
  const workspaceItems = UNIFORM_MENU_ITEMS.filter(
    (i) => (i.group === 'workspace' || i.id === 'trash') && filterItem(i)
  );
  const utilityItems = UNIFORM_MENU_ITEMS.filter(
    (i) => (i.id === 'preferences' || i.id === 'help') && filterItem(i)
  );

  const isItemActive = (item: MenuItem) =>
    activeItemId === item.id ||
    Boolean(item.children?.some((c) => c.id === activeItemId));

  const renderRow = (item: MenuItem) => {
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
          bg={resolvedColors.activeText}
          textColor={resolvedColors.bg}
        >
          <button
            type="button"
            onClick={() => onSelectItem(item.id)}
            className={`ps-item justify-center ${active ? 'ps-item-active' : ''}`}
            style={{
              width: 40,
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
          onClick={handleClick}
          className={`ps-item ${active ? 'ps-item-active' : ''}`}
          style={{
            padding: DENSITY_PAD[config.density],
            borderRadius: config.itemRadius,
            color: active ? resolvedColors.activeText : resolvedColors.text,
            fontWeight: active ? 600 : config.fontWeight,
          }}
        >
          <span
            className="mr-2.5 flex items-center"
            style={{
              color: active ? resolvedColors.activeText : resolvedColors.mutedText,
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
          {modules.showBadges && item.badge && (
            <span
              className="ml-2 text-xs tabular-nums font-medium"
              style={{ color: resolvedColors.mutedText }}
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
          <div
            className="mt-1 ml-4 pl-3 flex flex-col gap-0.5"
            style={{ borderLeft: `1px solid ${resolvedColors.border}` }}
          >
            {item.children!.map((sub) => {
              const subActive = activeItemId === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => onSelectItem(sub.id)}
                  className="w-full text-left px-2.5 py-1.5 rounded-md transition-colors text-[0.92em]"
                  style={{
                    backgroundColor: subActive
                      ? resolvedColors.activeBg
                      : 'transparent',
                    color: subActive
                      ? resolvedColors.activeText
                      : resolvedColors.mutedText,
                    fontWeight: subActive ? 600 : config.fontWeight,
                    boxShadow: subActive
                      ? `inset 0 0 0 1px ${resolvedColors.border}`
                      : 'none',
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
      className="ps-sidebar"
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
          '--sb-accent': resolvedColors.accent,
          '--sb-surface': resolvedColors.surface,
        } as React.CSSProperties
      }
    >
      {/* Top Brand Bar */}
      <div
        className={`flex items-center shrink-0 ${collapsed ? 'justify-center px-2 py-3.5' : 'justify-between px-4 py-3.5'}`}
        style={{ borderBottom: `1px solid ${resolvedColors.border}` }}
      >
        <button
          type="button"
          onClick={collapsed ? onToggleCollapse : undefined}
          className="flex items-center gap-2.5 min-w-0 text-left"
          title={collapsed ? 'Expand sidebar' : config.brandName}
        >
          <PinwheelLogo color={resolvedColors.accent} size={24} />
          {!collapsed && (
            <span
              className="font-bold tracking-tight truncate"
              style={{
                color: resolvedColors.activeText,
                fontSize: `${Math.max(15, config.fontSize + 2)}px`,
              }}
            >
              {config.brandName}
            </span>
          )}
        </button>

        {!collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className="p-1.5 rounded-md transition-colors hover:bg-black/5"
            style={{ color: resolvedColors.mutedText }}
            title="Collapse sidebar"
          >
            <DynamicIcon
              name="panelLeft"
              pack={config.iconPack}
              size={17}
              strokeWidth={config.iconStroke}
            />
          </button>
        )}
      </div>

      {/* Quick Search */}
      {modules.showSearch && (
        <div
          className={`shrink-0 ${collapsed ? 'py-2.5 flex justify-center' : 'px-3.5 py-2.5'}`}
          style={{ borderBottom: `1px solid ${resolvedColors.border}` }}
        >
          {collapsed ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-black/5 transition-colors"
              style={{ color: resolvedColors.mutedText }}
              title="Quick search"
            >
              <DynamicIcon
                name="search"
                pack={config.iconPack}
                size={config.iconSize}
                strokeWidth={config.iconStroke}
              />
            </button>
          ) : (
            <div className="flex items-center gap-2.5 px-1.5 py-1">
              <span style={{ color: resolvedColors.mutedText }}>
                <DynamicIcon
                  name="search"
                  pack={config.iconPack}
                  size={config.iconSize - 1}
                  strokeWidth={config.iconStroke}
                />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Quick search"
                className="w-full bg-transparent outline-none placeholder:opacity-75"
                style={{
                  color: resolvedColors.text,
                  fontSize: `${config.fontSize}px`,
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Alerts Group: Inbox & Notifications */}
      {alertItems.length > 0 && (
        <div
          className={`shrink-0 flex flex-col ${collapsed ? 'py-2.5 items-center' : 'px-3 py-2.5'}`}
          style={{
            gap: `${config.itemGap}px`,
            borderBottom: `1px solid ${resolvedColors.border}`,
          }}
        >
          {alertItems.map(renderRow)}
        </div>
      )}

      {/* Main Scrollable Menu Section */}
      <div
        className={`flex-1 overflow-y-auto sidebar-scroll flex flex-col ${collapsed ? 'py-3 items-center' : 'px-3 py-3'}`}
        style={{ gap: `${config.itemGap}px` }}
      >
        {!collapsed && (
          <div
            className="px-2.5 pb-1 text-[11.5px] font-medium"
            style={{ color: resolvedColors.mutedText }}
          >
            Menu
          </div>
        )}
        {workspaceItems.map(renderRow)}
      </div>

      {/* Footer Utilities (Preferences, Dark mode, Help) */}
      <div
        className={`shrink-0 flex flex-col ${collapsed ? 'py-2.5 items-center' : 'px-3 py-2.5'}`}
        style={{
          gap: `${Math.max(2, config.itemGap - 1)}px`,
          borderTop: `1px solid ${resolvedColors.border}`,
        }}
      >
        {utilityItems[0] && renderRow(utilityItems[0])}

        {modules.showThemeToggle && (
          <button
            type="button"
            onClick={onToggleDarkMode}
            className={`ps-item ${collapsed ? 'justify-center' : ''}`}
            style={{
              width: collapsed ? 40 : '100%',
              height: collapsed ? 40 : undefined,
              padding: collapsed ? 0 : DENSITY_PAD[config.density],
              borderRadius: config.itemRadius,
              color: resolvedColors.text,
              fontWeight: config.fontWeight,
            }}
            title="Toggle Dark mode"
          >
            <span
              className={collapsed ? '' : 'mr-2.5'}
              style={{ color: resolvedColors.mutedText }}
            >
              <DynamicIcon
                name="moon"
                pack={config.iconPack}
                size={config.iconSize}
                strokeWidth={config.iconStroke}
              />
            </span>
            {!collapsed && <span>Dark mode</span>}
          </button>
        )}

        {utilityItems[1] && renderRow(utilityItems[1])}
      </div>

      {/* User Profile Footer */}
      {modules.showProfile && (
        <div
          className={`shrink-0 flex items-center ${collapsed ? 'justify-center py-3' : 'justify-between px-4 py-3'}`}
          style={{ borderTop: `1px solid ${resolvedColors.border}` }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <UserAvatar size={34} variant="brooklyn" />
            {!collapsed && (
              <div className="leading-tight min-w-0">
                <div
                  className="text-[13px] font-semibold truncate"
                  style={{ color: resolvedColors.activeText }}
                >
                  Brooklyn
                </div>
                <div
                  className="text-[11.5px] truncate"
                  style={{ color: resolvedColors.mutedText }}
                >
                  {config.brandSubtitle || 'Workspace'}
                </div>
              </div>
            )}
          </div>
          {!collapsed && (
            <span style={{ color: resolvedColors.mutedText }}>
              <DynamicIcon
                name="chevronsUpDown"
                pack={config.iconPack}
                size={15}
                strokeWidth={config.iconStroke}
              />
            </span>
          )}
        </div>
      )}
    </aside>
  );
};
