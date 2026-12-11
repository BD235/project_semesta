import React, { useState } from 'react';
import {
  X,
  Layers,
  Shapes,
  Type,
  Palette,
  LayoutTemplate,
  Sliders,
  RotateCcw,
  Copy,
  Check,
} from 'lucide-react';
import { useSidebarConfig } from '../context/SidebarConfigContext';
import {
  CURATED_COLOR_PALETTES,
  SIDEBAR_VARIANTS,
} from '../sidebars';
import {
  CustomizerTabId,
  DensityId,
  FontFamilyId,
  IconPackId,
  ShadowLevel,
  SidebarColors,
  SidebarModulesConfig,
} from '../types/sidebar';
import { DynamicIcon } from './DynamicIcon';

const TABS: Array<{
  id: CustomizerTabId;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
}> = [
  { id: 'design', label: 'Desain', icon: Layers },
  { id: 'icons', label: 'Ikon', icon: Shapes },
  { id: 'typography', label: 'Font', icon: Type },
  { id: 'colors', label: 'Warna', icon: Palette },
  { id: 'layout', label: 'Layout', icon: LayoutTemplate },
  { id: 'modules', label: 'Modul', icon: Sliders },
];

const ICON_PACKS: Array<{ id: IconPackId; name: string; desc: string }> = [
  { id: 'lucide', name: 'Lucide', desc: 'Clean geometric stroke' },
  { id: 'tabler', name: 'Tabler Icons', desc: 'Rounded crisp Swiss stroke' },
  { id: 'phosphor-regular', name: 'Phosphor Regular', desc: 'Balanced modern outline' },
  { id: 'phosphor-duotone', name: 'Phosphor Duotone', desc: 'Dual-tone layered depth' },
  { id: 'phosphor-fill', name: 'Phosphor Fill', desc: 'Solid high-contrast glyph' },
];

const FONT_FAMILIES: Array<{ id: FontFamilyId; tag: string }> = [
  { id: 'Inter', tag: 'Neutral' },
  { id: 'Plus Jakarta Sans', tag: 'Geometric' },
  { id: 'DM Sans', tag: 'Clean' },
  { id: 'Outfit', tag: 'Display' },
  { id: 'Space Grotesk', tag: 'Sharp' },
  { id: 'JetBrains Mono', tag: 'Mono' },
];

const COLOR_FIELDS: Array<{ key: keyof SidebarColors; label: string }> = [
  { key: 'bg', label: 'Background' },
  { key: 'surface', label: 'Card / Surface' },
  { key: 'activeBg', label: 'Active Item Bg' },
  { key: 'activeText', label: 'Active Text' },
  { key: 'hoverBg', label: 'Hover Bg' },
  { key: 'text', label: 'Primary Text' },
  { key: 'mutedText', label: 'Muted / Icons' },
  { key: 'accent', label: 'Accent Color' },
  { key: 'border', label: 'Border / Hairline' },
  { key: 'badgeBg', label: 'Badge Bg' },
];

const MODULE_TOGGLES: Array<{
  key: keyof SidebarModulesConfig;
  label: string;
  desc: string;
}> = [
  { key: 'showSearch', label: 'Search Bar', desc: 'Input pencarian cepat menu' },
  { key: 'showBadges', label: 'Counter Badges', desc: 'Angka notifikasi (12, 8, 3)' },
  { key: 'showSubmenus', label: 'Submenu Tree', desc: 'Cabang accordion / L-tree / timeline' },
  { key: 'showThemeToggle', label: 'Theme Switcher', desc: 'Switch Light / Dark di sidebar' },
  { key: 'showProfile', label: 'Profile Footer', desc: 'Kartu akun user & popover menu' },
  { key: 'showCollapsedTooltips', label: 'Collapsed Tooltips', desc: 'Tooltip melayang saat rail kecil' },
];

const RangeRow: React.FC<{
  label: string;
  valueLabel: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (val: number) => void;
}> = ({ label, valueLabel, value, min, max, step = 1, onChange }) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between text-xs">
      <span className="font-medium text-zinc-700">{label}</span>
      <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-700">
        {valueLabel}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full accent-zinc-900 cursor-pointer h-1.5 bg-zinc-200 rounded-lg"
    />
  </div>
);

