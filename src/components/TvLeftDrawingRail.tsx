import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ALL_SUB_TOOLS_MAP,
  DEFAULT_CUSTOM_FIB_LEVELS,
  DRAWING_TEMPLATES_STORAGE_KEY,
  ICON_PICKER_CATEGORIES,
  LEFT_RAIL_SLOTS,
  SUB_TOOLS_BY_SLOT,
  TV_COLOR_SWATCH_ROWS,
  TV_DRAWING_COLORS,
  TV_ICONS,
  createDefaultStyleForTool,
  type ActiveToolId,
  type ChartAnchor,
  type ChartDrawing,
  type DrawingStyle,
  type HideOptionsState,
  type LeftSlotId,
  type LineDashMode,
  type MagnetStrength,
  type SavedDrawingTemplate,
  type SubToolMeta,
} from './tvDrawingCatalog';

/* ==========================================================================
   1. Left 52px TradingView Drawing Toolbar + 11 Anchored Flyout Menus
      Matched pixel-for-pixel against live https://my.xm.com/markets:
      - Popover surface: #262626, border #383838, dividers #363636
      - Active flyout row: solid #f2f2f2 fill with #131722 text/icon
      - Hovered flyout row: #323232
      - Hovered left-rail tool button: #2a2a2a; open-flyout button + '>' arrow: #303030
      - Active tool (Cross, Trend Line, etc.): transparent bg + #2962ff icon
      - Active toggle (Magnet, Stay in Drawing Mode, Lock, Hide): solid #2962ff 30x30/34x34 fill + #ffffff icon
   ========================================================================== */

export interface TvLeftDrawingRailProps {
  collapsed: boolean;
  onToggleCollapsed: (collapsed: boolean) => void;
  activeTool: ActiveToolId;
  onSelectTool: (tool: ActiveToolId) => void;
  selectedIconGlyph: string;
  onSelectIconGlyph: (glyph: string) => void;
  canZoomOut: boolean;
  onZoomOut: () => void;
  magnetEnabled: boolean;
  magnetStrength: MagnetStrength;
  onToggleMagnet: () => void;
  onSelectMagnetStrength: (strength: MagnetStrength) => void;
  stayInDrawingMode: boolean;
  onToggleStayInDrawingMode: () => void;
  lockDrawings: boolean;
  onToggleLockDrawings: () => void;
  hideOptions: HideOptionsState;
  onTogglePrimaryHide: () => void;
  onUpdateHideOptions: (next: HideOptionsState) => void;
  drawingsCount: number;
  indicatorsCount: number;
  onRemoveDrawings: () => void;
  onRemoveIndicators: () => void;
  onRemoveBoth: () => void;
  favoriteTools: ActiveToolId[];
  onToggleFavoriteTool: (toolId: ActiveToolId) => void;
}

