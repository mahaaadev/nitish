import React, { useEffect, useMemo, useState } from 'react';
import type { UTCTimestamp } from 'lightweight-charts';
import { MARKET_INSTRUMENTS, formatPrice, type MarketInstrument } from '../data/marketsData';
import type { ChartScaleMode } from './tvCandleCatalog';
import { ALL_SUB_TOOLS_MAP, type ChartDrawing } from './tvDrawingCatalog';
import {
  deriveBarVolume,
  formatCompactVolume,
  formatStudyTitle,
  type ActiveStudyInstance,
  type StudyBar,
  type StudyReadoutPoint,
} from './tvIndicatorsEngine';

/* ==========================================================================
   1. Timezone Catalog & Clock / Axis Formatting
   ========================================================================== */

export interface TvTimezoneOption {
  id: string;
  shortLabel: string;
  menuLabel: string;
  offsetSec: number;
}

export const TV_TIMEZONES: TvTimezoneOption[] = [
  { id: 'utc', shortLabel: 'UTC', menuLabel: '(UTC) Reykjavik / UTC', offsetSec: 0 },
  { id: 'ny', shortLabel: 'UTC-5', menuLabel: '(UTC-5) New York', offsetSec: -5 * 3600 },
  { id: 'lon', shortLabel: 'UTC+0', menuLabel: '(UTC+0) London', offsetSec: 0 },
  { id: 'fra', shortLabel: 'UTC+1', menuLabel: '(UTC+1) Frankfurt', offsetSec: 3600 },
  { id: 'ath', shortLabel: 'UTC+2', menuLabel: '(UTC+2) Athens / Exchange', offsetSec: 2 * 3600 },
  { id: 'dxb', shortLabel: 'UTC+4', menuLabel: '(UTC+4) Dubai', offsetSec: 4 * 3600 },
  { id: 'ist', shortLabel: 'UTC+5:30', menuLabel: '(UTC+5:30) Kolkata', offsetSec: 5.5 * 3600 },
  { id: 'sgp', shortLabel: 'UTC+8', menuLabel: '(UTC+8) Singapore', offsetSec: 8 * 3600 },
  { id: 'tyo', shortLabel: 'UTC+9', menuLabel: '(UTC+9) Tokyo', offsetSec: 9 * 3600 },
  { id: 'syd', shortLabel: 'UTC+11', menuLabel: '(UTC+11) Sydney', offsetSec: 11 * 3600 },
];

export function getTimezoneById(id?: string): TvTimezoneOption {
  return TV_TIMEZONES.find((t) => t.id === id) ?? TV_TIMEZONES[4]; // default Athens UTC+2
}

export function formatClockForTimezone(now: Date, tz: TvTimezoneOption): string {
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000 + tz.offsetSec * 1000;
  const d = new Date(utcMs);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss} ${tz.shortLabel}`;
}

export function formatBarTimestampInTz(
  barTimeUtc2Sec: number,
  tz: TvTimezoneOption,
  includeTime = true
): string {
  // Internal bar timestamps carry +7200s (UTC+2); shift by (tz.offsetSec - 7200)
  const adjSec = barTimeUtc2Sec + (tz.offsetSec - 7200);
  const d = new Date(adjSec * 1000);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const wd = days[d.getUTCDay()] ?? '';
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mon = months[d.getUTCMonth()] ?? 'Jan';
  const yy = String(d.getUTCFullYear()).slice(-2);
  if (!includeTime) return `${wd} ${dd} ${mon} '${yy}`;
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mi = String(d.getUTCMinutes()).padStart(2, '0');
  return `${wd} ${dd} ${mon} '${yy}  ${hh}:${mi}`;
}