export const CustomizerDrawer: React.FC = () => {
  const {
    config,
    resolvedColors,
    customizerOpen,
    customizerTab,
    setCustomizerOpen,
    openCustomizerAtTab,
    selectVariant,
    updateConfig,
    updateModules,
    updateCustomColor,
    applyColorPalette,
    resetToOriginal,
    triggerToast,
  } = useSidebarConfig();

  const [copiedKind, setCopiedKind] = useState<'json' | 'css' | null>(null);

  if (!customizerOpen) return null;

  const copyText = async (kind: 'json' | 'css') => {
    const content =
      kind === 'json'
        ? JSON.stringify({ ...config, resolvedColors }, null, 2)
        : [
            ':root {',
            `  --sidebar-width: ${config.width}px;`,
            `  --sidebar-collapsed-width: ${config.collapsedWidth}px;`,
            `  --sidebar-font-family: '${config.fontFamily}', sans-serif;`,
            `  --sidebar-font-size: ${config.fontSize}px;`,
            `  --sidebar-outer-radius: ${config.outerRadius}px;`,
            `  --sidebar-item-radius: ${config.itemRadius}px;`,
            `  --sidebar-bg: ${resolvedColors.bg};`,
            `  --sidebar-surface: ${resolvedColors.surface};`,
            `  --sidebar-active-bg: ${resolvedColors.activeBg};`,
            `  --sidebar-active-text: ${resolvedColors.activeText};`,
            `  --sidebar-text: ${resolvedColors.text};`,
            `  --sidebar-muted: ${resolvedColors.mutedText};`,
            `  --sidebar-accent: ${resolvedColors.accent};`,
            `  --sidebar-border: ${resolvedColors.border};`,
            '}',
          ].join('\n');

    try {
      await navigator.clipboard.writeText(content);
      setCopiedKind(kind);
      triggerToast(
        kind === 'json'
          ? 'Config JSON disalin'
          : 'CSS Variables disalin'
      );
      setTimeout(() => setCopiedKind(null), 1800);
    } catch {
      triggerToast('Gagal menyalin ke clipboard');
    }
  };

  return (
    <aside className="w-[360px] shrink-0 h-full bg-white border-l border-zinc-200 flex flex-col z-30">
      {/* Drawer Header */}
      <div className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between">
        <div>
          <h2 className="text-[13px] font-semibold text-zinc-900">
            Pengaturan Sidebar
          </h2>
          <p className="text-[11px] text-zinc-500">
            Desain, ikon, tipografi, warna & layout
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCustomizerOpen(false)}
          className="w-7 h-7 rounded-md hover:bg-zinc-100 text-zinc-500 hover:text-zinc-900 flex items-center justify-center transition-colors cursor-pointer"
          title="Tutup pengaturan"
        >
          <X size={15} />
        </button>
      </div>

      {/* 6 Navigation Tabs */}
      <div className="px-3 py-2 border-b border-zinc-200 grid grid-cols-6 gap-1 bg-zinc-50">
        {TABS.map((tab) => {
          const IconComp = tab.icon;
          const active = customizerTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => openCustomizerAtTab(tab.id)}
              className={`py-1.5 px-1 rounded-md flex flex-col items-center gap-1 text-[10.5px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-white text-zinc-900 shadow-2xs border border-zinc-200 font-semibold'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              <IconComp size={13.5} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto studio-scroll p-4 space-y-5">
        {/* TAB 1: DESAIN */}
        {customizerTab === 'design' && (
          <>
            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Pilih Sidebar (4 Folder)
              </div>
              <div className="space-y-2">
                {SIDEBAR_VARIANTS.map((v, idx) => {
                  const active = config.variant === v.id;
                  const palette =
                    v.defaultMode === 'dark' ? v.darkTokens : v.lightTokens;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => selectVariant(v.id)}
                      className={`w-full p-2.5 rounded-xl border text-left transition-colors cursor-pointer flex items-start gap-3 ${
                        active
                          ? 'border-zinc-900 bg-zinc-50'
                          : 'border-zinc-200 hover:border-zinc-300 bg-white'
                      }`}
                    >
                      <div
                        className="w-9 h-10 rounded-lg border shrink-0 p-1.5 flex flex-col justify-between"
                        style={{
                          backgroundColor: palette.bg,
                          borderColor: palette.border,
                        }}
                      >
                        <div
                          className="w-3 h-3 rounded-xs"
                          style={{ backgroundColor: palette.accent }}
                        />
                        <div className="space-y-1">
                          <div
                            className="h-1 w-full rounded"
                            style={{ backgroundColor: palette.activeText, opacity: 0.55 }}
                          />
                          <div
                            className="h-1 w-4/5 rounded"
                            style={{ backgroundColor: palette.mutedText, opacity: 0.35 }}
                          />
                        </div>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-zinc-900">
                            0{idx + 1}. {v.name}
                          </span>
                          <span className="text-[10px] font-mono text-zinc-400">
                            {v.defaultMode}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-500 mt-0.5 leading-snug">
                          {v.tagline}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-zinc-100">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Mode & Posisi
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => updateConfig('collapsed', false)}
                  className={`py-1.5 px-3 rounded-lg text-xs font-medium border cursor-pointer ${
                    !config.collapsed
                      ? 'bg-zinc-900 text-white border-zinc-900'
                      : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                  }`}
                >
                  Expanded
                </button>
                <button
                  type="button"
                  onClick={() => updateConfig('collapsed', true)}
                  className={`py-1.5 px-3 rounded-lg text-xs font-medium border cursor-pointer ${
                    config.collapsed
                      ? 'bg-zinc-900 text-white border-zinc-900'
                      : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                  }`}
                >
                  Collapsed Rail
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => updateConfig('placement', 'floating')}
                  className={`py-1.5 px-3 rounded-lg text-xs font-medium border cursor-pointer ${
                    config.placement === 'floating'
                      ? 'bg-zinc-900 text-white border-zinc-900'
                      : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                  }`}
                >
                  Floating Card
                </button>
                <button
                  type="button"
                  onClick={() => updateConfig('placement', 'docked')}
                  className={`py-1.5 px-3 rounded-lg text-xs font-medium border cursor-pointer ${
                    config.placement === 'docked'
                      ? 'bg-zinc-900 text-white border-zinc-900'
                      : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                  }`}
                >
                  Docked Full
                </button>
              </div>
            </div>

            <div className="space-y-3 pt-3 border-t border-zinc-100">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Identitas Brand
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-700">
                  Nama Brand
                </label>
                <input
                  type="text"
                  value={config.brandName}
                  onChange={(e) => updateConfig('brandName', e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-zinc-200 text-xs text-zinc-900 focus:outline-none focus:border-zinc-900"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-700">
                  Sub-label / Domain
                </label>
                <input
                  type="text"
                  value={config.brandSubtitle}
                  onChange={(e) => updateConfig('brandSubtitle', e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-zinc-200 text-xs text-zinc-900 focus:outline-none focus:border-zinc-900"
                />
              </div>
            </div>
          </>
        )}

        {/* TAB 2: IKON */}
        {customizerTab === 'icons' && (
          <>
            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Paket Ikon
              </div>
              <div className="space-y-2">
                {ICON_PACKS.map((pack) => {
                  const active = config.iconPack === pack.id;
                  return (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() => updateConfig('iconPack', pack.id)}
                      className={`w-full p-2.5 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                        active
                          ? 'border-zinc-900 bg-zinc-50'
                          : 'border-zinc-200 hover:border-zinc-300 bg-white'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-semibold text-zinc-900">
                          {pack.name}
                        </div>
                        <div className="text-[11px] text-zinc-500">
                          {pack.desc}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 text-zinc-700 bg-zinc-100 px-2 py-1.5 rounded-lg">
                        <DynamicIcon name="dashboard" pack={pack.id} size={15} />
                        <DynamicIcon name="analytics" pack={pack.id} size={15} />
                        <DynamicIcon name="bell" pack={pack.id} size={15} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4 pt-3 border-t border-zinc-100">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Ukuran & Stroke
              </div>
              <RangeRow
                label="Ukuran Ikon"
                valueLabel={`${config.iconSize}px`}
                value={config.iconSize}
                min={14}
                max={24}
                step={1}
                onChange={(v) => updateConfig('iconSize', v)}
              />
              <RangeRow
                label="Ketebalan Stroke"
                valueLabel={`${config.iconStroke.toFixed(2)}px`}
                value={config.iconStroke}
                min={1.25}
                max={2.5}
                step={0.25}
                onChange={(v) => updateConfig('iconStroke', v)}
              />
            </div>
          </>
        )}

        {/* TAB 3: FONT */}
        {customizerTab === 'typography' && (
          <>
            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Jenis Font
              </div>
              <div className="grid grid-cols-1 gap-2">
                {FONT_FAMILIES.map((f) => {
                  const active = config.fontFamily === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => updateConfig('fontFamily', f.id)}
                      className={`w-full px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between ${
                        active
                          ? 'border-zinc-900 bg-zinc-50'
                          : 'border-zinc-200 hover:border-zinc-300 bg-white'
                      }`}
                    >
                      <span
                        className="text-sm font-semibold text-zinc-900"
                        style={{ fontFamily: `'${f.id}', sans-serif` }}
                      >
                        {f.id}
                      </span>
                      <span className="text-[11px] text-zinc-500">{f.tag}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4 pt-3 border-t border-zinc-100">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Skala & Bobot Teks
              </div>
              <RangeRow
                label="Ukuran Font"
                valueLabel={`${config.fontSize}px`}
                value={config.fontSize}
                min={12}
                max={17}
                step={0.5}
                onChange={(v) => updateConfig('fontSize', v)}
              />

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-zinc-700">
                  Ketebalan Font (Weight)
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {([400, 500, 600] as const).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => updateConfig('fontWeight', w)}
                      className={`py-1.5 rounded-lg border text-xs cursor-pointer ${
                        config.fontWeight === w
                          ? 'bg-zinc-900 text-white border-zinc-900 font-semibold'
                          : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                      }`}
                    >
                      {w === 400 ? 'Regular' : w === 500 ? 'Medium' : 'Semibold'}
                    </button>
                  ))}
                </div>
              </div>

              <RangeRow
                label="Letter Spacing"
                valueLabel={`${config.letterSpacing.toFixed(2)}em`}
                value={config.letterSpacing}
                min={-0.03}
                max={0.05}
                step={0.01}
                onChange={(v) => updateConfig('letterSpacing', v)}
              />
            </div>
          </>
        )}

        {/* TAB 4: WARNA */}
        {customizerTab === 'colors' && (
          <>
            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Mode Warna
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { id: 'preset', label: '1:1 Asli' },
                    { id: 'light', label: 'Light' },
                    { id: 'dark', label: 'Dark' },
                    { id: 'custom', label: 'Custom' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => updateConfig('colorMode', m.id)}
                    className={`py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                      config.colorMode === m.id
                        ? 'bg-zinc-900 text-white border-zinc-900'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-zinc-100">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Palet Warna Instan
              </div>
              <div className="grid grid-cols-2 gap-2">
                {CURATED_COLOR_PALETTES.map((p) => {
                  const active =
                    config.colorMode === 'custom' &&
                    config.colorPresetId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyColorPalette(p.id, p.colors)}
                      className={`p-2 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-2.5 ${
                        active
                          ? 'border-zinc-900 bg-zinc-50'
                          : 'border-zinc-200 hover:border-zinc-300 bg-white'
                      }`}
                    >
                      <div className="flex -space-x-1 shrink-0">
                        <span
                          className="w-4 h-4 rounded-full border border-black/10"
                          style={{ backgroundColor: p.colors.bg }}
                        />
                        <span
                          className="w-4 h-4 rounded-full border border-black/10"
                          style={{ backgroundColor: p.colors.accent }}
                        />
                      </div>
                      <span className="text-[11.5px] font-medium text-zinc-800 truncate">
                        {p.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-zinc-100">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Color Picker Detail
              </div>
              <div className="grid grid-cols-2 gap-2">
                {COLOR_FIELDS.map((field) => {
                  const val = resolvedColors[field.key];
                  const hexVal = val.startsWith('#') ? val.slice(0, 7) : '#FFFFFF';
                  return (
                    <label
                      key={field.key}
                      className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-zinc-200 bg-white cursor-pointer hover:border-zinc-300"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-zinc-700 truncate">
                          {field.label}
                        </div>
                        <div className="text-[10px] font-mono text-zinc-400 uppercase">
                          {hexVal}
                        </div>
                      </div>
                      <input
                        type="color"
                        value={hexVal}
                        onChange={(e) =>
                          updateCustomColor(field.key, e.target.value)
                        }
                        className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent p-0"
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* TAB 5: LAYOUT */}
        {customizerTab === 'layout' && (
          <>
            <div className="space-y-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Dimensi & Spasi
              </div>
              <RangeRow
                label="Lebar Sidebar (Expanded)"
                valueLabel={`${config.width}px`}
                value={config.width}
                min={220}
                max={320}
                step={2}
                onChange={(v) => updateConfig('width', v)}
              />
              <RangeRow
                label="Lebar Rail (Collapsed)"
                valueLabel={`${config.collapsedWidth}px`}
                value={config.collapsedWidth}
                min={60}
                max={88}
                step={2}
                onChange={(v) => updateConfig('collapsedWidth', v)}
              />
              <RangeRow
                label="Jarak Antar Item"
                valueLabel={`${config.itemGap}px`}
                value={config.itemGap}
                min={2}
                max={10}
                step={1}
                onChange={(v) => updateConfig('itemGap', v)}
              />

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-zinc-700">
                  Kepadatan (Density)
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'compact', label: 'Compact' },
                      { id: 'comfortable', label: 'Normal' },
                      { id: 'spacious', label: 'Spacious' },
                    ] as Array<{ id: DensityId; label: string }>
                  ).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => updateConfig('density', d.id)}
                      className={`py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                        config.density === d.id
                          ? 'bg-zinc-900 text-white border-zinc-900'
                          : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-3 border-t border-zinc-100">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Radius & Elevasi
              </div>
              <RangeRow
                label="Radius Kontainer Luar"
                valueLabel={`${config.outerRadius}px`}
                value={config.outerRadius}
                min={0}
                max={28}
                step={1}
                onChange={(v) => updateConfig('outerRadius', v)}
              />
              <RangeRow
                label="Radius Item Aktif"
                valueLabel={`${config.itemRadius}px`}
                value={config.itemRadius}
                min={4}
                max={20}
                step={1}
                onChange={(v) => updateConfig('itemRadius', v)}
              />

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-zinc-700">
                  Bayangan (Shadow)
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    ['none', 'subtle', 'medium', 'floating'] as ShadowLevel[]
                  ).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => updateConfig('shadow', s)}
                      className={`py-1.5 rounded-lg border text-[11px] capitalize font-medium cursor-pointer ${
                        config.shadow === s
                          ? 'bg-zinc-900 text-white border-zinc-900'
                          : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {/* TAB 6: MODUL & EXPORT */}
        {customizerTab === 'modules' && (
          <>
            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Toggle Modul Sidebar
              </div>
              <div className="space-y-2">
                {MODULE_TOGGLES.map((mod) => {
                  const enabled = config.modules[mod.key];
                  return (
                    <label
                      key={mod.key}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-zinc-200 bg-white cursor-pointer hover:border-zinc-300"
                    >
                      <div>
                        <div className="text-xs font-semibold text-zinc-800">
                          {mod.label}
                        </div>
                        <div className="text-[11px] text-zinc-500">
                          {mod.desc}
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        onClick={() => updateModules({ [mod.key]: !enabled })}
                        className={`w-9 h-5 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                          enabled ? 'bg-zinc-900' : 'bg-zinc-200'
                        }`}
                      >
                        <span
                          className={`block w-4 h-4 rounded-full bg-white shadow-2xs transition-transform ${
                            enabled ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-zinc-100">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Export Token
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => copyText('json')}
                  className="py-2 px-3 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-800 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedKind === 'json' ? (
                    <Check size={13.5} className="text-emerald-600" />
                  ) : (
                    <Copy size={13.5} />
                  )}
                  Copy JSON
                </button>
                <button
                  type="button"
                  onClick={() => copyText('css')}
                  className="py-2 px-3 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-800 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedKind === 'css' ? (
                    <Check size={13.5} className="text-emerald-600" />
                  ) : (
                    <Copy size={13.5} />
                  )}
                  Copy CSS Vars
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Persistent Drawer Footer */}
      <div className="p-3.5 border-t border-zinc-200 bg-zinc-50">
        <button
          type="button"
          onClick={resetToOriginal}
          className="w-full py-2 px-3 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-xs font-medium text-zinc-700 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <RotateCcw size={13.5} />
          <span>Reset ke Desain 1:1 Original</span>
        </button>
      </div>
    </aside>
  );
};
