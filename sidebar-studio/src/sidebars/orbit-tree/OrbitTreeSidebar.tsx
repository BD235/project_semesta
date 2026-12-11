import React from 'react';
import { SidebarComponentProps, MenuItem } from '../../types/sidebar';
import { UNIFORM_MENU_ITEMS } from '../../data/menuData';
import { DynamicIcon } from '../../components/DynamicIcon';
import { CollapsedTooltip } from '../../components/CollapsedTooltip';
import './orbitTree.css';

const OrbitSquircleMark: React.FC<{ bg: string; fg: string }> = ({
  bg,
  fg,
}) => (
  <div
    className="w-11 h-11 rounded-[13px] flex items-center justify-center shrink-0 shadow-xs"
    style={{ backgroundColor: bg }}
  >
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="12" cy="12" r="9.5" fill={fg} />
      <circle cx="12" cy="12" r="3.4" fill={bg} />
    </svg>
  </div>
);

const DENSITY_PAD: Record<string, string> = {
  compact: '7px 12px',
  comfortable: '10px 12px',
  spacious: '12px 14px',
};

const SHADOW_MAP: Record<string, string> = {
  none: 'none',
  subtle: '0 2px 10px rgba(15, 23, 42, 0.06)',
  medium: '0 14px 34px -8px rgba(15, 23, 42, 0.11)',
  floating: '0 24px 54px -14px rgba(15, 23, 42, 0.14)',
};