export function formatCountdownToBarClose(tfSeconds: number, nowMs = Date.now()): string {
  const remSec = Math.max(0, tfSeconds - (Math.floor(nowMs / 1000) % tfSeconds));
  const hrs = Math.floor(remSec / 3600);
  const mins = Math.floor((remSec % 3600) / 60);
  const secs = remSec % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  if (hrs >= 24) {
    const days = Math.floor(hrs / 24);
    const rh = hrs % 24;
    return `${days}d ${rh}h`;
  }
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

/* ==========================================================================
   2. TradingView Right-Click Context Menu (Canvas | Drawing | Price Scale)
   ========================================================================== */

export interface TvContextMenuState {
  target: 'canvas' | 'drawing' | 'scale';
  x: number;
  y: number;
  price: number;
  time?: UTCTimestamp;
  drawingId?: string;
}

export const TvContextMenu: React.FC<{
  menu: TvContextMenuState;
  instrument: MarketInstrument;
  orderQtyLabel: string;
  hasCopiedDrawing: boolean;
  cursorTimeLocked: boolean;
  drawingsCount: number;
  studiesCount: number;
  selectedDrawing: ChartDrawing | null;
  scaleMode: ChartScaleMode;
  autoScale: boolean;
  invertScale: boolean;
  lockRatio: boolean;
  scalePlacement: 'right' | 'left';
  showCountdown: boolean;
  showBidAsk: boolean;
  showHighLow: boolean;
  showPlusBtn: boolean;
  onClose: () => void;
  onResetView: () => void;
  onCopyPrice: (price: number) => void;
  onPasteDrawing: (price: number, time?: UTCTimestamp) => void;
  onAddAlertAtPrice: (price: number) => void;
  onPlacePendingAtPrice: (side: 'buy' | 'sell', price: number) => void;
  onOpenOrderTicketAtPrice: (price: number) => void;
  onDrawHorzLineAtPrice: (price: number) => void;
  onToggleCursorTimeLock: () => void;
  onOpenObjectTree: (tab: 'objects' | 'data') => void;
  replayActive?: boolean;
  onToggleReplay?: () => void;
  onOpenGoToDate?: () => void;
  onRemoveAllDrawings: () => void;
  onRemoveAllStudies: () => void;
  onOpenSettings: () => void;
  // Drawing actions
  onCloneDrawing: () => void;
  onCopyDrawing: () => void;
  onReorderDrawing: (dir: 'front' | 'back') => void;
  onToggleLockDrawing: () => void;
  onHideDrawing: () => void;
  onDeleteDrawing: () => void;
  // Scale actions
  onToggleAutoScale: () => void;
  onToggleLockRatio: () => void;
  onToggleInvertScale: () => void;
  onSelectScaleMode: (mode: ChartScaleMode) => void;
  onToggleScalePlacement: () => void;
  onToggleCountdown: () => void;
  onToggleBidAsk: () => void;
  onToggleHighLow: () => void;
  onTogglePlusBtn: () => void;
}> = (props) => {
  const { menu, instrument, onClose } = props;
  const pFmt = formatPrice(menu.price, instrument.decimals);
  const buyOrderLabel =
    menu.price < instrument.ask
      ? `Buy ${props.orderQtyLabel} ${instrument.symbol} @ ${pFmt} limit`
      : `Buy ${props.orderQtyLabel} ${instrument.symbol} @ ${pFmt} stop`;
  const sellOrderLabel =
    menu.price > instrument.bid
      ? `Sell ${props.orderQtyLabel} ${instrument.symbol} @ ${pFmt} limit`
      : `Sell ${props.orderQtyLabel} ${instrument.symbol} @ ${pFmt} stop`;

  const left = Math.max(8, Math.min(menu.x, window.innerWidth - 280));
  const top = Math.max(8, Math.min(menu.y, window.innerHeight - 380));

  const Row: React.FC<{
    label: string;
    shortcut?: string;
    checked?: boolean;
    disabled?: boolean;
    accentClass?: string;
    onClick: () => void;
  }> = ({ label, shortcut, checked, disabled, accentClass, onClick }) => (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        if (disabled) return;
        onClick();
        onClose();
      }}
      className={`w-full h-[31px] px-[12px] flex items-center justify-between text-left text-[13px] transition-colors ${
        disabled
          ? 'text-[#636363] cursor-default'
          : `${accentClass ?? 'text-[#e0e3eb]'} hover:bg-[#323232] hover:text-white cursor-pointer`
      }`}
    >
      <span className="truncate pr-[8px]">{label}</span>
      <span className="flex items-center gap-[6px] shrink-0 text-[11.5px] text-[#8c8c8c]">
        {shortcut && <span>{shortcut}</span>}
        {checked && <span className="text-[#2962ff] font-bold">✓</span>}
      </span>
    </button>
  );

  return (
    <div
      onMouseDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
      style={{ left, top }}
      className="fixed z-[90] w-[264px] rounded-[6px] bg-[#262626] border border-[#383838] shadow-[0_14px_34px_rgba(0,0,0,0.72)] py-[6px] select-none"
    >
      {menu.target === 'canvas' && (
        <>
          <Row label="Reset chart view" shortcut="⌥ R" onClick={props.onResetView} />
          <div className="my-[4px] h-[1px] bg-[#363636]" />
          <Row label={`Copy price ${pFmt}`} onClick={() => props.onCopyPrice(menu.price)} />
          <Row
            label="Paste"
            shortcut="⌘ V"
            disabled={!props.hasCopiedDrawing}
            onClick={() => props.onPasteDrawing(menu.price, menu.time)}
          />
          <div className="my-[4px] h-[1px] bg-[#363636]" />
          <Row
            label={`Add alert on ${instrument.symbol} at ${pFmt}…`}
            shortcut="⌥ A"
            onClick={() => props.onAddAlertAtPrice(menu.price)}
          />
          <Row
            label={buyOrderLabel}
            accentClass="text-[#17b26a]"
            onClick={() => props.onPlacePendingAtPrice('buy', menu.price)}
          />
          <Row
            label={sellOrderLabel}
            accentClass="text-[#f23645]"
            onClick={() => props.onPlacePendingAtPrice('sell', menu.price)}
          />
          <Row
            label={`Add order on ${instrument.symbol} at ${pFmt}…`}
            shortcut="⇧ T"
            onClick={() => props.onOpenOrderTicketAtPrice(menu.price)}
          />
          <Row
            label={`Draw horizontal line at ${pFmt}`}
            shortcut="⌥ H"
            onClick={() => props.onDrawHorzLineAtPrice(menu.price)}
          />
          <div className="my-[4px] h-[1px] bg-[#363636]" />
          <Row
            label="Lock vertical cursor line by time"
            checked={props.cursorTimeLocked}
            onClick={props.onToggleCursorTimeLock}
          />
          <Row label="Object tree…" onClick={() => props.onOpenObjectTree('objects')} />
          <Row label="Data window…" onClick={() => props.onOpenObjectTree('data')} />
          {props.onToggleReplay && (
            <Row
              label="Bar Replay…"
              checked={props.replayActive}
              onClick={props.onToggleReplay}
            />
          )}
          {props.onOpenGoToDate && (
            <Row
              label="Go to date…"
              shortcut="⌥ G"
              onClick={props.onOpenGoToDate}
            />
          )}
          <div className="my-[4px] h-[1px] bg-[#363636]" />
          <Row
            label={`Remove ${props.drawingsCount} drawings`}
            disabled={props.drawingsCount === 0}
            onClick={props.onRemoveAllDrawings}
          />
          <Row
            label={`Remove ${props.studiesCount} indicators`}
            disabled={props.studiesCount === 0}
            onClick={props.onRemoveAllStudies}
          />
          <div className="my-[4px] h-[1px] bg-[#363636]" />
          <Row label="Settings…" onClick={props.onOpenSettings} />
        </>
      )}

      {menu.target === 'drawing' && props.selectedDrawing && (
        <>
          <div className="px-[12px] py-[4px] text-[11px] font-semibold uppercase tracking-wider text-[#8c8c8c]">
            {ALL_SUB_TOOLS_MAP[props.selectedDrawing.kind]?.label ?? 'Drawing'}
          </div>
          <Row label="Clone" shortcut="⌘ + Drag" onClick={props.onCloneDrawing} />
          <Row label="Copy" shortcut="⌘ C" onClick={props.onCopyDrawing} />
          <div className="my-[4px] h-[1px] bg-[#363636]" />
          <Row label="Bring to front" onClick={() => props.onReorderDrawing('front')} />
          <Row label="Send to back" onClick={() => props.onReorderDrawing('back')} />
          <div className="my-[4px] h-[1px] bg-[#363636]" />
          <Row
            label={props.selectedDrawing.locked ? 'Unlock drawing' : 'Lock drawing'}
            checked={Boolean(props.selectedDrawing.locked)}
            onClick={props.onToggleLockDrawing}
          />
          <Row label="Hide drawing" onClick={props.onHideDrawing} />
          <Row
            label="Remove"
            shortcut="Del"
            accentClass="text-[#f87171]"
            onClick={props.onDeleteDrawing}
          />
        </>
      )}

      {menu.target === 'scale' && (
        <>
          <Row
            label="Auto (fits data to screen)"
            checked={props.autoScale}
            onClick={props.onToggleAutoScale}
          />
          <Row
            label="Lock price to bar ratio"
            checked={props.lockRatio}
            onClick={props.onToggleLockRatio}
          />
          <Row
            label="Invert scale"
            shortcut="⌥ I"
            checked={props.invertScale}
            onClick={props.onToggleInvertScale}
          />
          <div className="my-[4px] h-[1px] bg-[#363636]" />
          <Row
            label="Regular"
            checked={props.scaleMode === 'normal'}
            onClick={() => props.onSelectScaleMode('normal')}
          />
          <Row
            label="Percent"
            shortcut="⌥ P"
            checked={props.scaleMode === 'percent'}
            onClick={() => props.onSelectScaleMode('percent')}
          />
          <Row
            label="Indexed to 100"
            checked={props.scaleMode === 'indexed100'}
            onClick={() => props.onSelectScaleMode('indexed100')}
          />
          <Row
            label="Logarithmic"
            shortcut="⌥ L"
            checked={props.scaleMode === 'log'}
            onClick={() => props.onSelectScaleMode('log')}
          />
          <div className="my-[4px] h-[1px] bg-[#363636]" />
          <Row
            label={
              props.scalePlacement === 'right' ? 'Move scale to left' : 'Move scale to right'
            }
            onClick={props.onToggleScalePlacement}
          />
          <Row
            label="Countdown to bar close"
            checked={props.showCountdown}
            onClick={props.onToggleCountdown}
          />
          <Row
            label="Bid and ask labels"
            checked={props.showBidAsk}
            onClick={props.onToggleBidAsk}
          />
          <Row
            label="High and low price labels"
            checked={props.showHighLow}
            onClick={props.onToggleHighLow}
          />
          <Row
            label="Plus (+) button"
            checked={props.showPlusBtn}
            onClick={props.onTogglePlusBtn}
          />
          <div className="my-[4px] h-[1px] bg-[#363636]" />
          <Row label="Reset price scale" onClick={props.onResetView} />
          <Row label="More settings…" onClick={props.onOpenSettings} />
        </>
      )}
    </div>
  );
};

/* ==========================================================================
   3. In-Chart Symbol Search & Multi-Mode Compare Symbol Modal
   ========================================================================== */

export type CompareScalePlacement = 'same-pct' | 'new-scale' | 'new-pane';

export interface ActiveComparedSymbol {
  instrument: MarketInstrument;
  mode: CompareScalePlacement;
  color: string;
}

export const TvSymbolAndCompareModal: React.FC<{
  mode: 'symbol' | 'compare';
  initialQuery?: string;
  currentInstrument: MarketInstrument;
  comparedList: ActiveComparedSymbol[];
  onSelectSymbol: (inst: MarketInstrument) => void;
  onAddCompare: (inst: MarketInstrument, placement: CompareScalePlacement) => void;
  onRemoveCompare: (instrumentId: string) => void;
  onClose: () => void;
}> = ({
  mode,
  initialQuery = '',
  currentInstrument,
  comparedList,
  onSelectSymbol,
  onAddCompare,
  onRemoveCompare,
  onClose,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<string>('All');
  const cats = ['All', 'Forex', 'Crypto', 'Commodities', 'Indices', 'Stocks'];

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MARKET_INSTRUMENTS.filter((m) => {
      if (mode === 'compare' && m.id === currentInstrument.id) return false;
      if (category !== 'All' && m.category.toLowerCase() !== category.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return (
        m.symbol.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        m.chartTitle.toLowerCase().includes(q)
      );
    }).slice(0, 35);
  }, [category, currentInstrument.id, mode, query]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'symbol' ? 'Symbol Search' : 'Compare symbol'}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={onClose}
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[540px] rounded-[8px] bg-[#262626] border border-[#383838] shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="h-[46px] px-[16px] flex items-center justify-between border-b border-[#363636]">
          <span className="text-[15.5px] font-semibold text-white">
            {mode === 'symbol' ? 'Symbol Search' : 'Compare or Add Symbol'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-[#9ca3af] hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="p-[10px] border-b border-[#363636] space-y-[8px]">
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search symbol or description..."
            className="w-full h-[36px] rounded-[6px] bg-[#161a25] border border-white/10 focus:border-[#2962ff] px-[12px] text-[13.5px] text-white placeholder-[#787b86] outline-none"
          />
          <div className="flex items-center gap-[5px] flex-wrap">
            {cats.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`px-[10px] h-[26px] rounded-full text-[12px] font-medium cursor-pointer transition-colors ${
                  category === c
                    ? 'bg-[#f2f2f2] text-[#131722]'
                    : 'bg-[#323232] text-[#cbd5e1] hover:text-white'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          {mode === 'compare' && comparedList.length > 0 && (
            <div className="pt-[4px] flex items-center gap-[6px] flex-wrap">
              {comparedList.map((cmp) => (
                <span
                  key={cmp.instrument.id}
                  className="inline-flex items-center gap-[6px] px-[8px] py-[3px] rounded-[4px] bg-[#1e293b] border border-white/10 text-[11.5px] text-white"
                >
                  <span
                    className="w-[7px] h-[7px] rounded-full"
                    style={{ backgroundColor: cmp.color }}
                  />
                  <span>
                    {cmp.instrument.symbol} ({cmp.mode})
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveCompare(cmp.instrument.id)}
                    className="text-[#94a3b8] hover:text-[#f23645] cursor-pointer"
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="max-h-[300px] overflow-y-auto xm-scroll-container divide-y divide-white/[0.05]">
          {results.map((m) => {
            const existing = comparedList.find((c) => c.instrument.id === m.id);
            const isCurrent = m.id === currentInstrument.id;
            return (
              <div
                key={m.id}
                onClick={() => {
                  if (mode === 'symbol') {
                    onSelectSymbol(m);
                    onClose();
                  }
                }}
                className={`px-[16px] py-[9px] flex items-center justify-between gap-[10px] ${
                  mode === 'symbol' ? 'hover:bg-[#323232] cursor-pointer' : 'hover:bg-[#2d2d2d]'
                } ${isCurrent && mode === 'symbol' ? 'bg-[#2962ff]/20' : ''}`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-[8px]">
                    <span className="text-[13.5px] font-semibold text-white">{m.symbol}</span>
                    <span className="text-[11px] px-[5px] py-[0.5px] rounded bg-white/10 text-[#94a3b8]">
                      {m.category}
                    </span>
                  </div>
                  <div className="text-[11.5px] text-[#8c8c8c] truncate">{m.chartTitle}</div>
                </div>

                {mode === 'symbol' ? (
                  <span className="text-[11.5px] text-[#60a5fa] shrink-0">
                    {isCurrent ? 'Active ✓' : 'XM'}
                  </span>
                ) : existing ? (
                  <button
                    type="button"
                    onClick={() => onRemoveCompare(m.id)}
                    className="px-[9px] py-[4px] rounded-[4px] bg-[#f23645]/20 text-[#f87171] text-[11.5px] cursor-pointer"
                  >
                    Remove
                  </button>
                ) : (
                  <div className="flex items-center gap-[4px] shrink-0 text-[11px]">
                    <button
                      type="button"
                      onClick={() => onAddCompare(m, 'same-pct')}
                      className="px-[7px] py-[4px] rounded-[4px] bg-[#363636] hover:bg-[#2962ff] text-[#e2e8f0] hover:text-white cursor-pointer"
                    >
                      Same % scale
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddCompare(m, 'new-scale')}
                      className="px-[7px] py-[4px] rounded-[4px] bg-[#363636] hover:bg-[#2962ff] text-[#e2e8f0] hover:text-white cursor-pointer"
                    >
                      New price scale
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddCompare(m, 'new-pane')}
                      className="px-[7px] py-[4px] rounded-[4px] bg-[#363636] hover:bg-[#2962ff] text-[#e2e8f0] hover:text-white cursor-pointer"
                    >
                      New pane
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   4. TradingView Bar Replay Scrubber Toolbar
   ========================================================================== */

export const TvBarReplayToolbar: React.FC<{
  selectingCut: boolean;
  playing: boolean;
  speedMs: number;
  replayIndex: number;
  totalBars: number;
  onToggleSelectCut: () => void;
  onTogglePlay: () => void;
  onStepForward: () => void;
  onChangeSpeed: (ms: number) => void;
  onJumpToRealTime: () => void;
  onExit: () => void;
}> = ({
  selectingCut,
  playing,
  speedMs,
  replayIndex,
  totalBars,
  onToggleSelectCut,
  onTogglePlay,
  onStepForward,
  onChangeSpeed,
  onJumpToRealTime,
  onExit,
}) => (
  <div
    onMouseDown={(e) => e.stopPropagation()}
    className="absolute bottom-[48px] left-1/2 -translate-x-1/2 z-40 h-[40px] px-[10px] rounded-[7px] bg-[#262626] border border-[#383838] shadow-[0_10px_28px_rgba(0,0,0,0.68)] flex items-center gap-[8px] text-[12.5px] text-[#e0e3eb] select-none"
  >
    <button
      type="button"
      title="Jump to historical bar"
      onClick={onToggleSelectCut}
      className={`h-[28px] px-[8px] rounded-[4px] flex items-center gap-[5px] cursor-pointer transition-colors ${
        selectingCut ? 'bg-[#2962ff] text-white' : 'hover:bg-[#343434]'
      }`}
    >
      <span>✂</span>
      <span>{selectingCut ? 'Click chart bar…' : 'Jump to'}</span>
    </button>

    <div className="h-[18px] w-[1px] bg-[#3a3a3a]" />

    <button
      type="button"
      title={playing ? 'Pause' : 'Play'}
      onClick={onTogglePlay}
      className="w-[28px] h-[28px] rounded-[4px] bg-[#2962ff] hover:bg-[#1e53e5] text-white flex items-center justify-center cursor-pointer"
    >
      {playing ? '❚❚' : '▶'}
    </button>

    <button
      type="button"
      title="Forward +1 bar"
      disabled={replayIndex >= totalBars - 1}
      onClick={onStepForward}
      className={`h-[28px] px-[7px] rounded-[4px] flex items-center justify-center ${
        replayIndex < totalBars - 1
          ? 'hover:bg-[#343434] text-white cursor-pointer'
          : 'text-[#636363] cursor-default'
      }`}
    >
      ▶|
    </button>

    <select
      aria-label="Replay speed"
      value={speedMs}
      onChange={(e) => onChangeSpeed(Number(e.target.value))}
      className="h-[28px] rounded-[4px] bg-[#1b1b1b] border border-[#3d3d3d] px-[6px] text-[12px] text-white outline-none cursor-pointer"
    >
      <option value={1200}>0.5x</option>
      <option value={650}>1x</option>
      <option value={320}>2x</option>
      <option value={150}>5x</option>
      <option value={75}>10x</option>
    </select>

    <span className="text-[11.5px] text-[#94a3b8] tabular-nums px-[4px]">
      {replayIndex + 1} / {totalBars}
    </span>

    <button
      type="button"
      title="Go to real-time"
      onClick={onJumpToRealTime}
      className="h-[28px] px-[7px] rounded-[4px] hover:bg-[#343434] text-[11.5px] text-[#60a5fa] cursor-pointer"
    >
      ▶▶
    </button>

    <button
      type="button"
      title="Exit Bar Replay"
      onClick={onExit}
      className="w-[26px] h-[26px] rounded-[4px] hover:bg-[#f23645]/25 text-[#9ca3af] hover:text-[#f87171] flex items-center justify-center cursor-pointer"
    >
      ✕
    </button>
  </div>
);

/* ==========================================================================
   5. Slide-Over Object Tree & Data Window Drawer
   ========================================================================== */

export const TvObjectTreeDrawer: React.FC<{
  initialTab: 'objects' | 'data';
  instrument: MarketInstrument;
  activeBar: StudyBar | null;
  barIndex: number;
  timezone: TvTimezoneOption;
  drawings: ChartDrawing[];
  selectedDrawingId: string | null;
  studies: ActiveStudyInstance[];
  readoutsByStudy: Record<string, StudyReadoutPoint[]>;
  onSelectDrawing: (id: string) => void;
  onRenameDrawing: (id: string, name: string) => void;
  onToggleDrawingHidden: (id: string) => void;
  onToggleDrawingLock: (id: string) => void;
  onDeleteDrawing: (id: string) => void;
  onToggleStudyVisible: (instanceId: string) => void;
  onOpenStudySettings: (instanceId: string) => void;
  onRemoveStudy: (instanceId: string) => void;
  onClose: () => void;
}> = (props) => {
  const [tab, setTab] = useState<'objects' | 'data'>(props.initialTab);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  useEffect(() => {
    setTab(props.initialTab);
  }, [props.initialTab]);

  const bar = props.activeBar;
  const vol = bar ? deriveBarVolume(bar, props.barIndex) : 0;
  const diff = bar ? bar.close - bar.open : 0;
  const pct = bar && bar.open > 0 ? (diff / bar.open) * 100 : 0;

  return (
    <div
      onMouseDown={(e) => e.stopPropagation()}
      className="absolute top-0 right-0 bottom-[38px] w-[278px] z-40 bg-[#1e222d] border-l border-[#333a4d] shadow-2xl flex flex-col text-[#e0e3eb] select-none"
    >
      <div className="h-[40px] px-[12px] border-b border-[#333a4d] flex items-center justify-between">
        <div className="flex items-center gap-[14px] h-full text-[13px]">
          {(
            [
              ['objects', `Object Tree (${props.drawings.length + props.studies.length})`],
              ['data', 'Data Window'],
            ] as const
          ).map(([tid, lbl]) => (
            <button
              key={tid}
              type="button"
              onClick={() => setTab(tid)}
              className={`relative h-full flex items-center cursor-pointer ${
                tab === tid ? 'text-[#2962ff] font-semibold' : 'text-[#94a3b8] hover:text-white'
              }`}
            >
              <span>{lbl}</span>
              {tab === tid && (
                <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#2962ff]" />
              )}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={props.onClose}
          className="w-[24px] h-[24px] rounded hover:bg-white/10 text-[#94a3b8] hover:text-white flex items-center justify-center cursor-pointer"
        >
          ✕
        </button>
      </div>

      {tab === 'objects' ? (
        <div className="flex-1 overflow-y-auto xm-scroll-container p-[8px] space-y-[10px] text-[12.5px]">
          {/* Studies Group */}
          <div>
            <div className="px-[6px] pb-[4px] text-[10.5px] font-semibold uppercase tracking-wider text-[#8c8c8c]">
              Indicators ({props.studies.length})
            </div>
            {props.studies.length === 0 ? (
              <div className="px-[6px] py-[4px] text-[11.5px] text-[#64748b]">
                No active indicators
              </div>
            ) : (
              props.studies.map((st) => (
                <div
                  key={st.instanceId}
                  className="h-[30px] px-[8px] rounded-[4px] hover:bg-[#2a2f3d] flex items-center justify-between gap-[6px]"
                >
                  <span
                    className={`truncate ${
                      st.visible ? 'text-[#e2e8f0]' : 'text-[#64748b] line-through'
                    }`}
                  >
                    {formatStudyTitle(st, true)}
                  </span>
                  <div className="flex items-center gap-[4px] shrink-0 text-[#94a3b8]">
                    <button
                      type="button"
                      title={st.visible ? 'Hide' : 'Show'}
                      onClick={() => props.onToggleStudyVisible(st.instanceId)}
                      className="hover:text-white cursor-pointer px-[2px]"
                    >
                      {st.visible ? '👁' : '🚫'}
                    </button>
                    <button
                      type="button"
                      title="Settings"
                      onClick={() => props.onOpenStudySettings(st.instanceId)}
                      className="hover:text-white cursor-pointer px-[2px]"
                    >
                      ⚙
                    </button>
                    <button
                      type="button"
                      title="Remove"
                      onClick={() => props.onRemoveStudy(st.instanceId)}
                      className="hover:text-[#f23645] cursor-pointer px-[2px]"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Drawings Group */}
          <div>
            <div className="px-[6px] pb-[4px] text-[10.5px] font-semibold uppercase tracking-wider text-[#8c8c8c]">
              Drawings ({props.drawings.length})
            </div>
            {props.drawings.length === 0 ? (
              <div className="px-[6px] py-[4px] text-[11.5px] text-[#64748b]">
                No drawings on {props.instrument.symbol}
              </div>
            ) : (
              props.drawings.map((d) => {
                const label =
                  d.name || ALL_SUB_TOOLS_MAP[d.kind]?.label || d.kind;
                const sel = d.id === props.selectedDrawingId;
                return (
                  <div
                    key={d.id}
                    onClick={() => props.onSelectDrawing(d.id)}
                    className={`h-[32px] px-[8px] rounded-[4px] flex items-center justify-between gap-[6px] cursor-pointer ${
                      sel ? 'bg-[#2962ff]/25 text-white' : 'hover:bg-[#2a2f3d]'
                    }`}
                  >
                    <div className="flex items-center gap-[7px] min-w-0 flex-1">
                      <span
                        className="w-[8px] h-[8px] rounded-full shrink-0"
                        style={{ backgroundColor: d.style.color }}
                      />
                      {editingId === d.id ? (
                        <input
                          type="text"
                          autoFocus
                          value={editDraft}
                          onChange={(e) => setEditDraft(e.target.value)}
                          onBlur={() => {
                            props.onRenameDrawing(d.id, editDraft.trim());
                            setEditingId(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              props.onRenameDrawing(d.id, editDraft.trim());
                              setEditingId(null);
                            }
                          }}
                          className="w-full h-[22px] rounded bg-[#131722] px-[5px] text-[12px] text-white outline-none"
                        />
                      ) : (
                        <span
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            setEditingId(d.id);
                            setEditDraft(label);
                          }}
                          className={`truncate ${
                            d.hidden ? 'text-[#64748b] line-through' : ''
                          }`}
                        >
                          {label}
                        </span>
                      )}
                    </div>
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-[4px] shrink-0 text-[#94a3b8]"
                    >
                      <button
                        type="button"
                        title="Rename"
                        onClick={() => {
                          setEditingId(d.id);
                          setEditDraft(label);
                        }}
                        className="hover:text-white cursor-pointer px-[2px]"
                      >
                        ✎
                      </button>
                      <button
                        type="button"
                        title={d.locked ? 'Unlock' : 'Lock'}
                        onClick={() => props.onToggleDrawingLock(d.id)}
                        className="hover:text-white cursor-pointer px-[2px]"
                      >
                        {d.locked ? '🔒' : '🔓'}
                      </button>
                      <button
                        type="button"
                        title={d.hidden ? 'Show' : 'Hide'}
                        onClick={() => props.onToggleDrawingHidden(d.id)}
                        className="hover:text-white cursor-pointer px-[2px]"
                      >
                        {d.hidden ? '🚫' : '👁'}
                      </button>
                      <button
                        type="button"
                        title="Delete"
                        onClick={() => props.onDeleteDrawing(d.id)}
                        className="hover:text-[#f23645] cursor-pointer px-[2px]"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto xm-scroll-container p-[12px] space-y-[10px] text-[12px] tabular-nums">
          <div className="font-semibold text-white text-[13px]">
            {props.instrument.symbol} · {props.instrument.chartTitle}
          </div>
          {bar && (
            <div className="space-y-[5px] pb-[10px] border-b border-white/10">
              <div className="flex justify-between">
                <span className="text-[#94a3b8]">Time</span>
                <span className="text-white">
                  {formatBarTimestampInTz(bar.time, props.timezone, true)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#94a3b8]">Open</span>
                <span className="text-white">
                  {formatPrice(bar.open, props.instrument.decimals)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#94a3b8]">High</span>
                <span className="text-[#089981]">
                  {formatPrice(bar.high, props.instrument.decimals)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#94a3b8]">Low</span>
                <span className="text-[#f23645]">
                  {formatPrice(bar.low, props.instrument.decimals)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#94a3b8]">Close</span>
                <span className="text-white font-semibold">
                  {formatPrice(bar.close, props.instrument.decimals)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#94a3b8]">Change</span>
                <span className={diff >= 0 ? 'text-[#089981]' : 'text-[#f23645]'}>
                  {diff >= 0 ? '+' : ''}
                  {formatPrice(diff, props.instrument.decimals)} ({pct >= 0 ? '+' : ''}
                  {pct.toFixed(2)}%)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#94a3b8]">Volume</span>
                <span className="text-[#cbd5e1]">{formatCompactVolume(vol)}</span>
              </div>
            </div>
          )}

          {props.studies.map((st) => {
            const pts = props.readoutsByStudy[st.instanceId] ?? [];
            return (
              <div key={st.instanceId} className="space-y-[4px] pb-[8px] border-b border-white/[0.06]">
                <div className="text-[11.5px] font-semibold text-[#cbd5e1]">
                  {formatStudyTitle(st, true)}
                </div>
                {pts.map((pt, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span className="text-[#94a3b8]">{pt.label}</span>
                    <span style={{ color: pt.color }} className="font-medium">
                      {pt.value}
                    </span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ==========================================================================
   6. Go to Date (Alt+G) Calendar Popover & Timezone Picker Popover
   ========================================================================== */

export const TvGoToDatePopover: React.FC<{
  minTimeSec: number;
  maxTimeSec: number;
  onJumpToUnixSec: (targetUtc2Sec: number) => void;
  onClose: () => void;
}> = ({ minTimeSec, maxTimeSec, onJumpToUnixSec, onClose }) => {
  const defaultDate = useMemo(() => {
    const d = new Date(maxTimeSec * 1000);
    return d.toISOString().slice(0, 10);
  }, [maxTimeSec]);
  const [dateStr, setDateStr] = useState(defaultDate);
  const [timeStr, setTimeStr] = useState('12:00');

  const handleGo = () => {
    const [yyyy, mm, dd] = dateStr.split('-').map(Number);
    const [hh, mi] = timeStr.split(':').map(Number);
    if (!yyyy || !mm || !dd) return;
    const targetSec = Math.floor(
      Date.UTC(yyyy, mm - 1, dd, hh || 0, mi || 0, 0) / 1000
    );
    const clamped = Math.max(minTimeSec, Math.min(maxTimeSec, targetSec));
    onJumpToUnixSec(clamped);
    onClose();
  };

  return (
    <div
      onMouseDown={(e) => e.stopPropagation()}
      className="absolute left-[180px] bottom-[42px] z-50 w-[264px] rounded-[7px] bg-[#262626] border border-[#383838] shadow-2xl p-[14px] text-[13px] text-[#e0e3eb]"
    >
      <div className="flex items-center justify-between mb-[10px]">
        <span className="font-semibold text-white">Go to date</span>
        <button
          type="button"
          onClick={onClose}
          className="text-[#9ca3af] hover:text-white cursor-pointer"
        >
          ✕
        </button>
      </div>
      <div className="space-y-[8px]">
        <div>
          <label className="text-[11px] text-[#94a3b8] block mb-[3px]">Date</label>
          <input
            type="date"
            value={dateStr}
            onChange={(e) => setDateStr(e.target.value)}
            className="w-full h-[32px] rounded-[5px] bg-[#171717] border border-[#3e3e3e] focus:border-[#2962ff] px-[8px] text-white outline-none"
          />
        </div>
        <div>
          <label className="text-[11px] text-[#94a3b8] block mb-[3px]">Time</label>
          <input
            type="time"
            value={timeStr}
            onChange={(e) => setTimeStr(e.target.value)}
            className="w-full h-[32px] rounded-[5px] bg-[#171717] border border-[#3e3e3e] focus:border-[#2962ff] px-[8px] text-white outline-none"
          />
        </div>
        <div className="pt-[4px] flex justify-end gap-[6px]">
          <button
            type="button"
            onClick={onClose}
            className="h-[30px] px-[12px] rounded-[5px] border border-[#454545] hover:bg-[#323232] text-[12.5px] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleGo}
            className="h-[30px] px-[14px] rounded-[5px] bg-[#2962ff] hover:bg-[#1e53e5] text-white font-medium text-[12.5px] cursor-pointer"
          >
            Go to
          </button>
        </div>
      </div>
    </div>
  );
};

export const TvTimezonePopover: React.FC<{
  activeTzId: string;
  onSelectTz: (tzId: string) => void;
  onClose: () => void;
}> = ({ activeTzId, onSelectTz, onClose }) => (
  <div
    onMouseDown={(e) => e.stopPropagation()}
    className="absolute right-[96px] bottom-[42px] z-50 w-[236px] rounded-[6px] bg-[#262626] border border-[#383838] shadow-2xl py-[6px] text-[12.5px] text-[#e0e3eb]"
  >
    <div className="px-[12px] py-[4px] text-[10.5px] font-semibold uppercase tracking-wider text-[#8c8c8c]">
      Select Timezone
    </div>
    <div className="max-h-[260px] overflow-y-auto xm-scroll-container">
      {TV_TIMEZONES.map((tz) => {
        const active = tz.id === activeTzId;
        return (
          <button
            key={tz.id}
            type="button"
            onClick={() => {
              onSelectTz(tz.id);
              onClose();
            }}
            className={`w-full h-[31px] px-[12px] flex items-center justify-between text-left cursor-pointer transition-colors ${
              active
                ? 'bg-[#f2f2f2] text-[#131722] font-medium'
                : 'hover:bg-[#323232] hover:text-white'
            }`}
          >
            <span>{tz.menuLabel}</span>
            {active && <span>✓</span>}
          </button>
        );
      })}
    </div>
  </div>
);

/* ==========================================================================
   7. CSV Exporter & Timeline Event Badges (E / D / Lightning) + Hover Nav
   ========================================================================== */

export function downloadChartBarsAsCsv(params: {
  symbol: string;
  timeframe: string;
  bars: StudyBar[];
  studies: ActiveStudyInstance[];
  readoutsByInstance: Record<string, Map<number, StudyReadoutPoint[]>>;
}): void {
  const { symbol, timeframe, bars, studies, readoutsByInstance } = params;
  const studyHeaders = studies.map((s) => formatStudyTitle(s, true).replace(/,/g, ';'));
  const header = ['Timestamp_ISO', 'Open', 'High', 'Low', 'Close', 'Volume', ...studyHeaders];
  const rows = bars.map((b, idx) => {
    const iso = new Date((b.time - 7200) * 1000).toISOString();
    const vol = deriveBarVolume(b, idx);
    const stCols = studies.map((s) => {
      const pts = readoutsByInstance[s.instanceId]?.get(b.time) ?? [];
      return pts.map((p) => p.value.replace(/,/g, '')).join(' / ');
    });
    return [iso, b.open, b.high, b.low, b.close, vol, ...stCols].join(',');
  });
  const csv = [header.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${symbol.replace(/#$/, '')}_${timeframe}_data.csv`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export const TvTimelineEventsOverlay: React.FC<{
  instrument: MarketInstrument;
  bars: StudyBar[];
  timeToX: (time: UTCTimestamp) => number | null;
  plotWidth: number;
}> = ({ instrument, bars, timeToX, plotWidth }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const events = useMemo(() => {
    if (bars.length < 40) return [];
    const isStock = instrument.category === 'Stocks';
    const indices = [
      bars.length - 8,
      bars.length - 36,
      bars.length - 72,
      bars.length - 110,
    ].filter((i) => i >= 0 && i < bars.length);

    return indices.map((bIdx, k) => {
      const bar = bars[bIdx];
      const kind: 'E' | 'D' | '⚡' =
        k === 0
          ? '⚡'
          : isStock
            ? k % 2 === 1
              ? 'E'
              : 'D'
            : k % 2 === 1
              ? '⚡'
              : 'E';
      const title =
        kind === 'E'
          ? isStock
            ? `${instrument.symbol.replace(/#$/, '')} Quarterly Earnings`
            : 'Central Bank Rate Decision'
          : kind === 'D'
            ? `${instrument.symbol.replace(/#$/, '')} Cash Dividend ($0.26)`
            : `High-Impact Volatility Release (${instrument.symbol.replace(/#$/, '')})`;
      return { bIdx, time: bar.time, kind, title, price: bar.close };
    });
  }, [bars, instrument.category, instrument.symbol]);

  return (
    <div className="pointer-events-none absolute left-0 right-[76px] bottom-[31px] h-[22px] z-20">
      {events.map((ev, idx) => {
        const x = timeToX(ev.time);
        if (x === null || x < 48 || x > plotWidth - 20) return null;
        const bg =
          ev.kind === 'E'
            ? 'border-[#089981] text-[#089981] bg-[#0d2724]'
            : ev.kind === 'D'
              ? 'border-[#2962ff] text-[#60a5fa] bg-[#13203d]'
              : 'border-[#a855f7] text-[#d8b4fe] bg-[#241538]';
        return (
          <div
            key={`${ev.time}-${idx}`}
            style={{ left: Math.round(x) - 9 }}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            className="pointer-events-auto absolute bottom-0"
          >
            <span
              className={`w-[18px] h-[18px] rounded-full border text-[10px] font-bold flex items-center justify-center cursor-pointer shadow ${bg}`}
            >
              {ev.kind}
            </span>
            {hoveredIdx === idx && (
              <div className="absolute bottom-[24px] left-1/2 -translate-x-1/2 w-[200px] rounded-[6px] bg-[#262626] border border-[#383838] shadow-xl p-[8px] text-[11.5px] text-[#e2e8f0] z-50">
                <div className="font-semibold text-white">{ev.title}</div>
                <div className="text-[#94a3b8] mt-[2px]">
                  Close: {formatPrice(ev.price, instrument.decimals)}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export const TvFloatingCanvasNav: React.FC<{
  showScrollToLatest: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onScrollLeft: () => void;
  onScrollRight: () => void;
  onReset: () => void;
  onScrollToRealTime: () => void;
}> = ({
  showScrollToLatest,
  onZoomIn,
  onZoomOut,
  onScrollLeft,
  onScrollRight,
  onReset,
  onScrollToRealTime,
}) => (
  <>
    <div
      onMouseDown={(e) => e.stopPropagation()}
      className="opacity-0 group-hover/pane:opacity-100 transition-opacity absolute bottom-[36px] left-1/2 -translate-x-1/2 z-25 flex items-center gap-[4px] bg-[#1e2433]/90 border border-white/10 rounded-[6px] px-[5px] py-[3px] text-[#cbd5e1] shadow-lg"
    >
      <button
        type="button"
        title="Zoom out"
        onClick={onZoomOut}
        className="w-[24px] h-[22px] rounded hover:bg-white/10 hover:text-white flex items-center justify-center text-[14px] cursor-pointer"
      >
        −
      </button>
      <button
        type="button"
        title="Zoom in"
        onClick={onZoomIn}
        className="w-[24px] h-[22px] rounded hover:bg-white/10 hover:text-white flex items-center justify-center text-[14px] cursor-pointer"
      >
        +
      </button>
      <button
        type="button"
        title="Scroll left"
        onClick={onScrollLeft}
        className="w-[24px] h-[22px] rounded hover:bg-white/10 hover:text-white flex items-center justify-center text-[12px] cursor-pointer"
      >
        ‹
      </button>
      <button
        type="button"
        title="Scroll right"
        onClick={onScrollRight}
        className="w-[24px] h-[22px] rounded hover:bg-white/10 hover:text-white flex items-center justify-center text-[12px] cursor-pointer"
      >
        ›
      </button>
      <button
        type="button"
        title="Reset chart view (⌥R)"
        onClick={onReset}
        className="w-[24px] h-[22px] rounded hover:bg-white/10 hover:text-white flex items-center justify-center text-[12px] cursor-pointer"
      >
        ↺
      </button>
    </div>

    {showScrollToLatest && (
      <button
        type="button"
        title="Scroll to real-time"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={onScrollToRealTime}
        className="absolute bottom-[38px] right-[90px] z-30 w-[28px] h-[28px] rounded-full bg-[#262626] hover:bg-[#363636] border border-[#454545] text-[#e2e8f0] hover:text-white flex items-center justify-center shadow-lg cursor-pointer"
      >
        »
      </button>
    )}
  </>
);