export const TvLeftDrawingRail: React.FC<TvLeftDrawingRailProps> = ({
  collapsed,
  onToggleCollapsed,
  activeTool,
  onSelectTool,
  selectedIconGlyph,
  onSelectIconGlyph,
  canZoomOut,
  onZoomOut,
  magnetEnabled,
  magnetStrength,
  onToggleMagnet,
  onSelectMagnetStrength,
  stayInDrawingMode,
  onToggleStayInDrawingMode,
  lockDrawings,
  onToggleLockDrawings,
  hideOptions,
  onTogglePrimaryHide,
  onUpdateHideOptions,
  drawingsCount,
  indicatorsCount,
  onRemoveDrawings,
  onRemoveIndicators,
  onRemoveBoth,
  favoriteTools,
  onToggleFavoriteTool,
}) => {
  const railHostRef = useRef<HTMLDivElement | null>(null);
  const [hoveredSlot, setHoveredSlot] = useState<LeftSlotId | null>(null);
  const [openFlyout, setOpenFlyout] = useState<{ slotId: LeftSlotId; top: number } | null>(null);
  const [slotMemory, setSlotMemory] = useState<Partial<Record<LeftSlotId, ActiveToolId>>>({});
  const [iconBottomTab, setIconBottomTab] = useState<'emojis' | 'stickers' | 'icons'>('emojis');
  const [iconTopGroupIdx, setIconTopGroupIdx] = useState<number>(0);

  const activeMeta = ALL_SUB_TOOLS_MAP[activeTool];
  const effectiveSlotMemory = useMemo(() => {
    if (!activeMeta) return slotMemory;
    if (slotMemory[activeMeta.slotId] === activeTool) return slotMemory;
    return { ...slotMemory, [activeMeta.slotId]: activeTool };
  }, [activeMeta, activeTool, slotMemory]);

  useEffect(() => {
    if (!openFlyout) return;
    const onDocDown = (e: MouseEvent) => {
      if (railHostRef.current && !railHostRef.current.contains(e.target as Node)) {
        setOpenFlyout(null);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenFlyout(null);
    };
    document.addEventListener('mousedown', onDocDown);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocDown);
      window.removeEventListener('keydown', onEsc);
    };
  }, [openFlyout]);

  const toggleSlotFlyout = (slotId: LeftSlotId, rowEl: HTMLElement | null) => {
    setOpenFlyout((curr) => {
      if (curr?.slotId === slotId) return null;
      const hostRect = railHostRef.current?.getBoundingClientRect();
      const rowRect = rowEl?.getBoundingClientRect();
      const rawTop = hostRect && rowRect ? rowRect.top - hostRect.top : 8;
      const estHeight =
        slotId === 'icons'
          ? 420
          : slotId === 'hide'
            ? 148
            : slotId === 'trash'
              ? 116
              : slotId === 'magnet'
                ? 96
                : slotId === 'cursors'
                  ? 226
                  : 380;
      const maxTop = hostRect ? Math.max(4, hostRect.height - estHeight - 8) : rawTop;
      return { slotId, top: Math.max(4, Math.min(rawTop, maxTop)) };
    });
  };

  const anyHidden = hideOptions.drawings || hideOptions.indicators || hideOptions.positionsOrders;
  const allHidden = hideOptions.drawings && hideOptions.indicators && hideOptions.positionsOrders;

  const pickerCategoriesForBottomTab = useMemo(() => {
    if (iconBottomTab === 'emojis') return [ICON_PICKER_CATEGORIES[2], ICON_PICKER_CATEGORIES[0]];
    if (iconBottomTab === 'stickers') return [ICON_PICKER_CATEGORIES[0], ICON_PICKER_CATEGORIES[1]];
    return [ICON_PICKER_CATEGORIES[1], ICON_PICKER_CATEGORIES[3]];
  }, [iconBottomTab]);

  const activePickerCategory =
    pickerCategoriesForBottomTab[iconTopGroupIdx % pickerCategoriesForBottomTab.length] ??
    ICON_PICKER_CATEGORIES[0];

  if (collapsed) {
    return (
      <button
        type="button"
        title="Show Drawings Toolbar"
        aria-label="Show Drawings Toolbar"
        onClick={() => onToggleCollapsed(false)}
        className="hidden sm:flex absolute left-0 bottom-[43px] w-[9px] h-[27px] rounded-r-[4px] bg-[#0f172a] border border-l-0 border-[#26334c] hover:bg-[#2a2a2a] items-center justify-center text-[#94a3b8] hover:text-white cursor-pointer z-30"
      >
        <svg viewBox="0 0 9 27" className="w-[9px] h-[27px] block" fill="none">
          <path
            d="M3.5 10l2 3.5-2 3.5"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    );
  }

  return (
    <>
      <div ref={railHostRef} className="hidden sm:flex relative w-[52px] shrink-0 bg-[#0f172a] z-30">
        <div className="w-full h-full pt-[6px] pb-[16px] flex flex-col items-center justify-start gap-[2px] text-[#d1d4dc] overflow-y-auto no-scrollbar">
          {LEFT_RAIL_SLOTS.map((slot, idx) => {
            const prevGroup = idx > 0 ? LEFT_RAIL_SLOTS[idx - 1].group : slot.group;
            const rememberedId = effectiveSlotMemory[slot.slotId] ?? slot.defaultToolId;
            const rememberedMeta: SubToolMeta | undefined = rememberedId
              ? ALL_SUB_TOOLS_MAP[rememberedId]
              : undefined;

            const displayLabel =
              slot.slotId === 'trash'
                ? `Remove ${drawingsCount} drawings`
                : slot.slotId === 'magnet'
                  ? magnetStrength === 'strong'
                    ? 'Strong Magnet'
                    : slot.label
                  : rememberedMeta?.label ?? slot.label;

            const displayIcon =
              slot.slotId === 'magnet'
                ? magnetStrength === 'strong'
                  ? TV_ICONS.strongMagnet
                  : TV_ICONS.weakMagnet
                : rememberedMeta?.icon ?? slot.defaultIcon;

            const isToggleSlot =
              slot.slotId === 'magnet' ||
              slot.slotId === 'stay-draw' ||
              slot.slotId === 'lock' ||
              slot.slotId === 'hide';

            const isActive =
              slot.slotId === 'magnet'
                ? magnetEnabled
                : slot.slotId === 'stay-draw'
                  ? stayInDrawingMode
                  : slot.slotId === 'lock'
                    ? lockDrawings
                    : slot.slotId === 'hide'
                      ? anyHidden
                      : slot.slotId === 'trash'
                        ? false
                        : rememberedId !== undefined && activeTool === rememberedId;

            const isFlyoutOpen = openFlyout?.slotId === slot.slotId;
            const showFlyoutTrigger =
              Boolean(slot.flyoutLabel) && (hoveredSlot === slot.slotId || isFlyoutOpen);

            // Exact live XM button styling:
            // - Active Group 3 Toggle (Stay in Drawing Mode, Magnet, Lock, Hide): solid #2962ff square with pure white icon (step_286_shot_1)
            // - Active Tool (Cross, Trend Line, etc.): transparent bg (or #303030 while flyout open) + #2962ff icon
            // - Inactive button: #d1d4dc icon + neutral #2a2a2a hover pill (#303030 while flyout open)
            const btnStyleClass =
              isToggleSlot && isActive
                ? 'bg-[#2962ff] hover:bg-[#1e53e5] text-white'
                : isFlyoutOpen
                  ? isActive
                    ? 'bg-[#303030] text-[#2962ff]'
                    : 'bg-[#303030] text-white'
                  : isActive
                    ? 'bg-transparent hover:bg-[#2a2a2a] text-[#2962ff]'
                    : 'bg-transparent hover:bg-[#2a2a2a] text-[#d1d4dc] hover:text-white';

            return (
              <React.Fragment key={slot.slotId}>
                {idx > 0 && slot.group !== prevGroup && (
                  <div className="w-[32px] h-[1px] bg-[#222f46] my-[4.5px] shrink-0" />
                )}

                <div
                  onMouseEnter={() => setHoveredSlot(slot.slotId)}
                  onMouseLeave={() => setHoveredSlot((s) => (s === slot.slotId ? null : s))}
                  className="relative w-full h-[36px] flex items-center justify-center shrink-0"
                >
                  <button
                    type="button"
                    title={displayLabel}
                    aria-label={displayLabel}
                    aria-pressed={isActive}
                    onClick={(e) => {
                      if (slot.slotId === 'trash') {
                        onRemoveDrawings();
                        setOpenFlyout(null);
                        return;
                      }
                      if (slot.slotId === 'magnet') {
                        onToggleMagnet();
                        return;
                      }
                      if (slot.slotId === 'stay-draw') {
                        onToggleStayInDrawingMode();
                        return;
                      }
                      if (slot.slotId === 'lock') {
                        onToggleLockDrawings();
                        return;
                      }
                      if (slot.slotId === 'hide') {
                        onTogglePrimaryHide();
                        return;
                      }
                      if (slot.slotId === 'icons') {
                        onSelectTool('icon-stamp');
                        toggleSlotFlyout('icons', e.currentTarget.parentElement);
                        return;
                      }
                      if (rememberedId) {
                        setSlotMemory((prev) => ({ ...prev, [slot.slotId]: rememberedId }));
                        onSelectTool(rememberedId);
                        setOpenFlyout(null);
                      }
                    }}
                    className="w-full h-[36px] flex items-center justify-center cursor-pointer shrink-0 bg-transparent p-0 border-0"
                  >
                    <div
                      className={`w-[34px] h-[34px] rounded-[4px] flex items-center justify-center transition-colors shrink-0 ${btnStyleClass}`}
                    >
                      {displayIcon}
                    </div>
                  </button>

                  {/* Verbatim TradingView 11x34 Right-Edge '>' Flyout Trigger (step_281.json) */}
                  {slot.flyoutLabel && (
                    <button
                      type="button"
                      title={slot.flyoutLabel}
                      aria-label={slot.flyoutLabel}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSlotFlyout(slot.slotId, e.currentTarget.parentElement);
                      }}
                      className={`absolute right-0 top-[1px] w-[11px] h-[34px] rounded-l-[3px] flex items-center justify-center transition-all cursor-pointer ${
                        isFlyoutOpen
                          ? 'opacity-100 bg-[#303030] text-[#d1d4dc]'
                          : showFlyoutTrigger
                            ? 'opacity-100 text-[#9ca3af] hover:text-white hover:bg-[#2a2a2a]'
                            : 'opacity-0 pointer-events-none'
                      }`}
                    >
                      <svg viewBox="0 0 10 16" className="w-[6px] h-[10px] block" fill="currentColor">
                        <path d="M.6 1.4l1.4-1.4 8 8-8 8-1.4-1.4 6.389-6.532-6.389-6.668z" />
                      </svg>
                    </button>
                  )}
                </div>

                {/* Dynamic TradingView 'Zoom Out' Button Below 'Zoom In' */}
                {slot.slotId === 'zoom' && canZoomOut && (
                  <div className="relative w-full h-[36px] flex items-center justify-center shrink-0">
                    <button
                      type="button"
                      title="Zoom Out"
                      aria-label="Zoom Out"
                      onClick={onZoomOut}
                      className="w-full h-[36px] flex items-center justify-center cursor-pointer shrink-0 bg-transparent p-0 border-0"
                    >
                      <div className="w-[34px] h-[34px] rounded-[4px] flex items-center justify-center transition-colors shrink-0 bg-transparent hover:bg-[#2a2a2a] text-[#d1d4dc] hover:text-white">
                        {TV_ICONS.zoomOut}
                      </div>
                    </button>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Verbatim 9x27 Hide Drawings Toolbar '<' Pill */}
        <button
          type="button"
          title="Hide Drawings Toolbar"
          aria-label="Hide Drawings Toolbar"
          onClick={() => onToggleCollapsed(true)}
          className="absolute -right-[3px] bottom-[43px] w-[9px] h-[27px] rounded-l-[4px] bg-[#0f172a] border border-r-0 border-[#26334c] hover:bg-[#2a2a2a] flex items-center justify-center text-[#94a3b8] hover:text-white cursor-pointer z-30"
        >
          <svg viewBox="0 0 9 27" className="w-[9px] h-[27px] block" fill="none">
            <path
              d="M5.5 10l-2 3.5 2 3.5"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {/* === ANCHORED FLYOUT POPOVERS (Exact TradingView #262626 Surface & #f2f2f2 Active Row) === */}
        {openFlyout && (
          <div
            onMouseDown={(e) => e.stopPropagation()}
            style={{ top: openFlyout.top }}
            className="absolute left-[53px] z-50 rounded-[5px] bg-[#262626] border border-[#383838] shadow-[0_10px_28px_rgba(0,0,0,0.62)] text-[13.5px] text-[#e0e3eb] overflow-hidden"
          >
            {/* 1..7: Sub-Tool Category Flyouts (step_276_shot_1 & step_281.png) */}
            {SUB_TOOLS_BY_SLOT[openFlyout.slotId] && (
              <div
                className={`${
                  openFlyout.slotId === 'cursors' ? 'w-[191px]' : 'w-[273px]'
                } max-h-[680px] overflow-y-auto xm-scroll-container py-[6px]`}
              >
                {SUB_TOOLS_BY_SLOT[openFlyout.slotId]!.map((item, i, arr) => {
                  const prevSec = i > 0 ? arr[i - 1].section : undefined;
                  const isDividerOnly = item.section === '__DIVIDER_ONLY__';
                  const showSec = item.section && !isDividerOnly && item.section !== prevSec;
                  const selected = activeTool === item.id;
                  const isFav = favoriteTools.includes(item.id);
                  const allowFav = openFlyout.slotId !== 'cursors';

                  return (
                    <React.Fragment key={item.id}>
                      {isDividerOnly && <div className="my-[6px] h-[1px] bg-[#363636]" />}
                      {showSec && (
                        <>
                          {i > 0 && <div className="my-[6px] h-[1px] bg-[#363636]" />}
                          <div className="h-[24px] px-[12px] flex items-center text-[11px] font-normal uppercase tracking-[0.04em] text-[#8c8c8c]">
                            {item.section}
                          </div>
                        </>
                      )}
                      <div
                        className={`group h-[40px] flex items-center justify-between px-[10px] cursor-pointer transition-colors ${
                          selected
                            ? 'bg-[#f2f2f2] text-[#131722]'
                            : 'text-[#e0e3eb] hover:bg-[#323232] hover:text-white'
                        }`}
                        onClick={() => {
                          setSlotMemory((prev) => ({ ...prev, [openFlyout.slotId]: item.id }));
                          onSelectTool(item.id);
                          setOpenFlyout(null);
                        }}
                      >
                        <div className="flex items-center gap-[10px] min-w-0">
                          <span className={selected ? 'text-[#131722]' : 'text-[#e0e3eb]'}>
                            {item.icon}
                          </span>
                          <span className="truncate text-[13.5px]">{item.label}</span>
                        </div>
                        <div className="flex items-center gap-[6px] shrink-0">
                          {item.shortcut && (
                            <span
                              className={`text-[12px] ${
                                selected ? 'text-[#525252]' : 'text-[#8c8c8c]'
                              }`}
                            >
                              {item.shortcut}
                            </span>
                          )}
                          {allowFav && (
                            <button
                              type="button"
                              aria-label="Add to favorites"
                              title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleFavoriteTool(item.id);
                              }}
                              className={`w-[22px] h-[22px] rounded flex items-center justify-center cursor-pointer transition-opacity ${
                                isFav
                                  ? 'text-[#f59e0b] opacity-100'
                                  : selected
                                    ? 'text-[#525252] opacity-0 group-hover:opacity-100'
                                    : 'text-[#8c8c8c] opacity-0 group-hover:opacity-100 hover:text-white'
                              }`}
                            >
                              <svg viewBox="0 0 18 18" className="w-[15px] h-[15px]" fill={isFav ? 'currentColor' : 'none'}>
                                <path
                                  d="M9 2.2l2.05 4.15 4.58.67-3.31 3.23.78 4.56L9 12.66l-4.1 2.15.78-4.56-3.31-3.23 4.58-.67L9 2.2z"
                                  stroke="currentColor"
                                  strokeWidth="1.25"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            </button>
                          )}
                        </div>
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>
            )}

            {/* 8: Icons / Stickers / Emojis Picker Popover (Matches step_281_shot_2_tv_icon_picker_flyout.png) */}
            {openFlyout.slotId === 'icons' && (
              <div className="w-[332px] bg-[#262626] flex flex-col">
                {/* Top 8 Outline Category Strip */}
                <div className="h-[42px] px-[10px] border-b border-[#363636] flex items-center justify-between text-[#b2b5be]">
                  {[
                    <svg key="c0" viewBox="0 0 20 20" className="w-[18px] h-[18px]" fill="none"><circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.3"/><circle cx="7.5" cy="8.5" r="1" fill="currentColor"/><circle cx="12.5" cy="8.5" r="1" fill="currentColor"/><path d="M7 12.2c.8 1.3 2 1.8 3 1.8s2.2-.5 3-1.8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>,
                    <svg key="c1" viewBox="0 0 20 20" className="w-[18px] h-[18px]" fill="none"><path d="M10 3.5l2 4h4l-3.2 2.6 1.2 4.2L10 11.8l-4 2.5 1.2-4.2L4 7.5h4l2-4z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round"/></svg>,
                    <svg key="c2" viewBox="0 0 20 20" className="w-[18px] h-[18px]" fill="none"><path d="M5 8h9v4.5a4.5 4.5 0 0 1-9 0V8zm9 1h1.5a1.5 1.5 0 0 1 0 3H14" stroke="currentColor" strokeWidth="1.25"/></svg>,
                    <svg key="c3" viewBox="0 0 20 20" className="w-[18px] h-[18px]" fill="none"><circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.25"/><path d="M3.2 10h13.6M10 3.2v13.6" stroke="currentColor" strokeWidth="1.1"/></svg>,
                    <svg key="c4" viewBox="0 0 20 20" className="w-[18px] h-[18px]" fill="none"><path d="M14.5 5.5c-2.5 0-5.5 2-7 4.5l3 3c2.5-1.5 4.5-4.5 4.5-7v-.5h-.5zM6.5 11.5l-2 4 4-2" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round"/></svg>,
                    <svg key="c5" viewBox="0 0 20 20" className="w-[18px] h-[18px]" fill="none"><path d="M10 3.5a4.5 4.5 0 0 1 2.5 8.2V14h-5v-2.3A4.5 4.5 0 0 1 10 3.5zM8 16.2h4" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/></svg>,
                    <svg key="c6" viewBox="0 0 20 20" className="w-[18px] h-[18px]" fill="none"><path d="M10 16s-6-3.8-6-8.2A3.3 3.3 0 0 1 10 5.8a3.3 3.3 0 0 1 6 2c0 4.4-6 8.2-6 8.2z" stroke="currentColor" strokeWidth="1.25"/></svg>,
                    <svg key="c7" viewBox="0 0 20 20" className="w-[18px] h-[18px]" fill="none"><path d="M5.5 16.5v-13M5.5 4.5h9l-2 3 2 3h-9" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"/></svg>,
                  ].map((ic, gIdx) => {
                    const sel = gIdx % pickerCategoriesForBottomTab.length === iconTopGroupIdx % pickerCategoriesForBottomTab.length && gIdx < 4;
                    return (
                      <button
                        key={gIdx}
                        type="button"
                        onClick={() => setIconTopGroupIdx(gIdx)}
                        className={`w-[30px] h-[30px] rounded-[5px] flex items-center justify-center cursor-pointer transition-colors ${
                          sel && gIdx === iconTopGroupIdx
                            ? 'text-white bg-[#363636]'
                            : 'hover:text-white hover:bg-[#323232]'
                        }`}
                      >
                        {ic}
                      </button>
                    );
                  })}
                </div>

                {/* Section Header + Grid */}
                <div className="px-[12px] pt-[10px] pb-[10px] max-h-[296px] overflow-y-auto xm-scroll-container">
                  <div className="text-[11px] uppercase tracking-[0.04em] text-[#8c8c8c] mb-[8px]">
                    {iconBottomTab === 'emojis' && iconTopGroupIdx === 0
                      ? 'SMILES & PEOPLE'
                      : activePickerCategory.label.toUpperCase()}
                  </div>
                  <div className="grid grid-cols-6 gap-[4px]">
                    {ICON_PICKER_CATEGORIES.flatMap((cat) =>
                      cat.id === activePickerCategory.id ? cat.items : []
                    )
                      .concat(
                        ICON_PICKER_CATEGORIES.find((c) => c.id !== activePickerCategory.id)?.items.slice(0, 8) ?? []
                      )
                      .map((it, idx2) => {
                        const active = selectedIconGlyph === it.glyph;
                        return (
                          <button
                            key={`${it.glyph}-${idx2}`}
                            type="button"
                            title={it.name}
                            onClick={() => {
                              onSelectIconGlyph(it.glyph);
                              onSelectTool('icon-stamp');
                              setOpenFlyout(null);
                            }}
                            className={`h-[40px] rounded-[5px] text-[21px] flex items-center justify-center cursor-pointer transition-colors ${
                              active
                                ? 'bg-[#f2f2f2] text-[#131722]'
                                : 'hover:bg-[#343434]'
                            }`}
                          >
                            {it.glyph}
                          </button>
                        );
                      })}
                  </div>
                </div>

                {/* Bottom Emojis | Stickers | Icons Tabs with #2962ff Underline (step_281_shot_2) */}
                <div className="h-[38px] px-[14px] border-t border-[#363636] flex items-center gap-[18px] text-[13px]">
                  {(
                    [
                      ['emojis', 'Emojis'],
                      ['stickers', 'Stickers'],
                      ['icons', 'Icons'],
                    ] as const
                  ).map(([tid, tlabel]) => {
                    const active = iconBottomTab === tid;
                    return (
                      <button
                        key={tid}
                        type="button"
                        onClick={() => {
                          setIconBottomTab(tid);
                          setIconTopGroupIdx(0);
                        }}
                        className={`relative h-full flex items-center cursor-pointer transition-colors ${
                          active
                            ? 'text-[#2962ff] font-medium'
                            : 'text-[#d1d4dc] hover:text-white'
                        }`}
                      >
                        <span>{tlabel}</span>
                        {active && (
                          <span className="absolute left-0 right-0 bottom-0 h-[2.5px] rounded-t bg-[#2962ff]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 11: Magnets Flyout (w-[160px], #262626, #f2f2f2 active row) */}
            {openFlyout.slotId === 'magnet' && (
              <div className="w-[168px] py-[6px]">
                {(
                  [
                    ['weak', 'Weak Magnet', TV_ICONS.weakMagnet],
                    ['strong', 'Strong Magnet', TV_ICONS.strongMagnet],
                  ] as const
                ).map(([mode, lbl, ic]) => {
                  const active = magnetEnabled && magnetStrength === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        onSelectMagnetStrength(mode);
                        setOpenFlyout(null);
                      }}
                      className={`w-full h-[38px] px-[10px] flex items-center gap-[10px] cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#f2f2f2] text-[#131722]'
                          : 'text-[#e0e3eb] hover:bg-[#323232] hover:text-white'
                      }`}
                    >
                      {ic}
                      <span className="text-[13.5px]">{lbl}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* 14: Hide Options Flyout (Exact clean 4-row #262626 menu from step_281_shot_1_tv_hide_options_flyout.png) */}
            {openFlyout.slotId === 'hide' && (
              <div className="w-[190px] py-[6px]">
                {(
                  [
                    ['drawings', 'Hide drawings'],
                    ['indicators', 'Hide indicators'],
                    ['positionsOrders', 'Hide positions & orders'],
                  ] as const
                ).map(([k, lbl]) => {
                  const checked = hideOptions[k];
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        onUpdateHideOptions({ ...hideOptions, [k]: !hideOptions[k] });
                        setOpenFlyout(null);
                      }}
                      className={`w-full h-[32px] px-[14px] flex items-center justify-between text-left text-[13.5px] cursor-pointer transition-colors ${
                        checked
                          ? 'bg-[#f2f2f2] text-[#131722] font-medium'
                          : 'text-[#e0e3eb] hover:bg-[#323232] hover:text-white'
                      }`}
                    >
                      <span>{lbl}</span>
                      {checked && <span>✓</span>}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    const next = !allHidden;
                    onUpdateHideOptions({
                      drawings: next,
                      indicators: next,
                      positionsOrders: next,
                    });
                    setOpenFlyout(null);
                  }}
                  className={`w-full h-[32px] px-[14px] flex items-center justify-between text-left text-[13.5px] cursor-pointer transition-colors ${
                    allHidden
                      ? 'bg-[#f2f2f2] text-[#131722] font-medium'
                      : 'text-[#e0e3eb] hover:bg-[#323232] hover:text-white'
                  }`}
                >
                  <span>Hide all</span>
                  {allHidden && <span>✓</span>}
                </button>
              </div>
            )}

            {/* 15: Remove Options Flyout (Exact clean 3-row #262626 menu from step_281.json) */}
            {openFlyout.slotId === 'trash' && (
              <div className="w-[265px] py-[6px]">
                <button
                  type="button"
                  disabled={drawingsCount === 0}
                  onClick={() => {
                    onRemoveDrawings();
                    setOpenFlyout(null);
                  }}
                  className={`w-full h-[32px] px-[14px] text-left text-[13.5px] transition-colors ${
                    drawingsCount > 0
                      ? 'text-[#e0e3eb] hover:bg-[#323232] hover:text-white cursor-pointer'
                      : 'text-[#6a6a6a] cursor-default'
                  }`}
                >
                  Remove {drawingsCount} drawings
                </button>
                <button
                  type="button"
                  disabled={indicatorsCount === 0}
                  onClick={() => {
                    onRemoveIndicators();
                    setOpenFlyout(null);
                  }}
                  className={`w-full h-[32px] px-[14px] text-left text-[13.5px] transition-colors ${
                    indicatorsCount > 0
                      ? 'text-[#e0e3eb] hover:bg-[#323232] hover:text-white cursor-pointer'
                      : 'text-[#6a6a6a] cursor-default'
                  }`}
                >
                  Remove {indicatorsCount} indicators
                </button>
                <button
                  type="button"
                  disabled={drawingsCount === 0 && indicatorsCount === 0}
                  onClick={() => {
                    onRemoveBoth();
                    setOpenFlyout(null);
                  }}
                  className={`w-full h-[32px] px-[14px] text-left text-[13.5px] transition-colors ${
                    drawingsCount > 0 || indicatorsCount > 0
                      ? 'text-[#e0e3eb] hover:bg-[#323232] hover:text-white cursor-pointer'
                      : 'text-[#6a6a6a] cursor-default'
                  }`}
                >
                  Remove {drawingsCount} drawings &amp; {indicatorsCount} indicators
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* SIGNATURE 4px VERTICAL TRADINGVIEW SPLITTER GUTTER (#293752) */}
      <div className="hidden sm:block w-[4px] h-full shrink-0 bg-[#293752]" />
    </>
  );
};

/* ==========================================================================
   2. Verbatim 361x38 TradingView Floating Drawing Toolbar & All 5 Popovers
      Matched 1:1 to live https://my.xm.com/markets (step_328 & step_330):
      - Outer: 38px height, borderless #262626, rounded-[6px], draggable 24x38 6-dot grip (#575757)
      - 8 widgets (#dbdbdb): Templates (38x38) | Line tool colors (38x38 Pencil + 22x4 color bar)
        | Line tool width (71x38) | Style (38x38) | Settings (38x38) | Lock (38x38)
        | Remove (38x38) | More (38x38)
   ========================================================================== */

export type DrawingOrderAction = 'front' | 'back' | 'forward' | 'backward';

const DragGrip6Dots: React.FC<{ onMouseDown: (e: React.MouseEvent<HTMLDivElement>) => void }> = ({
  onMouseDown,
}) => (
  <div
    onMouseDown={onMouseDown}
    title="Drag toolbar"
    className="w-[24px] h-[38px] flex items-center justify-center text-[#575757] hover:text-[#8c8c8c] cursor-grab active:cursor-grabbing shrink-0"
  >
    <svg viewBox="0 0 8 12" className="w-[8px] h-[12px] block" fill="currentColor">
      <rect width="2" height="2" rx="1" />
      <rect width="2" height="2" rx="1" y="5" />
      <rect width="2" height="2" rx="1" y="10" />
      <rect width="2" height="2" rx="1" x="6" />
      <rect width="2" height="2" rx="1" x="6" y="5" />
      <rect width="2" height="2" rx="1" x="6" y="10" />
    </svg>
  </div>
);

const DashStyleSvg: React.FC<{ dash: LineDashMode }> = ({ dash }) => {
  if (dash === 'dashed') {
    return (
      <svg viewBox="0 0 28 28" className="w-[28px] h-[28px] block">
        <path fill="currentColor" d="M4 13h5v1H4v-1zM12 13h5v1h-5v-1zM20 13h5v1h-5v-1z" />
      </svg>
    );
  }
  if (dash === 'dotted') {
    return (
      <svg viewBox="0 0 28 28" className="w-[28px] h-[28px] block">
        <path
          fill="currentColor"
          d="M4 13h2v1H4v-1zM9 13h2v1H9v-1zM14 13h2v1h-2v-1zM19 13h2v1h-2v-1zM23 13h2v1h-2v-1z"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 28" className="w-[28px] h-[28px] block">
      <path stroke="currentColor" d="M4 13.5h20" />
    </svg>
  );
};

export const TvFloatingObjectToolbar: React.FC<{
  drawing: ChartDrawing;
  decimals?: number;
  onUpdateStyle: (patch: Partial<DrawingStyle>) => void;
  onUpdateMeta?: (patch: Partial<ChartDrawing>) => void;
  onUpdateText?: (nextText: string) => void;
  onUpdatePoints?: (nextPoints: ChartAnchor[]) => void;
  onToggleLock: () => void;
  onEditText?: () => void;
  onDuplicate: () => void;
  onCopyToClipboard?: (drawing: ChartDrawing) => void;
  onDelete: () => void;
  onReorder?: (action: DrawingOrderAction) => void;
  onHideDrawing?: () => void;
  onToast?: (msg: string) => void;
}> = ({
  drawing,
  decimals = 2,
  onUpdateStyle,
  onUpdateMeta,
  onUpdateText,
  onUpdatePoints,
  onToggleLock,
  onEditText,
  onDuplicate,
  onCopyToClipboard,
  onDelete,
  onReorder,
  onHideDrawing,
  onToast,
}) => {
  const barRef = useRef<HTMLDivElement | null>(null);
  const customColorInputRef = useRef<HTMLInputElement | null>(null);
  const [openPopup, setOpenPopup] = useState<
    'templates' | 'color' | 'width' | 'style' | 'more' | null
  >(null);
  const [moreSubmenu, setMoreSubmenu] = useState<'order' | 'visibility' | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [templateNameInput, setTemplateNameInput] = useState('');
  const [savedTemplates, setSavedTemplates] = useState<SavedDrawingTemplate[]>(() => {
    try {
      const raw = window.localStorage.getItem(DRAWING_TEMPLATES_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const syncInLayout = drawing.syncInLayout !== false;
  const visIntervalMode = drawing.visibilityMode ?? 'all';
  const [settingsTab, setSettingsTab] = useState<'style' | 'text' | 'coords'>('style');
  const [posOffset, setPosOffset] = useState<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const dragRef = useRef<{ startX: number; startY: number; origDx: number; origDy: number } | null>(
    null
  );

  useEffect(() => {
    setOpenPopup(null);
    setMoreSubmenu(null);
  }, [drawing.id]);

  useEffect(() => {
    if (!openPopup) return;
    const onDocDown = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenPopup(null);
        setMoreSubmenu(null);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenPopup(null);
        setMoreSubmenu(null);
      }
    };
    document.addEventListener('mousedown', onDocDown);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocDown);
      window.removeEventListener('keydown', onEsc);
    };
  }, [openPopup]);

  const handleGripMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setOpenPopup(null);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origDx: posOffset.dx,
      origDy: posOffset.dy,
    };
    const onMove = (ev: MouseEvent) => {
      if (!dragRef.current) return;
      setPosOffset({
        dx: dragRef.current.origDx + (ev.clientX - dragRef.current.startX),
        dy: Math.max(-6, dragRef.current.origDy + (ev.clientY - dragRef.current.startY)),
      });
    };
    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const hasText =
    drawing.kind === 'text' ||
    drawing.kind === 'anchored-text' ||
    drawing.kind === 'note' ||
    drawing.kind === 'anchored-note' ||
    drawing.kind === 'price-note' ||
    drawing.kind === 'table-box' ||
    drawing.kind === 'signpost' ||
    drawing.kind === 'callout' ||
    drawing.kind === 'comment';

  const opacityVal = drawing.style.opacity ?? 100;
  const meta = ALL_SUB_TOOLS_MAP[drawing.kind];

  return (
    <>
      <div
        ref={barRef}
        onMouseDown={(e) => e.stopPropagation()}
        style={{
          transform: `translate(calc(-50% + ${posOffset.dx}px), ${posOffset.dy}px)`,
        }}
        className="tv-floating-toolbar absolute top-[12px] left-[58%] z-40 h-[38px] rounded-[6px] bg-[#262626] shadow-[0_2px_8px_rgba(0,0,0,0.48)] flex items-center text-[#dbdbdb] select-none"
      >
        {/* 24x38 6-Dot Draggable Grip Handle */}
        <DragGrip6Dots onMouseDown={handleGripMouseDown} />

        {/* 1. Templates (38x38) */}
        <div className="relative">
          <button
            type="button"
            title="Templates"
            aria-label="Templates"
            onClick={() => {
              setMoreSubmenu(null);
              setOpenPopup((p) => (p === 'templates' ? null : 'templates'));
            }}
            className="group w-[38px] h-[38px] flex items-center justify-center cursor-pointer"
          >
            <span
              className={`w-[32px] h-[32px] rounded-[4px] flex items-center justify-center transition-colors ${
                openPopup === 'templates'
                  ? 'bg-[#363636] text-white'
                  : 'group-hover:bg-[#323232] group-hover:text-white'
              }`}
            >
              <svg
                viewBox="0 0 28 28"
                className="w-[28px] h-[28px] block"
                fill="none"
                stroke="currentColor"
              >
                <path strokeLinecap="round" d="M15.5 18.5h6m-3 3v-6" />
                <rect width="6" height="6" rx="1.5" x="6.5" y="6.5" />
                <rect width="6" height="6" rx="1.5" x="15.5" y="6.5" />
                <rect width="6" height="6" rx="1.5" x="6.5" y="15.5" />
              </svg>
            </span>
          </button>

          {openPopup === 'templates' && (
            <div className="absolute left-0 top-[40px] w-[268px] rounded-[5px] bg-[#262626] border border-[#383838] shadow-[0_10px_28px_rgba(0,0,0,0.62)] py-[6px] z-50 text-[13px] text-[#e0e3eb]">
              <div className="px-[10px] pb-[6px] flex items-center gap-[6px]">
                <input
                  type="text"
                  value={templateNameInput}
                  onChange={(e) => setTemplateNameInput(e.target.value)}
                  placeholder="Save template as..."
                  className="flex-1 h-[28px] rounded-[4px] bg-[#1a1a1a] border border-[#3e3e3e] focus:border-[#2962ff] px-[8px] text-[12px] text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const nm = templateNameInput.trim() || `${meta?.label ?? 'Drawing'} Preset`;
                    const next: SavedDrawingTemplate[] = [
                      {
                        id: `dt-${Date.now()}`,
                        name: nm,
                        toolKind: drawing.kind,
                        style: { ...drawing.style },
                      },
                      ...savedTemplates,
                    ];
                    setSavedTemplates(next);
                    try {
                      window.localStorage.setItem(
                        DRAWING_TEMPLATES_STORAGE_KEY,
                        JSON.stringify(next)
                      );
                    } catch {
                      // ignore
                    }
                    setTemplateNameInput('');
                    onToast?.(`Saved drawing template "${nm}"`);
                  }}
                  className="h-[28px] px-[9px] rounded-[4px] bg-[#2962ff] hover:bg-[#1e53e5] text-[12px] font-medium text-white cursor-pointer"
                >
                  Save
                </button>
              </div>
              {savedTemplates.length > 0 && (
                <>
                  <div className="my-[4px] h-[1px] bg-[#363636]" />
                  {savedTemplates.map((tpl) => (
                    <div
                      key={tpl.id}
                      className="px-[12px] h-[30px] flex items-center justify-between hover:bg-[#323232]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateStyle(tpl.style);
                          setOpenPopup(null);
                          onToast?.(`Applied template "${tpl.name}"`);
                        }}
                        className="flex-1 text-left truncate cursor-pointer"
                      >
                        {tpl.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = savedTemplates.filter((x) => x.id !== tpl.id);
                          setSavedTemplates(next);
                          try {
                            window.localStorage.setItem(
                              DRAWING_TEMPLATES_STORAGE_KEY,
                              JSON.stringify(next)
                            );
                          } catch {
                            // ignore
                          }
                        }}
                        className="text-[11px] text-[#8c8c8c] hover:text-[#f23645] ml-[6px] cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </>
              )}
              <div className="my-[4px] h-[1px] bg-[#363636]" />
              <button
                type="button"
                onClick={() => {
                  onUpdateStyle(createDefaultStyleForTool(drawing.kind));
                  setOpenPopup(null);
                  onToast?.('Applied default drawing template');
                }}
                className="w-full h-[32px] px-[12px] text-left hover:bg-[#323232] hover:text-white cursor-pointer"
              >
                Apply Default Drawing Template
              </button>
            </div>
          )}
        </div>

        {/* 2. Line Tool Colors (38x38 Pencil + 22x4 Color Bar) */}
        <div className="relative">
          <button
            type="button"
            title="Line tool colors"
            aria-label="Line tool colors"
            onClick={() => {
              setMoreSubmenu(null);
              setOpenPopup((p) => (p === 'color' ? null : 'color'));
            }}
            className="group w-[38px] h-[38px] flex items-center justify-center cursor-pointer"
          >
            <span
              className={`w-[32px] h-[32px] rounded-[4px] flex flex-col items-center justify-center gap-[3px] transition-colors ${
                openPopup === 'color'
                  ? 'bg-[#363636] text-white'
                  : 'group-hover:bg-[#323232] group-hover:text-white'
              }`}
            >
              <svg viewBox="0 0 16 16" className="w-[16px] h-[16px] block">
                <path
                  fill="currentColor"
                  d="M10.62.72a2.47 2.47 0 0 1 3.5 0l1.16 1.16c.96.97.96 2.54 0 3.5l-.58.58-8.9 8.9-1 1-.14.14H0v-4.65l.14-.15 1-1 8.9-8.9.58-.58Zm2.8.7a1.48 1.48 0 0 0-2.1 0l-.23.23 3.26 3.26.23-.23c.58-.58.58-1.52 0-2.1l-1.16-1.16Zm.23 4.2-3.26-3.27-8.2 8.2 3.25 3.27 8.2-8.2Zm-8.9 8.9-3.27-3.26-.5.5V15h3.27l.5-.5Z"
                />
              </svg>
              <span
                className="w-[22px] h-[4px] rounded-[2px] block"
                style={{ backgroundColor: drawing.style.color }}
              />
            </span>
          </button>

          {/* Verbatim 248px 7x10 Swatch Grid + '+' Custom Color + Opacity Slider (step_330_shot_1) */}
          {openPopup === 'color' && (
            <div className="absolute left-0 top-[40px] w-[248px] rounded-[5px] bg-[#262626] border border-[#383838] shadow-[0_10px_28px_rgba(0,0,0,0.65)] p-[12px] z-50">
              <div className="flex flex-col gap-[6px]">
                {TV_COLOR_SWATCH_ROWS.map((row, rIdx) => (
                  <div
                    key={rIdx}
                    className={`grid grid-cols-10 gap-[6px] ${rIdx === 2 ? 'mt-[4px]' : ''}`}
                  >
                    {row.map((sw) => {
                      const active =
                        drawing.style.color.toLowerCase() === sw.toLowerCase();
                      return (
                        <button
                          key={sw}
                          type="button"
                          onClick={() => onUpdateStyle({ color: sw })}
                          className={`w-[17px] h-[17px] rounded-[3px] cursor-pointer transition-transform ${
                            active
                              ? 'ring-2 ring-white ring-offset-1 ring-offset-[#262626] scale-105'
                              : sw === '#000000' || sw === '#1a1a1a' || sw === '#303030'
                                ? 'border border-white/15 hover:scale-110'
                                : 'hover:scale-110'
                          }`}
                          style={{ backgroundColor: sw }}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>

              <div className="my-[10px] h-[1px] bg-[#363636]" />

              {/* '+' Custom Color Button */}
              <div className="flex items-center mb-[10px]">
                <button
                  type="button"
                  title="Add custom color"
                  onClick={() => customColorInputRef.current?.click()}
                  className="w-[24px] h-[24px] rounded-[4px] hover:bg-[#343434] text-[#b2b5be] hover:text-white flex items-center justify-center text-[17px] leading-none cursor-pointer"
                >
                  +
                </button>
                <input
                  ref={customColorInputRef}
                  type="color"
                  value={drawing.style.color}
                  onChange={(e) => onUpdateStyle({ color: e.target.value })}
                  className="sr-only"
                />
              </div>

              {/* Opacity Gradient Slider + Numeric Box */}
              <div className="text-[11.5px] text-[#8c8c8c] mb-[6px]">Opacity</div>
              <div className="flex items-center gap-[10px]">
                <div className="relative flex-1 h-[8px] rounded-full bg-[#1a1a1a] flex items-center">
                  <div
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: `linear-gradient(90deg, rgba(38,38,38,0.2) 0%, ${drawing.style.color} 100%)`,
                    }}
                  />
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={opacityVal}
                    onChange={(e) =>
                      onUpdateStyle({ opacity: Number(e.target.value) })
                    }
                    className="relative w-full h-[14px] opacity-0 cursor-pointer z-10"
                  />
                  <span
                    style={{ left: `calc(${((opacityVal - 10) / 90) * 100}% - 6px)` }}
                    className="pointer-events-none absolute w-[12px] h-[12px] rounded-full border-2 border-white bg-[#262626] shadow"
                  />
                </div>
                <div className="w-[50px] h-[26px] rounded-[4px] border border-[#4a4a4a] bg-[#1e1e1e] px-[6px] flex items-center justify-end text-[12px] text-[#e0e3eb] tabular-nums">
                  {opacityVal}%
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 3. Line Tool Width (71x38, '— 2px') */}
        <div className="relative">
          <button
            type="button"
            title="Line tool width"
            aria-label="Line tool width"
            onClick={() => {
              setMoreSubmenu(null);
              setOpenPopup((p) => (p === 'width' ? null : 'width'));
            }}
            className="group w-[71px] h-[38px] flex items-center justify-center cursor-pointer"
          >
            <span
              className={`w-[65px] h-[32px] rounded-[4px] px-[6px] flex items-center justify-center gap-[8px] transition-colors ${
                openPopup === 'width'
                  ? 'bg-[#363636] text-white'
                  : 'group-hover:bg-[#323232] group-hover:text-white'
              }`}
            >
              <svg
                viewBox={`0 0 18 ${drawing.style.lineWidth}`}
                style={{ width: 18, height: drawing.style.lineWidth }}
                className="block shrink-0"
              >
                <rect
                  width="18"
                  height={drawing.style.lineWidth}
                  rx={drawing.style.lineWidth / 2}
                  fill="currentColor"
                />
              </svg>
              <span className="text-[13.5px] leading-none tabular-nums">
                {drawing.style.lineWidth}px
              </span>
            </span>
          </button>

          {/* Verbatim 81x140 Width Dropdown (step_330_shot_2) */}
          {openPopup === 'width' && (
            <div className="absolute left-0 top-[40px] w-[82px] rounded-[5px] bg-[#262626] border border-[#383838] shadow-[0_10px_28px_rgba(0,0,0,0.62)] py-[6px] z-50">
              {([1, 2, 3, 4] as const).map((w) => {
                const active = drawing.style.lineWidth === w;
                return (
                  <button
                    key={w}
                    type="button"
                    onClick={() => {
                      onUpdateStyle({ lineWidth: w });
                      setOpenPopup(null);
                    }}
                    className={`w-full h-[32px] px-[10px] flex items-center justify-between cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#f2f2f2] text-[#131722] font-medium'
                        : 'text-[#e0e3eb] hover:bg-[#323232] hover:text-white'
                    }`}
                  >
                    <svg
                      viewBox={`0 0 18 ${w}`}
                      style={{ width: 18, height: w }}
                      className="block shrink-0"
                    >
                      <rect width="18" height={w} rx={w / 2} fill="currentColor" />
                    </svg>
                    <span className="text-[13px] tabular-nums">{w}px</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 4. Style (38x38 Dash Style) */}
        <div className="relative">
          <button
            type="button"
            title="Style"
            aria-label="Style"
            onClick={() => {
              setMoreSubmenu(null);
              setOpenPopup((p) => (p === 'style' ? null : 'style'));
            }}
            className="group w-[38px] h-[38px] flex items-center justify-center cursor-pointer"
          >
            <span
              className={`w-[32px] h-[32px] rounded-[4px] flex items-center justify-center transition-colors ${
                openPopup === 'style'
                  ? 'bg-[#363636] text-white'
                  : 'group-hover:bg-[#323232] group-hover:text-white'
              }`}
            >
              <DashStyleSvg dash={drawing.style.dash} />
            </span>
          </button>

          {/* Verbatim 144x108 Style Dropdown (step_330.json) */}
          {openPopup === 'style' && (
            <div className="absolute left-0 top-[40px] w-[146px] rounded-[5px] bg-[#262626] border border-[#383838] shadow-[0_10px_28px_rgba(0,0,0,0.62)] py-[6px] z-50">
              {(
                [
                  ['solid', 'Line'],
                  ['dashed', 'Dashed line'],
                  ['dotted', 'Dotted line'],
                ] as [LineDashMode, string][]
              ).map(([dm, label]) => {
                const active = drawing.style.dash === dm;
                return (
                  <button
                    key={dm}
                    type="button"
                    onClick={() => {
                      onUpdateStyle({ dash: dm });
                      setOpenPopup(null);
                    }}
                    className={`w-full h-[32px] px-[10px] flex items-center gap-[10px] text-[13.5px] cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#f2f2f2] text-[#131722] font-medium'
                        : 'text-[#e0e3eb] hover:bg-[#323232] hover:text-white'
                    }`}
                  >
                    <DashStyleSvg dash={dm} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 5. Settings Hexagon Gear (38x38) */}
        <button
          type="button"
          title="Settings"
          aria-label="Settings"
          onClick={() => {
            setOpenPopup(null);
            if (hasText && onEditText) {
              onEditText();
            } else {
              setSettingsTab('style');
              setSettingsOpen(true);
            }
          }}
          className="group w-[38px] h-[38px] flex items-center justify-center cursor-pointer"
        >
          <span className="w-[32px] h-[32px] rounded-[4px] flex items-center justify-center group-hover:bg-[#323232] group-hover:text-white transition-colors">
            <svg viewBox="0 0 28 28" className="w-[28px] h-[28px] block" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M18 14a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm-1 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
              />
              <path
                fillRule="evenodd"
                d="M8.5 5h11l5 9-5 9h-11l-5-9 5-9Zm-3.86 9L9.1 6h9.82l4.45 8-4.45 8H9.1l-4.45-8Z"
              />
            </svg>
          </span>
        </button>

        {/* 6. Lock Padlock (38x38, verbatim open/closed shackle SVG, solid #2962ff inner 32x32 box when locked) */}
        <button
          type="button"
          title={drawing.locked ? 'Unlock' : 'Lock'}
          aria-label={drawing.locked ? 'Unlock' : 'Lock'}
          onClick={onToggleLock}
          className="group w-[38px] h-[38px] flex items-center justify-center cursor-pointer"
        >
          <span
            className={`w-[32px] h-[32px] rounded-[4px] flex items-center justify-center transition-colors ${
              drawing.locked
                ? 'bg-[#2962ff] text-white'
                : 'text-[#dbdbdb] group-hover:bg-[#323232] group-hover:text-white'
            }`}
          >
            <svg viewBox="0 0 28 28" className="w-[28px] h-[28px] block">
              {drawing.locked ? (
                <path
                  fill="currentColor"
                  fillRule="evenodd"
                  d="M14 6a3 3 0 0 0-3 3v3h6V9a3 3 0 0 0-3-3Zm4 6V9a4 4 0 0 0-8 0v3H8.5A2.5 2.5 0 0 0 6 14.5v7A2.5 2.5 0 0 0 8.5 24h11a2.5 2.5 0 0 0 2.5-2.5v-7A2.5 2.5 0 0 0 19.5 12H18Zm-5 5a1 1 0 1 1 2 0v2a1 1 0 1 1-2 0v-2Zm-6-2.5c0-.83.67-1.5 1.5-1.5h11c.83 0 1.5.67 1.5 1.5v7c0 .83-.67 1.5-1.5 1.5h-11A1.5 1.5 0 0 1 7 21.5v-7Z"
                />
              ) : (
                <path
                  fill="currentColor"
                  fillRule="evenodd"
                  d="M14 6a3 3 0 0 0-3 3v3h8.5a2.5 2.5 0 0 1 2.5 2.5v7a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 6 21.5v-7A2.5 2.5 0 0 1 8.5 12H10V9a4 4 0 0 1 8 0h-1a3 3 0 0 0-3-3zm-1 11a1 1 0 1 1 2 0v2a1 1 0 1 1-2 0v-2zm-6-2.5c0-.83.67-1.5 1.5-1.5h11c.83 0 1.5.67 1.5 1.5v7c0 .83-.67 1.5-1.5 1.5h-11A1.5 1.5 0 0 1 7 21.5v-7z"
                />
              )}
            </svg>
          </span>
        </button>

        {/* 7. Remove Trash Bucket (38x38, verbatim SVG) */}
        <button
          type="button"
          title="Remove"
          aria-label="Remove"
          onClick={onDelete}
          className="group w-[38px] h-[38px] flex items-center justify-center cursor-pointer"
        >
          <span className="w-[32px] h-[32px] rounded-[4px] flex items-center justify-center group-hover:bg-[#323232] group-hover:text-white transition-colors">
            <svg viewBox="0 0 28 28" className="w-[28px] h-[28px] block">
              <path
                fill="currentColor"
                d="M18 7h5v1h-2.01l-1.33 14.64a1.5 1.5 0 0 1-1.5 1.36H9.84a1.5 1.5 0 0 1-1.49-1.36L7.01 8H5V7h5V6c0-1.1.9-2 2-2h4a2 2 0 0 1 2 2v1Zm-6-2a1 1 0 0 0-1 1v1h6V6a1 1 0 0 0-1-1h-4ZM8.02 8l1.32 14.54a.5.5 0 0 0 .5.46h8.33a.5.5 0 0 0 .5-.46L19.99 8H8.02Z"
              />
            </svg>
          </span>
        </button>

        {/* 8. More 'ooo' (38x38, verbatim 3-hollow-circles SVG) */}
        <div className="relative">
          <button
            type="button"
            title="More"
            aria-label="More"
            onClick={() => {
              setMoreSubmenu(null);
              setOpenPopup((p) => (p === 'more' ? null : 'more'));
            }}
            className="group w-[38px] h-[38px] flex items-center justify-center cursor-pointer"
          >
            <span
              className={`w-[32px] h-[32px] rounded-[4px] flex items-center justify-center transition-colors ${
                openPopup === 'more'
                  ? 'bg-[#363636] text-white'
                  : 'group-hover:bg-[#323232] group-hover:text-white'
              }`}
            >
              <svg viewBox="0 0 28 28" className="w-[28px] h-[28px] block" fill="none">
                <path
                  fill="currentColor"
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M7.5 13a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM5 14.5a2.5 2.5 0 1 1 5 0 2.5 2.5 0 0 1-5 0zm9.5-1.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM12 14.5a2.5 2.5 0 1 1 5 0 2.5 2.5 0 0 1-5 0zm9.5-1.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM19 14.5a2.5 2.5 0 1 1 5 0 2.5 2.5 0 0 1-5 0z"
                />
              </svg>
            </span>
          </button>

          {/* Verbatim 224x275 'More' Menu (step_330_shot_3_tv_floating_more_menu.png) */}
          {openPopup === 'more' && (
            <div className="absolute right-0 top-[40px] w-[224px] rounded-[5px] bg-[#262626] border border-[#383838] shadow-[0_10px_28px_rgba(0,0,0,0.65)] py-[6px] z-50 text-[13.5px] text-[#e0e3eb]">
              {/* Visual order */}
              <div
                onMouseEnter={() => setMoreSubmenu('order')}
                className="relative"
              >
                <button
                  type="button"
                  onClick={() => setMoreSubmenu((s) => (s === 'order' ? null : 'order'))}
                  className="w-full h-[32px] px-[10px] flex items-center justify-between hover:bg-[#323232] hover:text-white cursor-pointer"
                >
                  <span className="flex items-center gap-[10px]">
                    <svg viewBox="0 0 28 28" className="w-[24px] h-[24px] shrink-0" fill="currentColor">
                      <path d="M13.39 3.84a1 1 0 0 1 1.22 0l8.19 6.37a1 1 0 0 1 0 1.58l-8.19 6.37a1 1 0 0 1-1.22 0L5.2 11.79a1 1 0 0 1 0-1.58l8.19-6.37zm.61.8L5.81 11 14 17.37 22.19 11 14 4.63zM5.3 13.6l8.7 6.76 8.7-6.76.6.78-8.69 6.77a1 1 0 0 1-1.22 0l-8.7-6.77.62-.78zm8.09 10.55l-8.7-6.77.62-.78L14 23.37l8.7-6.76.6.78-8.69 6.77a1 1 0 0 1-1.22 0z" />
                    </svg>
                    <span>Visual order</span>
                  </span>
                  <svg viewBox="0 0 10 16" className="w-[6px] h-[10px] text-[#8c8c8c]" fill="currentColor">
                    <path d="M.6 1.4l1.4-1.4 8 8-8 8-1.4-1.4 6.389-6.532-6.389-6.668z" />
                  </svg>
                </button>

                {moreSubmenu === 'order' && (
                  <div className="absolute right-[223px] top-0 w-[166px] rounded-[5px] bg-[#262626] border border-[#383838] shadow-2xl py-[6px]">
                    {(
                      [
                        ['front', 'Bring to front'],
                        ['back', 'Send to back'],
                        ['forward', 'Bring forward'],
                        ['backward', 'Send backward'],
                      ] as [DrawingOrderAction, string][]
                    ).map(([act, lbl]) => (
                      <button
                        key={act}
                        type="button"
                        onClick={() => {
                          onReorder?.(act);
                          setOpenPopup(null);
                          setMoreSubmenu(null);
                        }}
                        className="w-full h-[32px] px-[14px] text-left hover:bg-[#323232] hover:text-white cursor-pointer"
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Visibility on intervals */}
              <div
                onMouseEnter={() => setMoreSubmenu('visibility')}
                className="relative"
              >
                <button
                  type="button"
                  onClick={() =>
                    setMoreSubmenu((s) => (s === 'visibility' ? null : 'visibility'))
                  }
                  className="w-full h-[32px] px-[10px] flex items-center justify-between hover:bg-[#323232] hover:text-white cursor-pointer"
                >
                  <span className="flex items-center gap-[10px]">
                    <span className="w-[24px] shrink-0" />
                    <span>Visibility on intervals</span>
                  </span>
                  <svg viewBox="0 0 10 16" className="w-[6px] h-[10px] text-[#8c8c8c]" fill="currentColor">
                    <path d="M.6 1.4l1.4-1.4 8 8-8 8-1.4-1.4 6.389-6.532-6.389-6.668z" />
                  </svg>
                </button>

                {moreSubmenu === 'visibility' && (
                  <div className="absolute right-[223px] top-0 w-[198px] rounded-[5px] bg-[#262626] border border-[#383838] shadow-2xl py-[6px]">
                    {(
                      [
                        ['all', 'All intervals'],
                        ['below', 'Current interval and below'],
                        ['current', 'Current interval only'],
                      ] as const
                    ).map(([vm, lbl]) => (
                      <button
                        key={vm}
                        type="button"
                        onClick={() => {
                          onUpdateMeta?.({ visibilityMode: vm });
                          setOpenPopup(null);
                          setMoreSubmenu(null);
                          onToast?.(`Visibility set to: ${lbl}`);
                        }}
                        className="w-full h-[32px] px-[14px] flex items-center justify-between text-left hover:bg-[#323232] hover:text-white cursor-pointer"
                      >
                        <span>{lbl}</span>
                        {visIntervalMode === vm && <span>✓</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="my-[6px] h-[1px] bg-[#363636]" />

              {/* Clone */}
              <button
                type="button"
                onMouseEnter={() => setMoreSubmenu(null)}
                onClick={() => {
                  onDuplicate();
                  setOpenPopup(null);
                }}
                className="w-full h-[32px] px-[10px] flex items-center justify-between hover:bg-[#323232] hover:text-white cursor-pointer"
              >
                <span className="flex items-center gap-[10px]">
                  <svg viewBox="0 0 28 28" className="w-[24px] h-[24px] shrink-0" fill="none">
                    <rect x="9.5" y="9.5" width="11" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
                    <path d="M7.5 17.5H7A1.5 1.5 0 0 1 5.5 16V7A1.5 1.5 0 0 1 7 5.5h8A1.5 1.5 0 0 1 16.5 7v.5" stroke="currentColor" strokeWidth="1.2" />
                  </svg>
                  <span>Clone</span>
                </span>
                <span className="text-[12px] text-[#8c8c8c]">⌘ + Drag</span>
              </button>

              {/* Copy */}
              <button
                type="button"
                onMouseEnter={() => setMoreSubmenu(null)}
                onClick={() => {
                  if (onCopyToClipboard) {
                    onCopyToClipboard(drawing);
                  } else {
                    onDuplicate();
                  }
                  setOpenPopup(null);
                  onToast?.(`Copied ${meta?.label ?? 'drawing'} (⌘V to paste)`);
                }}
                className="w-full h-[32px] px-[10px] flex items-center justify-between hover:bg-[#323232] hover:text-white cursor-pointer"
              >
                <span className="flex items-center gap-[10px]">
                  <span className="w-[24px] shrink-0" />
                  <span>Copy</span>
                </span>
                <span className="text-[12px] text-[#8c8c8c]">⌘ + C</span>
              </button>

              <div className="my-[6px] h-[1px] bg-[#363636]" />

              {/* No sync / Sync in layout */}
              <button
                type="button"
                onMouseEnter={() => setMoreSubmenu(null)}
                onClick={() => {
                  onUpdateMeta?.({ syncInLayout: false });
                  setOpenPopup(null);
                }}
                className="w-full h-[32px] px-[10px] flex items-center gap-[10px] hover:bg-[#323232] hover:text-white cursor-pointer"
              >
                <span className="w-[24px] flex items-center justify-center shrink-0">
                  {!syncInLayout ? '✓' : ''}
                </span>
                <span>No sync</span>
              </button>
              <button
                type="button"
                onMouseEnter={() => setMoreSubmenu(null)}
                onClick={() => {
                  onUpdateMeta?.({ syncInLayout: true });
                  setOpenPopup(null);
                }}
                className="w-full h-[32px] px-[10px] flex items-center gap-[10px] hover:bg-[#323232] hover:text-white cursor-pointer"
              >
                <span className="w-[24px] flex items-center justify-center shrink-0">
                  {syncInLayout ? '✓' : ''}
                </span>
                <span>Sync in layout</span>
              </button>

              <div className="my-[6px] h-[1px] bg-[#363636]" />

              {/* Hide */}
              <button
                type="button"
                onMouseEnter={() => setMoreSubmenu(null)}
                onClick={() => {
                  setOpenPopup(null);
                  onHideDrawing?.();
                }}
                className="w-full h-[32px] px-[10px] flex items-center gap-[10px] hover:bg-[#323232] hover:text-white cursor-pointer"
              >
                <svg viewBox="0 0 28 28" className="w-[24px] h-[24px] shrink-0" fill="none">
                  <path
                    d="M4.5 14C6.5 9.8 10 7.5 14 7.5c4 0 7.5 2.3 9.5 6.5-2 4.2-5.5 6.5-9.5 6.5-4 0-7.5-2.3-9.5-6.5Z"
                    stroke="currentColor"
                    strokeWidth="1.2"
                  />
                  <circle cx="14" cy="14" r="2.6" stroke="currentColor" strokeWidth="1.2" />
                  <path d="M5.5 22.5L22.5 5.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
                <span>Hide</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* TradingView Drawing Settings Dialog (opened via Hexagon Gear) */}
      {settingsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${meta?.label ?? 'Drawing'} settings`}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => setSettingsOpen(false)}
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[380px] rounded-[6px] bg-[#262626] border border-[#383838] shadow-2xl overflow-hidden text-[#e0e3eb]"
          >
            <div className="h-[46px] px-[18px] flex items-center justify-between border-b border-[#363636]">
              <span className="text-[16px] font-semibold text-white">
                {meta?.label ?? 'Drawing'}
              </span>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="text-[#9ca3af] hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Tabs: Style | Text | Coordinates */}
            <div className="px-[18px] h-[38px] border-b border-[#363636] flex items-center gap-[18px] text-[13.5px]">
              {(
                [
                  ['style', 'Style'],
                  ['text', 'Text'],
                  ['coords', 'Coordinates'],
                ] as const
              ).map(([tid, tlbl]) => {
                const active = settingsTab === tid;
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => setSettingsTab(tid)}
                    className={`relative h-full flex items-center cursor-pointer ${
                      active ? 'text-[#2962ff] font-medium' : 'text-[#b2b5be] hover:text-white'
                    }`}
                  >
                    <span>{tlbl}</span>
                    {active && (
                      <span className="absolute left-0 right-0 bottom-0 h-[2.5px] rounded-t bg-[#2962ff]" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="p-[18px] space-y-[14px] text-[13px]">
              {settingsTab === 'style' && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-[#b2b5be]">Line color</span>
                    <div className="flex items-center gap-[5px]">
                      {TV_DRAWING_COLORS.slice(0, 7).map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => onUpdateStyle({ color: c })}
                          className={`w-[20px] h-[20px] rounded-[4px] cursor-pointer ${
                            drawing.style.color === c ? 'ring-2 ring-white' : ''
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#b2b5be]">Thickness</span>
                    <div className="flex items-center gap-[4px]">
                      {([1, 2, 3, 4] as const).map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => onUpdateStyle({ lineWidth: w })}
                          className={`px-[9px] h-[26px] rounded-[4px] text-[12px] cursor-pointer ${
                            drawing.style.lineWidth === w
                              ? 'bg-[#2962ff] text-white'
                              : 'bg-[#1a1a1a] text-[#d1d4dc]'
                          }`}
                        >
                          {w}px
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#b2b5be]">Line style</span>
                    <div className="flex items-center gap-[4px]">
                      {(
                        [
                          ['solid', 'Line'],
                          ['dashed', 'Dashed'],
                          ['dotted', 'Dotted'],
                        ] as [LineDashMode, string][]
                      ).map(([dm, lbl]) => (
                        <button
                          key={dm}
                          type="button"
                          onClick={() => onUpdateStyle({ dash: dm })}
                          className={`px-[9px] h-[26px] rounded-[4px] text-[12px] cursor-pointer ${
                            drawing.style.dash === dm
                              ? 'bg-[#2962ff] text-white'
                              : 'bg-[#1a1a1a] text-[#d1d4dc]'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  {(drawing.kind === 'trendline' ||
                    drawing.kind === 'ray' ||
                    drawing.kind === 'fib-retracement') && (
                    <div className="pt-[8px] border-t border-[#363636] space-y-[8px]">
                      {drawing.kind === 'trendline' && (
                        <label className="flex items-center justify-between cursor-pointer">
                          <span className="text-[#b2b5be]">Extend left line</span>
                          <input
                            type="checkbox"
                            checked={Boolean(drawing.extendLeft)}
                            onChange={(e) =>
                              onUpdateMeta?.({ extendLeft: e.target.checked })
                            }
                            className="accent-[#2962ff] cursor-pointer"
                          />
                        </label>
                      )}
                      <label className="flex items-center justify-between cursor-pointer">
                        <span className="text-[#b2b5be]">Extend right line</span>
                        <input
                          type="checkbox"
                          checked={Boolean(drawing.extendRight)}
                          onChange={(e) =>
                            onUpdateMeta?.({ extendRight: e.target.checked })
                          }
                          className="accent-[#2962ff] cursor-pointer"
                        />
                      </label>
                      {drawing.kind !== 'fib-retracement' && (
                        <label className="flex items-center justify-between cursor-pointer">
                          <span className="text-[#b2b5be]">Show price &amp; bars stats</span>
                          <input
                            type="checkbox"
                            checked={Boolean(drawing.showStats)}
                            onChange={(e) =>
                              onUpdateMeta?.({ showStats: e.target.checked })
                            }
                            className="accent-[#2962ff] cursor-pointer"
                          />
                        </label>
                      )}
                    </div>
                  )}

                  {drawing.kind === 'fib-retracement' && (
                    <div className="pt-[8px] border-t border-[#363636] space-y-[6px] max-h-[148px] overflow-y-auto xm-scroll-container">
                      <div className="text-[11px] uppercase tracking-wider text-[#8c8c8c]">
                        Fibonacci Levels
                      </div>
                      <div className="grid grid-cols-2 gap-[6px]">
                        {(drawing.fibLevels ?? DEFAULT_CUSTOM_FIB_LEVELS).map((fl, fIdx) => (
                          <div
                            key={fl.level}
                            className="flex items-center justify-between gap-[6px] bg-[#1c1c1c] px-[7px] py-[4px] rounded-[4px]"
                          >
                            <label className="flex items-center gap-[6px] cursor-pointer text-[12px]">
                              <input
                                type="checkbox"
                                checked={fl.enabled}
                                onChange={(e) => {
                                  const base = drawing.fibLevels ?? DEFAULT_CUSTOM_FIB_LEVELS;
                                  const next = base.map((item, idx) =>
                                    idx === fIdx ? { ...item, enabled: e.target.checked } : item
                                  );
                                  onUpdateMeta?.({ fibLevels: next });
                                }}
                                className="accent-[#2962ff] cursor-pointer"
                              />
                              <span className="tabular-nums">{fl.level}</span>
                            </label>
                            <input
                              type="color"
                              value={fl.color}
                              onChange={(e) => {
                                const base = drawing.fibLevels ?? DEFAULT_CUSTOM_FIB_LEVELS;
                                const next = base.map((item, idx) =>
                                  idx === fIdx ? { ...item, color: e.target.value } : item
                                );
                                onUpdateMeta?.({ fibLevels: next });
                              }}
                              className="w-[18px] h-[18px] bg-transparent cursor-pointer"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {settingsTab === 'text' && (
                <div className="space-y-[8px]">
                  <span className="text-[#b2b5be] block">Label / Note text</span>
                  <input
                    type="text"
                    value={drawing.text ?? ''}
                    onChange={(e) => onUpdateText?.(e.target.value)}
                    placeholder="Optional label..."
                    className="w-full h-[34px] rounded-[5px] bg-[#1a1a1a] border border-[#383838] focus:border-[#2962ff] px-[10px] text-white outline-none"
                  />
                </div>
              )}

              {settingsTab === 'coords' && (
                <div className="space-y-[10px] max-h-[180px] overflow-y-auto xm-scroll-container">
                  {drawing.points.map((pt, pIdx) => (
                    <div key={pIdx} className="flex items-center justify-between gap-[10px]">
                      <span className="text-[#b2b5be]">#{pIdx + 1} (price)</span>
                      <input
                        type="number"
                        step={Math.pow(10, -decimals)}
                        value={Number(pt.price.toFixed(decimals))}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (!Number.isFinite(val) || !onUpdatePoints) return;
                          const next = drawing.points.map((p, idx) =>
                            idx === pIdx ? { ...p, price: val } : p
                          );
                          onUpdatePoints(next);
                        }}
                        className="w-[140px] h-[30px] rounded-[4px] bg-[#1a1a1a] border border-[#383838] focus:border-[#2962ff] px-[8px] text-right text-white tabular-nums outline-none"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="px-[18px] py-[12px] border-t border-[#363636] flex justify-end gap-[8px]">
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="h-[32px] px-[16px] rounded-[5px] bg-[#2962ff] hover:bg-[#1e53e5] text-white font-medium text-[13px] cursor-pointer"
              >
                Ok
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

/* ==========================================================================
   3. Floating Favorite Drawing Tools Bar (Verbatim 38px Borderless #262626 + 6-Dot Grip)
   ========================================================================== */

export const TvFavoriteToolsBar: React.FC<{
  favoriteTools: ActiveToolId[];
  activeTool: ActiveToolId;
  onSelectTool: (tool: ActiveToolId) => void;
}> = ({ favoriteTools, activeTool, onSelectTool }) => {
  const [offset, setOffset] = useState<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const dragRef = useRef<{ startX: number; startY: number; origDx: number; origDy: number } | null>(
    null
  );

  if (favoriteTools.length === 0) return null;

  const handleGripDown = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origDx: offset.dx,
      origDy: offset.dy,
    };
    const onMove = (ev: MouseEvent) => {
      if (!dragRef.current) return;
      setOffset({
        dx: dragRef.current.origDx + (ev.clientX - dragRef.current.startX),
        dy: dragRef.current.origDy + (ev.clientY - dragRef.current.startY),
      });
    };
    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div
      onMouseDown={(e) => e.stopPropagation()}
      style={{ transform: `translate(${offset.dx}px, ${offset.dy}px)` }}
      className="absolute bottom-[46px] left-[54px] z-30 h-[38px] rounded-[6px] bg-[#262626] shadow-[0_2px_8px_rgba(0,0,0,0.48)] flex items-center overflow-hidden select-none"
    >
      <DragGrip6Dots onMouseDown={handleGripDown} />
      {favoriteTools.map((tid) => {
        const meta = ALL_SUB_TOOLS_MAP[tid];
        if (!meta) return null;
        const active = activeTool === tid;
        return (
          <button
            key={tid}
            type="button"
            title={meta.label}
            onClick={() => onSelectTool(tid)}
            className={`w-[38px] h-[38px] flex items-center justify-center cursor-pointer transition-colors ${
              active
                ? 'text-[#2962ff] bg-[#323232]'
                : 'text-[#dbdbdb] hover:bg-[#323232] hover:text-white'
            }`}
          >
            {meta.icon}
          </button>
        );
      })}
    </div>
  );
};

/* ==========================================================================
   4. TradingView Text / Note / Callout Editor Modal (#262626 Charcoal)
   ========================================================================== */

export interface TextEditorDraftState {
  title: string;
  text: string;
  color: string;
  fontSize: number;
  bold: boolean;
  italic: boolean;
  showBackground: boolean;
}

export const TvTextEditorModal: React.FC<{
  initial: TextEditorDraftState;
  onSave: (result: Omit<TextEditorDraftState, 'title'>) => void;
  onCancel: () => void;
}> = ({ initial, onSave, onCancel }) => {
  const [text, setText] = useState(initial.text);
  const [color, setColor] = useState(initial.color);
  const [fontSize, setFontSize] = useState(initial.fontSize);
  const [bold, setBold] = useState(initial.bold);
  const [italic, setItalic] = useState(initial.italic);
  const [showBackground, setShowBackground] = useState(initial.showBackground);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={initial.title}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={onCancel}
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[360px] rounded-[6px] bg-[#262626] border border-[#383838] shadow-2xl overflow-hidden text-[#e0e3eb]"
      >
        <div className="h-[44px] px-[16px] flex items-center justify-between border-b border-[#363636]">
          <span className="text-[15px] font-semibold text-white">{initial.title}</span>
          <button
            type="button"
            onClick={onCancel}
            className="text-[#9ca3af] hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="p-[16px] flex flex-col gap-[12px]">
          <div className="flex items-center justify-between gap-[8px] flex-wrap">
            <div className="flex items-center gap-[4px]">
              {TV_DRAWING_COLORS.slice(0, 7).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-[18px] h-[18px] rounded-[4px] cursor-pointer border ${
                    color === c ? 'border-white scale-110' : 'border-white/15'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>

            <div className="flex items-center gap-[4px]">
              {[12, 14, 16, 20].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setFontSize(sz)}
                  className={`px-[6px] h-[24px] rounded-[4px] text-[11px] cursor-pointer ${
                    fontSize === sz ? 'bg-[#2962ff] text-white' : 'bg-[#1a1a1a] text-[#b2b5be]'
                  }`}
                >
                  {sz}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setBold((b) => !b)}
                className={`w-[24px] h-[24px] rounded-[4px] text-[11.5px] font-bold cursor-pointer ${
                  bold ? 'bg-[#2962ff] text-white' : 'bg-[#1a1a1a] text-[#b2b5be]'
                }`}
              >
                B
              </button>
              <button
                type="button"
                onClick={() => setItalic((i) => !i)}
                className={`w-[24px] h-[24px] rounded-[4px] text-[11.5px] italic cursor-pointer ${
                  italic ? 'bg-[#2962ff] text-white' : 'bg-[#1a1a1a] text-[#b2b5be]'
                }`}
              >
                I
              </button>
            </div>
          </div>

          <textarea
            autoFocus
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                onSave({
                  text: text.trim() || 'Note',
                  color,
                  fontSize,
                  bold,
                  italic,
                  showBackground,
                });
              }
            }}
            placeholder="Enter annotation text..."
            className="w-full rounded-[5px] bg-[#1a1a1a] border border-[#383838] focus:border-[#2962ff] p-[10px] text-[13px] text-white placeholder-[#787b86] outline-none resize-none"
          />

          <label className="flex items-center justify-between text-[12.5px] text-[#d1d4dc] cursor-pointer">
            <span>Background &amp; border</span>
            <input
              type="checkbox"
              checked={showBackground}
              onChange={(e) => setShowBackground(e.target.checked)}
              className="accent-[#2962ff] cursor-pointer"
            />
          </label>

          <div className="flex items-center justify-end gap-[8px] pt-[4px]">
            <button
              type="button"
              onClick={onCancel}
              className="h-[32px] px-[14px] rounded-[5px] border border-[#4a4a4a] hover:bg-[#323232] text-[13px] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() =>
                onSave({
                  text: text.trim() || 'Note',
                  color,
                  fontSize,
                  bold,
                  italic,
                  showBackground,
                })
              }
              className="h-[32px] px-[16px] rounded-[5px] bg-[#2962ff] hover:bg-[#1e53e5] text-white font-medium text-[13px] cursor-pointer"
            >
              Ok
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