export const OrbitTreeSidebar: React.FC<SidebarComponentProps> = ({
  config,
  resolvedColors,
  activeItemId,
  expandedGroupIds,
  searchQuery,
  onSelectItem,
  onToggleGroup,
  onToggleCollapse,
  onSearchChange,
  onQuickAction,
}) => {
  const { collapsed, modules } = config;
  const query = searchQuery.trim().toLowerCase();

  const filterItem = (item: MenuItem): boolean => {
    if (!query) return true;
    if (item.label.toLowerCase().includes(query)) return true;
    return !!item.children?.some((c) => c.label.toLowerCase().includes(query));
  };

  // Order items to highlight Reference 03's signature rhythm while keeping 100% uniform menu
  const preferredOrder = [
    'dashboard',
    'ai',
    'customers',
    'orders',
    'schedules',
    'finance',
    'analytics',
    'inbox',
    'notifications',
    'preferences',
    'help',
    'trash',
  ];

  const orderedItems = preferredOrder
    .map((id) => UNIFORM_MENU_ITEMS.find((i) => i.id === id))
    .filter((i): i is MenuItem => Boolean(i) && filterItem(i!));

  const isItemActive = (item: MenuItem) =>
    activeItemId === item.id ||
    Boolean(item.children?.some((c) => c.id === activeItemId));

  const renderBadge = (item: MenuItem) => {
    if (!modules.showBadges || !item.badge) return null;

    if (item.badgeTone === 'mint') {
      return (
        <span
          className="w-6 h-6 rounded-[7px] flex items-center justify-center text-[12px] font-semibold tabular-nums"
          style={{ backgroundColor: '#A7F3D0', color: '#065F46' }}
        >
          {item.badge}
        </span>
      );
    }

    if (item.badgeTone === 'peach') {
      return (
        <span
          className="w-6 h-6 rounded-[7px] flex items-center justify-center text-[12px] font-semibold tabular-nums"
          style={{ backgroundColor: '#FCD9B6', color: '#7C2D12' }}
        >
          {item.badge}
        </span>
      );
    }

    return (
      <span
        className="px-2 py-0.5 rounded-[7px] text-[11.5px] font-semibold tabular-nums"
        style={{
          backgroundColor: resolvedColors.badgeBg,
          color: resolvedColors.badgeText,
        }}
      >
        {item.badge}
      </span>
    );
  };

  return (
    <aside
      className="ot-sidebar"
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
          '--sb-tree-line': resolvedColors.border,
        } as React.CSSProperties
      }
    >
      {/* Protruding Circular Edge Toggle Button (1:1 Reference 03) */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="ot-edge-toggle"
        style={{
          backgroundColor: resolvedColors.bg,
          border: `1px solid ${resolvedColors.border}`,
          color: resolvedColors.activeText,
        }}
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        <DynamicIcon
          name={collapsed ? 'chevronRight' : 'chevronLeft'}
          pack={config.iconPack}
          size={14}
          strokeWidth={2}
        />
      </button>

      {/* Brand Squircle Emblem */}
      <div
        className={`flex items-center shrink-0 pt-5 pb-4 ${collapsed ? 'justify-center px-2' : 'gap-3 px-5'}`}
      >
        <OrbitSquircleMark
          bg={resolvedColors.accent}
          fg={resolvedColors.accentText}
        />
        {!collapsed && config.brandName !== 'Orbit' && (
          <span
            className="font-bold truncate"
            style={{
              color: resolvedColors.activeText,
              fontSize: `${Math.max(15, config.fontSize + 2)}px`,
            }}
          >
            {config.brandName}
          </span>
        )}
      </div>

      {/* Optional Compact Search */}
      {modules.showSearch && !collapsed && (
        <div className="px-4 pb-3 shrink-0">
          <div
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl"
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
              placeholder="Search menu..."
              className="w-full bg-transparent outline-none text-[0.9em]"
              style={{ color: resolvedColors.activeText }}
            />
          </div>
        </div>
      )}

      {/* Menu Scroll Area */}
      <div
        className={`flex-1 overflow-y-auto overflow-x-hidden sidebar-scroll flex flex-col pb-4 ${collapsed ? 'px-3 items-center' : 'px-4'}`}
        style={{ gap: `${Math.max(3, config.itemGap)}px` }}
      >
        {orderedItems.map((item) => {
          const active = isItemActive(item);
          const hasChildren =
            modules.showSubmenus && item.children && item.children.length > 0;
          const isExpanded = expandedGroupIds.includes(item.id);
          const parentHighlighted = active || isExpanded;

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
                  className={`ot-item justify-center ${active ? 'ot-item-active' : ''}`}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: config.itemRadius,
                    color: active
                      ? resolvedColors.activeText
                      : resolvedColors.mutedText,
                  }}
                >
                  <DynamicIcon
                    name={item.icon}
                    pack={config.iconPack}
                    size={config.iconSize}
                    strokeWidth={
                      active
                        ? Math.min(2.4, config.iconStroke + 0.2)
                        : config.iconStroke
                    }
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
                className={`ot-item ${parentHighlighted ? 'ot-item-active' : ''}`}
                style={{
                  padding: DENSITY_PAD[config.density],
                  borderRadius: config.itemRadius,
                  color: parentHighlighted
                    ? resolvedColors.activeText
                    : resolvedColors.text,
                  fontWeight: parentHighlighted ? 600 : config.fontWeight,
                }}
              >
                <span
                  className="mr-3 flex items-center"
                  style={{
                    color: parentHighlighted
                      ? resolvedColors.activeText
                      : resolvedColors.mutedText,
                  }}
                >
                  <DynamicIcon
                    name={item.icon}
                    pack={config.iconPack}
                    size={config.iconSize}
                    strokeWidth={
                      parentHighlighted
                        ? Math.min(2.3, config.iconStroke + 0.15)
                        : config.iconStroke
                    }
                  />
                </span>
                <span className="flex-1 truncate">{item.label}</span>

                {/* Quick Add + Counter Badges (1:1 Reference 03 Schedules/Orders) */}
                <div className="flex items-center gap-1.5 ml-2">
                  {item.hasQuickAdd && (
                    <span
                      role="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.stopPropagation();
                        onQuickAction?.(`New ${item.label.slice(0, -1)} item created`);
                      }}
                      className="w-6 h-6 rounded-full flex items-center justify-center transition-colors hover:bg-black/5"
                      style={{
                        border: `1.5px solid ${resolvedColors.border}`,
                        color: resolvedColors.mutedText,
                      }}
                      title={`Add ${item.label}`}
                    >
                      <DynamicIcon
                        name="plus"
                        pack={config.iconPack}
                        size={12}
                        strokeWidth={2}
                      />
                    </span>
                  )}

                  {renderBadge(item)}

                  {hasChildren && (
                    <span
                      className="ml-0.5 flex items-center transition-transform duration-150"
                      style={{
                        color: parentHighlighted
                          ? resolvedColors.activeText
                          : resolvedColors.mutedText,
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
                </div>
              </button>

              {/* Curved L-Connector Tree Submenu */}
              {hasChildren && isExpanded && (
                <div className="ot-tree-list">
                  {item.children!.map((sub) => {
                    const subActive = activeItemId === sub.id;
                    return (
                      <div key={sub.id} className="ot-tree-branch">
                        <button
                          type="button"
                          onClick={() => onSelectItem(sub.id)}
                          className={`ot-subitem ${subActive ? 'ot-subitem-active' : ''}`}
                          style={{
                            borderRadius: config.itemRadius,
                            color: subActive
                              ? resolvedColors.activeText
                              : resolvedColors.mutedText,
                            fontWeight: subActive ? 600 : config.fontWeight,
                          }}
                        >
                          <span className="truncate">{sub.label}</span>
                          {subActive && (
                            <span style={{ color: resolvedColors.activeText }}>
                              <DynamicIcon
                                name="chevronRight"
                                pack={config.iconPack}
                                size={15}
                                strokeWidth={2}
                              />
                            </span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
};
