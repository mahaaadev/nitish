import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAppState } from '../context/AppStateContext';
import { findInstrumentBySymbol, formatDisplaySymbol } from '../data/marketsData';
import type { PortfolioPosition } from '../data/dashboardData';
import {
  MarketInstrumentIcon,
  TradingWorkspace,
  formatSignedUsd,
  parseCurrencyNum,
} from '../components/TradingWorkspace';
import { ChevronDown16Icon, XClose24Icon } from '../components/Icons';

type BlotterTab = 'open' | 'pending' | 'history' | 'alerts';
type VolumeViewMode = 'quantity' | 'lots';
type HistoryPeriod = 'All History' | 'Today' | 'Last 7 days' | 'Last 30 days' | 'Custom Period';

const HISTORY_PERIODS: HistoryPeriod[] = [
  'All History',
  'Today',
  'Last 7 days',
  'Last 30 days',
  'Custom Period',
];

const TAB_HASH_BY_ID: Record<BlotterTab, string> = {
  open: 'trades/positions',
  pending: 'trades/orders',
  history: 'trades/history',
  alerts: 'trades/price-alerts',
};

function parseBlotterTabFromHash(): BlotterTab {
  if (typeof window === 'undefined') return 'open';
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0].trim().toLowerCase();
  if (raw === 'trades/orders') return 'pending';
  if (raw === 'trades/history') return 'history';
  if (raw === 'trades/price-alerts') return 'alerts';
  return 'open';
}

/* Verbatim 24x24 Sliders / Quantity-Lots Menu Icon from https://my.xm.com/trades/positions */
const BlotterSliders24Icon: React.FC<{ className?: string }> = ({
  className = 'w-[24px] h-[24px] block',
}) => (
  <svg viewBox="0 0 24 24" className={className} fill="none">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M18 6C16.8954 6 16 6.89543 16 8C16 9.10457 16.8954 10 18 10C19.1046 10 20 9.10457 20 8C20 6.89543 19.1046 6 18 6ZM14.126 7C14.5701 5.27477 16.1362 4 18 4C20.2091 4 22 5.79086 22 8C22 10.2091 20.2091 12 18 12C16.1362 12 14.5701 10.7252 14.126 9L3 9C2.44772 9 2 8.55228 2 8C2 7.44772 2.44772 7 3 7L14.126 7ZM6 14C4.89543 14 4 14.8954 4 16C4 17.1046 4.89543 18 6 18C7.10457 18 8 17.1046 8 16C8 14.8954 7.10457 14 6 14ZM2 16C2 13.7909 3.79086 12 6 12C7.86384 12 9.42994 13.2748 9.87398 15L21 15C21.5523 15 22 15.4477 22 16C22 16.5523 21.5523 17 21 17L9.87398 17C9.42994 18.7252 7.86384 20 6 20C3.79086 20 2 18.2091 2 16Z"
      fill="currentColor"
    />
  </svg>
);

/* Exact xm-ion-empty-state: 148x148 concentric-plus SVG (--borders-400 #475569) + 32px gap + "Nothing here yet!" (--text-500 #94a3b8) + 24px gap + optional CTA */
const EmptyBlotterState: React.FC<{
  actionLabel?: string;
  actionWidthClass?: string;
  onAction?: () => void;
}> = ({ actionLabel, actionWidthClass = 'w-[184px]', onAction }) => (
  <div className="flex-1 flex flex-col items-center justify-center text-center">
    <svg
      viewBox="0 0 150 150"
      className="w-[148px] h-[148px] text-[#475569] shrink-0 block"
      fill="none"
      aria-hidden="true"
    >
      <g transform="translate(0.000001 0.000001)">
        <g transform="translate(151.475143 -7.01)">
          <g transform="translate(-76.475143,82.01) scale(0.99982,0.99982)">
            <circle fill="none" stroke="currentColor" strokeWidth="4" r="35" />
          </g>
          <g transform="translate(-76.475143,82.01) scale(0.999205,0.999205)">
            <circle opacity="0.3" fill="none" stroke="currentColor" strokeWidth="4" r="52.5" />
          </g>
          <g transform="translate(-76.475143,82.01) scale(0.998017,0.998017)">
            <circle opacity="0.1" fill="none" stroke="currentColor" strokeWidth="4" r="70" />
          </g>
          <g transform="translate(-76.475143,82.01) scale(1,1)">
            <g transform="translate(-96.024864,-91.010002)">
              <path
                d="M82.452383,60.151879v28"
                transform="translate(13.572474 16.858121)"
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M82.452383,60.151879v28"
                transform="matrix(0 1 -1 0 170.176736 8.557617)"
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </g>
        </g>
      </g>
    </svg>

    <div className="mt-[32px] text-[14px] leading-[20px] font-normal text-[#94a3b8]">
      Nothing here yet!
    </div>

    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className={`mt-[24px] ${actionWidthClass} h-[40px] px-[14px] rounded-[8px] border border-[#b9c9df]/[0.4] hover:bg-white/[0.06] text-[14px] leading-[20px] font-semibold text-white inline-flex items-center justify-center transition-colors cursor-pointer`}
      >
        {actionLabel}
      </button>
    )}
  </div>
);

function formatPositionVolume(
  rawLabel: string,
  symbol: string,
  mode: VolumeViewMode,
  shortLabel?: string
): string {
  if (mode === 'quantity') return rawLabel;
  if (shortLabel && /lot/i.test(shortLabel)) return shortLabel;
  if (/lot/i.test(rawLabel)) return rawLabel;
  const inst = findInstrumentBySymbol(symbol);
  const numMatch = rawLabel.match(/([\d.]+)/);
  const qty = numMatch ? parseFloat(numMatch[1]) : inst.defaultQty;
  const lots = qty / Math.max(inst.contractSize, 1);
  const formatted = lots >= 0.01 ? lots.toFixed(2) : qty.toFixed(2);
  return `${formatted} Lot(s)`;
}

export const PortfolioPage: React.FC = () => {
  const {
    selectedSymbol,
    setSelectedSymbol,
    selectedAccount,
    positions,
    pendingOrders,
    closedPositions,
    priceAlerts,
    closePosition,
    cancelPendingOrder,
    removePriceAlert,
    navigate,
    showToast,
  } = useAppState();

  const [activeTab, setActiveTab] = useState<BlotterTab>(() => parseBlotterTabFromHash());
  const [volumeViewMode, setVolumeViewMode] = useState<VolumeViewMode>('quantity');
  const [volumeMenuOpen, setVolumeMenuOpen] = useState<boolean>(false);
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [blotterCollapsed, setBlotterCollapsed] = useState<boolean>(false);
  const [mobileView, setMobileView] = useState<'blotter' | 'chart'>('blotter');
  const [openPriceAlertSeq, setOpenPriceAlertSeq] = useState<number>(0);

  // History filters (matches live XM /trades/history Period & Instruments popovers)
  const [historyPeriod, setHistoryPeriod] = useState<HistoryPeriod>('Today');
  const [periodPopoverOpen, setPeriodPopoverOpen] = useState<boolean>(false);
  const [selectedHistorySymbols, setSelectedHistorySymbols] = useState<string[]>([]);
  const [draftHistorySymbols, setDraftHistorySymbols] = useState<string[]>([]);
  const [instrumentFilterOpen, setInstrumentFilterOpen] = useState<boolean>(false);

  const menuRef = useRef<HTMLDivElement | null>(null);
  const tabButtonRefs = useRef<Record<BlotterTab, HTMLButtonElement | null>>({
    open: null,
    pending: null,
    history: null,
    alerts: null,
  });

  // Sync sub-route hash (#/trades/positions | orders | history | price-alerts) on load & browser Back/Forward
  useEffect(() => {
    const syncInitialHash = () => {
      if (typeof window === 'undefined') return;
      const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0].trim().toLowerCase();
      if (raw === 'portfolio' || raw === 'trades') {
        window.history.replaceState(null, '', '#/trades/positions');
      }
    };
    syncInitialHash();

    const onHashChange = () => {
      setActiveTab(parseBlotterTabFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Close popovers on Escape or outside click
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (menuRef.current && !menuRef.current.contains(t)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setVolumeMenuOpen(false);
        setPeriodPopoverOpen(false);
        setInstrumentFilterOpen(false);
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const handleSelectTab = (tab: BlotterTab) => {
    setActiveTab(tab);
    setPeriodPopoverOpen(false);
    setInstrumentFilterOpen(false);
    setVolumeMenuOpen(false);
    if (typeof window !== 'undefined') {
      const nextHash = `#/${TAB_HASH_BY_ID[tab]}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash);
      }
    }
    requestAnimationFrame(() => {
      tabButtonRefs.current[tab]?.scrollIntoView({
        block: 'nearest',
        inline: 'center',
        behavior: 'smooth',
      });
    });
  };

  const totalOpenPnl = useMemo(
    () => positions.reduce((sum, p) => sum + parseCurrencyNum(p.pnl), 0),
    [positions]
  );

  const sortedPositions = useMemo(() => {
    if (!sortAsc) return positions;
    return [...positions].sort((a, b) => parseCurrencyNum(b.pnl) - parseCurrencyNum(a.pnl));
  }, [positions, sortAsc]);

  const periodFilteredHistory = useMemo(() => {
    return closedPositions.filter((item) => {
      if (historyPeriod === 'Today') {
        const now = new Date();
        const dd = String(now.getDate()).padStart(2, '0');
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const todayPrefix = `${dd}/${mm}/`;
        return item.closedAt.startsWith(todayPrefix);
      }
      return true;
    });
  }, [closedPositions, historyPeriod]);

  const historySymbolsInPeriod = useMemo(() => {
    const set = new Set<string>();
    periodFilteredHistory.forEach((c) => set.add(formatDisplaySymbol(c.symbol, selectedAccount)));
    return Array.from(set);
  }, [periodFilteredHistory, selectedAccount]);

  const filteredHistory = useMemo(() => {
    if (selectedHistorySymbols.length === 0) return periodFilteredHistory;
    return periodFilteredHistory.filter((item) => {
      const disp = formatDisplaySymbol(item.symbol, selectedAccount);
      return selectedHistorySymbols.includes(disp);
    });
  }, [periodFilteredHistory, selectedHistorySymbols, selectedAccount]);

  const handleClosePosition = (e: React.MouseEvent, pos: PortfolioPosition) => {
    e.stopPropagation();
    const disp = formatDisplaySymbol(pos.symbol, selectedAccount);
    closePosition(pos.id);
    showToast(`Closed ${disp} (${pos.quantityFull}) · Realized ${pos.pnl}`);
  };

  const handleCloseAll = () => {
    if (positions.length === 0) return;
    const count = positions.length;
    [...positions].forEach((p) => closePosition(p.id));
    setMenuOpen(false);
    showToast(`Closed all ${count} open position${count > 1 ? 's' : ''}`);
  };

  const handleSelectPositionCard = (symbol: string) => {
    setSelectedSymbol(symbol);
    setMobileView('chart');
  };

  const instrumentsFilterLabel =
    selectedHistorySymbols.length === 0
      ? 'Instruments'
      : selectedHistorySymbols.length === 1
        ? selectedHistorySymbols[0]
        : `Instruments (${selectedHistorySymbols.length})`;

  const isAllDraftSelected = draftHistorySymbols.length === 0;

  return (
    <div className="w-full h-full flex overflow-hidden bg-[#101729]">
      {/* === LEFT 319px TRADES BLOTTER SIDEBAR (Exact live my.xm.com/trades/positions: 319x900) === */}
      {!blotterCollapsed && (
        <aside
          aria-label="Trades Blotter"
          className={`${
            mobileView === 'blotter' ? 'flex' : 'hidden desktop:flex'
          } w-full desktop:w-[319px] h-full shrink-0 border-r border-[#1d263a] bg-[#101729] flex-col overflow-hidden select-none relative`}
        >
          {/* Blotter Header (ion-header.desktop: pt-8px, 56px toolbar, px-24px, gap-16px right 24x24 icons) */}
          <div className="pt-[8px] shrink-0">
            <div className="h-[56px] px-[24px] flex items-center justify-between">
              <h1 className="text-[20px] font-semibold text-white leading-[24px] m-0">
                Trades
              </h1>
              <div className="flex items-center gap-[16px]">
                <button
                  type="button"
                  aria-label="Volume display options"
                  aria-expanded={volumeMenuOpen}
                  onClick={() => {
                    setVolumeMenuOpen((o) => !o);
                    setPeriodPopoverOpen(false);
                    setInstrumentFilterOpen(false);
                  }}
                  className={`w-[24px] h-[24px] rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                    volumeMenuOpen ? 'text-white' : 'text-[#94a3b8] hover:text-white'
                  }`}
                >
                  <BlotterSliders24Icon className="w-[24px] h-[24px] block" />
                </button>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setBlotterCollapsed(true)}
                  className="hidden desktop:flex w-[24px] h-[24px] rounded-full items-center justify-center text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <XClose24Icon className="w-[24px] h-[24px]" />
                </button>
              </div>
            </div>
          </div>

          {/* 4 Pill Tabs Bar (ion-toolbar.blotter-tabs: px-16px, gap-4px, 32px h, 14px/20px semibold, slim horizontal scrollbar) */}
          <div className="px-[16px] pb-[2px] flex items-center gap-[4px] shrink-0 xm-tabs-scrollbar">
            {(
              [
                { id: 'open' as BlotterTab, label: 'Open Positions', count: positions.length },
                { id: 'pending' as BlotterTab, label: 'Pending Orders', count: pendingOrders.length },
                { id: 'history' as BlotterTab, label: 'History', count: 0 },
                { id: 'alerts' as BlotterTab, label: 'Price Alerts', count: priceAlerts.length },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabButtonRefs.current[tab.id] = el;
                  }}
                  type="button"
                  onClick={() => handleSelectTab(tab.id)}
                  className={`h-[32px] px-[16px] rounded-full text-[14px] leading-[20px] font-semibold inline-flex items-center gap-[6px] whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                    active
                      ? 'bg-[#f8f9fd] text-[#0c111d]'
                      : 'bg-[#94a3b8]/[0.12] hover:bg-[#94a3b8]/[0.18] text-[#94a3b8] hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.count > 0 && (
                    <span className="min-w-[16px] h-[16px] px-[5px] rounded-full bg-[#e68a2e] text-white text-[11px] font-bold inline-flex items-center justify-center tabular-nums leading-none">
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Aggregate PnL Header Row (only when Open Positions has trades) */}
          {activeTab === 'open' && positions.length > 0 && (
            <div className="px-[16px] py-[12px] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-[10px]">
                <button
                  type="button"
                  aria-label="Sort positions by PnL"
                  title="Sort by PnL"
                  onClick={() => setSortAsc((s) => !s)}
                  className={`w-[32px] h-[32px] rounded-[8px] border flex items-center justify-center transition-colors cursor-pointer ${
                    sortAsc
                      ? 'border-[#3b82f6] bg-[#1a243b] text-[#60a5fa]'
                      : 'border-[#263149] bg-[#101729] hover:bg-[#182135] text-[#94a3b8]'
                  }`}
                >
                  <svg viewBox="0 0 18 18" className="w-[15px] h-[15px]" fill="none">
                    <path
                      d="M6.2 4.5V13.5M6.2 4.5L4 6.7M6.2 4.5L8.4 6.7M11.8 13.5V4.5M11.8 13.5L9.6 11.3M11.8 13.5L14 11.3"
                      stroke="currentColor"
                      strokeWidth="1.45"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
                <div className="flex flex-col leading-tight">
                  <span className="text-[10.5px] text-[#7b89a0]">PnL</span>
                  <span
                    className={`text-[14px] font-bold tabular-nums mt-[1px] ${
                      totalOpenPnl >= 0 ? 'text-[#17b26a]' : 'text-[#f04438]'
                    }`}
                  >
                    {formatSignedUsd(totalOpenPnl)}
                  </span>
                </div>
              </div>

              {/* Vertical 3-Dots Action Menu */}
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  aria-label="Position options"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="w-[32px] h-[32px] rounded-[8px] border border-[#263149] bg-[#101729] hover:bg-[#182135] text-[#cbd5e1] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <svg viewBox="0 0 18 18" className="w-[15px] h-[15px]" fill="currentColor">
                    <circle cx="9" cy="4.5" r="1.2" />
                    <circle cx="9" cy="9" r="1.2" />
                    <circle cx="9" cy="13.5" r="1.2" />
                  </svg>
                </button>

                {menuOpen && (
                  <div className="absolute right-0 top-[38px] w-[196px] rounded-[12px] bg-[#1e273c] border border-white/[0.1] shadow-2xl p-[5px] z-50 text-[12.5px]">
                    <button
                      type="button"
                      onClick={() => {
                        handleSelectTab('history');
                        setMenuOpen(false);
                      }}
                      className="w-full px-[10px] py-[8px] rounded-[8px] text-left text-[#cbd5e1] hover:bg-white/[0.06] flex items-center justify-between cursor-pointer"
                    >
                      <span>Closed History</span>
                      <span className="text-[11px] text-[#8e9bb0] tabular-nums">
                        {closedPositions.length}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCloseAll}
                      className="w-full px-[10px] py-[8px] rounded-[8px] text-left text-[#f97066] hover:bg-[#f04438]/15 cursor-pointer"
                    >
                      Close All Positions
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* History Filter Bar: Today v | Instruments v (Matches step_22_shot_1.png at y=110) */}
          {activeTab === 'history' && (
            <div className="px-[16px] pt-[8px] pb-[6px] flex items-center gap-[12px] shrink-0">
              <button
                type="button"
                aria-expanded={periodPopoverOpen}
                onClick={() => {
                  setPeriodPopoverOpen((o) => !o);
                  setInstrumentFilterOpen(false);
                  setVolumeMenuOpen(false);
                }}
                className="inline-flex items-center gap-[4px] text-[13px] leading-[18px] font-normal text-[#cbd5e1] hover:text-white cursor-pointer"
              >
                <span>{historyPeriod}</span>
                <ChevronDown16Icon
                  className={`w-[16px] h-[16px] text-[#94a3b8] transition-transform ${
                    periodPopoverOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <button
                type="button"
                aria-expanded={instrumentFilterOpen}
                onClick={() => {
                  setDraftHistorySymbols(selectedHistorySymbols);
                  setInstrumentFilterOpen((o) => !o);
                  setPeriodPopoverOpen(false);
                  setVolumeMenuOpen(false);
                }}
                className="inline-flex items-center gap-[4px] text-[13px] leading-[18px] font-normal text-[#cbd5e1] hover:text-white cursor-pointer"
              >
                <span>{instrumentsFilterLabel}</span>
                <ChevronDown16Icon
                  className={`w-[16px] h-[16px] text-[#94a3b8] transition-transform ${
                    instrumentFilterOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>
          )}

          {/* TAB BODY */}
          <div className="flex-1 overflow-y-auto xm-scroll-container px-[16px] pt-[16px] pb-[16px] flex flex-col">
            {/* 1. OPEN POSITIONS (/trades/positions) */}
            {activeTab === 'open' && (
              <>
                {sortedPositions.length === 0 ? (
                  <EmptyBlotterState
                    actionLabel="Open a position"
                    onAction={() => navigate('markets')}
                  />
                ) : (
                  <div className="space-y-[8px]">
                    {sortedPositions.map((pos) => {
                      const inst = findInstrumentBySymbol(pos.symbol);
                      const disp = formatDisplaySymbol(pos.symbol, selectedAccount);
                      const isSelected =
                        selectedSymbol.toLowerCase() === pos.symbol.toLowerCase();
                      const isBuy = pos.direction === 'buy';
                      return (
                        <div
                          key={pos.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => handleSelectPositionCard(pos.symbol)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleSelectPositionCard(pos.symbol);
                            }
                          }}
                          className={`rounded-[14px] bg-[#182135] hover:bg-[#1e2942] border px-[14px] py-[13px] flex items-center justify-between gap-[10px] transition-colors cursor-pointer ${
                            isSelected ? 'border-[#2c3b5a]' : 'border-transparent'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-[7px]">
                              <MarketInstrumentIcon instrument={inst} size={22} />
                              <span className="text-[13px] font-bold text-[#e2e8f0] truncate">
                                {disp}
                              </span>
                            </div>
                            <div className="mt-[5px] flex items-center gap-[5px] text-[11.5px] text-[#8e9bb0] tabular-nums">
                              <span className={isBuy ? 'text-[#28b978]' : 'text-[#f04438]'}>
                                {isBuy ? '↗' : '↘'}
                              </span>
                              <span>
                                {formatPositionVolume(
                                  pos.quantityFull,
                                  pos.symbol,
                                  volumeViewMode,
                                  pos.quantityShort
                                )}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-[12px] shrink-0">
                            <span
                              className={`text-[13px] font-semibold tabular-nums ${
                                pos.pnlPositive ? 'text-[#17b26a]' : 'text-[#f04438]'
                              }`}
                            >
                              {pos.pnl}
                            </span>
                            <button
                              type="button"
                              aria-label={`Close ${disp} position`}
                              title="Close position"
                              onClick={(e) => handleClosePosition(e, pos)}
                              className="w-[32px] h-[32px] rounded-full bg-[#242f47] hover:bg-[#f04438] text-[#cbd5e1] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <svg viewBox="0 0 16 16" className="w-[13px] h-[13px]" fill="none">
                                <path
                                  d="M4.2 4.2L11.8 11.8M11.8 4.2L4.2 11.8"
                                  stroke="currentColor"
                                  strokeWidth="1.8"
                                  strokeLinecap="round"
                                />
                              </svg>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* 2. PENDING ORDERS (/trades/orders — exact match: "Nothing here yet!" + "Open a position") */}
            {activeTab === 'pending' && (
              <>
                {pendingOrders.length === 0 ? (
                  <EmptyBlotterState
                    actionLabel="Open a position"
                    onAction={() => navigate('markets')}
                  />
                ) : (
                  <div className="pt-[10px] space-y-[8px]">
                    {pendingOrders.map((ord) => {
                      const inst = findInstrumentBySymbol(ord.symbol);
                      const disp = formatDisplaySymbol(ord.symbol, selectedAccount);
                      const isBuy = ord.direction === 'buy';
                      return (
                        <div
                          key={ord.id}
                          onClick={() => handleSelectPositionCard(ord.symbol)}
                          className="rounded-[14px] bg-[#182135] hover:bg-[#1e2942] px-[14px] py-[12px] flex items-center justify-between gap-[10px] cursor-pointer transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-[7px]">
                              <MarketInstrumentIcon instrument={inst} size={22} />
                              <span className="text-[13px] font-bold text-white truncate">
                                {disp}
                              </span>
                              <span
                                className={`px-[6px] py-[1px] rounded-[5px] text-[10px] font-semibold ${
                                  isBuy
                                    ? 'bg-[#123828] text-[#47cd89]'
                                    : 'bg-[#4f2424] text-[#f97066]'
                                }`}
                              >
                                {isBuy ? 'Buy Pending' : 'Sell Pending'}
                              </span>
                            </div>
                            <div className="mt-[4px] text-[11.5px] text-[#8e9bb0] tabular-nums">
                              {formatPositionVolume(ord.quantityFull, ord.symbol, volumeViewMode)} @{' '}
                              <span className="text-white font-semibold">{ord.triggerPrice}</span>
                            </div>
                            <div className="mt-[2px] text-[10.5px] text-[#64758b]">
                              {ord.gtc ? 'GTC' : `Expires ${ord.expiryLabel}`}
                            </div>
                          </div>

                          <button
                            type="button"
                            aria-label={`Cancel pending order ${disp}`}
                            title="Cancel pending order"
                            onClick={(e) => {
                              e.stopPropagation();
                              cancelPendingOrder(ord.id);
                              showToast(`Cancelled pending ${isBuy ? 'Buy' : 'Sell'} order on ${disp}`);
                            }}
                            className="w-[30px] h-[30px] rounded-full bg-[#242f47] hover:bg-[#f04438] text-[#cbd5e1] hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                          >
                            <svg viewBox="0 0 16 16" className="w-[12px] h-[12px]" fill="none">
                              <path
                                d="M4.2 4.2L11.8 11.8M11.8 4.2L4.2 11.8"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                              />
                            </svg>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* 3. CLOSED HISTORY (/trades/history — exact match: ONLY 148x148 SVG + "Nothing here yet!", no extra subtitle/CTA) */}
            {activeTab === 'history' && (
              <>
                {filteredHistory.length === 0 ? (
                  <EmptyBlotterState />
                ) : (
                  <div className="pt-[6px] space-y-[8px]">
                    {filteredHistory.map((item) => {
                      const inst = findInstrumentBySymbol(item.symbol);
                      const disp = formatDisplaySymbol(item.symbol, selectedAccount);
                      return (
                        <div
                          key={item.id}
                          onClick={() => handleSelectPositionCard(item.symbol)}
                          className="rounded-[14px] bg-[#182135] hover:bg-[#1e2942] px-[14px] py-[12px] flex items-center justify-between gap-[10px] cursor-pointer transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-[7px]">
                              <MarketInstrumentIcon instrument={inst} size={22} />
                              <span className="text-[13px] font-bold text-white truncate">
                                {disp}
                              </span>
                            </div>
                            <div className="mt-[4px] text-[11px] text-[#8e9bb0] tabular-nums">
                              <span
                                className={
                                  item.direction === 'buy' ? 'text-[#28b978]' : 'text-[#f04438]'
                                }
                              >
                                {item.direction === 'buy' ? '↗' : '↘'}
                              </span>{' '}
                              {formatPositionVolume(item.quantity, item.symbol, volumeViewMode)} ·{' '}
                              {item.closedAt}
                            </div>
                          </div>
                          <div className="text-right tabular-nums shrink-0">
                            <div
                              className={`text-[13px] font-semibold ${
                                item.pnlPositive ? 'text-[#17b26a]' : 'text-[#f04438]'
                              }`}
                            >
                              {item.pnl}
                            </div>
                            <div className="text-[10.5px] text-[#7b89a0]">
                              {item.openPrice} → {item.closePrice}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* 4. PRICE ALERTS (/trades/price-alerts — exact match: "Nothing here yet!" + "Add a price alert") */}
            {activeTab === 'alerts' && (
              <>
                {priceAlerts.length === 0 ? (
                  <EmptyBlotterState
                    actionLabel="Add a price alert"
                    actionWidthClass="w-[148px]"
                    onAction={() => setOpenPriceAlertSeq((s) => s + 1)}
                  />
                ) : (
                  <div className="pt-[10px] space-y-[8px]">
                    {priceAlerts.map((al) => {
                      const inst = findInstrumentBySymbol(al.symbol);
                      const disp = formatDisplaySymbol(al.symbol, selectedAccount);
                      return (
                        <div
                          key={al.id}
                          onClick={() => handleSelectPositionCard(al.symbol)}
                          className="rounded-[14px] bg-[#182135] hover:bg-[#1e2942] px-[14px] py-[12px] flex items-center justify-between gap-[10px] cursor-pointer transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-[7px]">
                              <MarketInstrumentIcon instrument={inst} size={22} />
                              <span className="text-[13px] font-bold text-white truncate">
                                {disp}
                              </span>
                              <span
                                className={`px-[6px] py-[1px] rounded-[5px] text-[10px] font-semibold uppercase ${
                                  al.side === 'buy'
                                    ? 'bg-[#123828] text-[#47cd89]'
                                    : 'bg-[#4f2424] text-[#f97066]'
                                }`}
                              >
                                {al.side}
                              </span>
                            </div>
                            <div className="mt-[4px] text-[12px] text-[#8e9bb0] tabular-nums">
                              Target:{' '}
                              <span className="text-white font-semibold">{al.targetPrice}</span>
                            </div>
                            <div className="mt-[2px] text-[10.5px] text-[#64758b]">
                              Created {al.createdAt}
                            </div>
                          </div>

                          <button
                            type="button"
                            aria-label={`Delete alert for ${disp}`}
                            title="Delete alert"
                            onClick={(e) => {
                              e.stopPropagation();
                              removePriceAlert(al.id);
                              showToast(`Removed price alert on ${disp}`);
                            }}
                            className="w-[30px] h-[30px] rounded-full bg-[#242f47] hover:bg-[#f04438] text-[#cbd5e1] hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                          >
                            <svg viewBox="0 0 16 16" className="w-[12px] h-[12px]" fill="none">
                              <path
                                d="M4.2 4.2L11.8 11.8M11.8 4.2L4.2 11.8"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                              />
                            </svg>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </aside>
      )}

      {/* === SLIDERS POPOVER: View in Quantity / View in Lots (Matches step_18_shot_1.png at top:48px, left:44px) === */}
      {volumeMenuOpen && (
        <div
          className="fixed inset-0 z-[75]"
          onClick={() => setVolumeMenuOpen(false)}
        >
          <div
            role="menu"
            aria-label="Quantity or Lots Switcher"
            onClick={(e) => e.stopPropagation()}
            className="fixed top-[48px] left-[16px] desktop:left-[44px] w-[290px] rounded-[16px] bg-[#161e31] border border-white/[0.06] shadow-2xl overflow-hidden"
          >
            {(
              [
                { id: 'quantity' as VolumeViewMode, label: 'View in Quantity' },
                { id: 'lots' as VolumeViewMode, label: 'View in Lots' },
              ] as const
            ).map((opt, idx) => {
              const selected = volumeViewMode === opt.id;
              return (
                <div key={opt.id}>
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={selected}
                    onClick={() => {
                      setVolumeViewMode(opt.id);
                      setVolumeMenuOpen(false);
                    }}
                    className="w-full h-[54px] px-[18px] flex items-center justify-between text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
                  >
                    <span className="text-[14px] font-medium text-white">{opt.label}</span>
                    <span
                      className={`w-[20px] h-[20px] rounded-full shrink-0 transition-colors ${
                        selected
                          ? 'border-[6px] border-[#17b26a] bg-[#161e31]'
                          : 'border-[1.5px] border-[#475569] bg-transparent'
                      }`}
                    />
                  </button>
                  {idx === 0 && <div className="mx-[18px] h-[1px] bg-white/[0.07]" />}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* === HISTORY PERIOD POPOVER (Matches step_24_shot_1.png at top:128px, left:97px) === */}
      {periodPopoverOpen && (
        <div
          className="fixed inset-0 z-[75] bg-black/30"
          onClick={() => setPeriodPopoverOpen(false)}
        >
          <div
            role="dialog"
            aria-label="Period"
            onClick={(e) => e.stopPropagation()}
            className="fixed top-[128px] left-[16px] desktop:left-[97px] w-[292px] rounded-[16px] bg-[#243046] shadow-2xl overflow-hidden"
          >
            <div className="px-[20px] pt-[16px] pb-[10px] flex items-center justify-between">
              <h3 className="text-[16px] font-semibold text-white m-0">Period</h3>
              <button
                type="button"
                aria-label="Close Period menu"
                onClick={() => setPeriodPopoverOpen(false)}
                className="w-[24px] h-[24px] rounded-md hover:bg-white/10 text-[#cbd5e1] hover:text-white flex items-center justify-center cursor-pointer"
              >
                <XClose24Icon className="w-[22px] h-[22px]" />
              </button>
            </div>
            <div className="pb-[8px]">
              {HISTORY_PERIODS.map((p, idx) => {
                const selected = historyPeriod === p;
                return (
                  <div key={p}>
                    <button
                      type="button"
                      onClick={() => {
                        setHistoryPeriod(p);
                        setPeriodPopoverOpen(false);
                      }}
                      className="w-full h-[46px] px-[20px] text-left text-[14px] font-medium text-white hover:bg-white/[0.04] flex items-center gap-[12px] transition-colors cursor-pointer"
                    >
                      <span>{p}</span>
                      {selected && (
                        <svg
                          viewBox="0 0 20 20"
                          className="w-[18px] h-[18px] shrink-0 block"
                          fill="none"
                        >
                          <path
                            fillRule="evenodd"
                            clipRule="evenodd"
                            d="M17.2559 4.41009C17.5814 4.73553 17.5814 5.26317 17.2559 5.5886L8.08926 14.7553C7.76382 15.0807 7.23618 15.0807 6.91074 14.7553L2.74408 10.5886C2.41864 10.2632 2.41864 9.73553 2.74408 9.41009C3.06951 9.08466 3.59715 9.08466 3.92259 9.41009L7.5 12.9875L16.0774 4.41009C16.4028 4.08466 16.9305 4.08466 17.2559 4.41009Z"
                            fill="#17B26A"
                          />
                        </svg>
                      )}
                    </button>
                    {idx < HISTORY_PERIODS.length - 1 && (
                      <div className="mx-[20px] h-[1px] bg-white/[0.07]" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* === HISTORY INSTRUMENTS POPOVER (Matches step_24_shot_2.png at top:127px, left:247px with green checkbox + Apply / Cancel) === */}
      {instrumentFilterOpen && (
        <div
          className="fixed inset-0 z-[75] bg-black/30"
          onClick={() => setInstrumentFilterOpen(false)}
        >
          <div
            role="dialog"
            aria-label="Instruments"
            onClick={(e) => e.stopPropagation()}
            className="fixed top-[127px] left-[16px] desktop:left-[247px] w-[292px] rounded-[16px] bg-[#243046] shadow-2xl overflow-hidden"
          >
            <div className="px-[20px] pt-[18px] pb-[10px]">
              <h3 className="text-[16px] font-semibold text-white m-0">Instruments</h3>
            </div>

            <div className="px-[20px] max-h-[220px] overflow-y-auto xm-scroll-container">
              {/* All Instruments Checkbox Row */}
              <button
                type="button"
                onClick={() => setDraftHistorySymbols([])}
                className="w-full h-[46px] flex items-center justify-between text-left cursor-pointer"
              >
                <span className="text-[14px] font-medium text-white">All Instruments</span>
                <span
                  className={`w-[16px] h-[16px] rounded-[4px] flex items-center justify-center shrink-0 transition-colors ${
                    isAllDraftSelected
                      ? 'bg-[#17b26a] text-white'
                      : 'border border-[#64758b] bg-transparent'
                  }`}
                >
                  {isAllDraftSelected && (
                    <svg viewBox="0 0 14 14" className="w-[12px] h-[12px] block" fill="none">
                      <path
                        d="M12.0791 3.08748C12.307 3.31529 12.307 3.68463 12.0791 3.91244L5.66248 10.3291C5.43467 10.5569 5.06533 10.5569 4.83752 10.3291L1.92085 7.41244C1.69305 7.18463 1.69305 6.81529 1.92085 6.58748C2.14866 6.35967 2.51801 6.35967 2.74581 6.58748L5.25 9.09167L11.2542 3.08748C11.482 2.85967 11.8513 2.85967 12.0791 3.08748Z"
                        fill="currentColor"
                      />
                    </svg>
                  )}
                </span>
              </button>
              <div className="h-[1px] bg-white/[0.07]" />

              {/* Per-Symbol Checkbox Rows (when period has closed trades) */}
              {historySymbolsInPeriod.map((sym) => {
                const checked = draftHistorySymbols.includes(sym);
                return (
                  <div key={sym}>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftHistorySymbols((prev) =>
                          prev.includes(sym) ? prev.filter((x) => x !== sym) : [...prev, sym]
                        );
                      }}
                      className="w-full h-[44px] flex items-center justify-between text-left cursor-pointer"
                    >
                      <span className="text-[14px] font-medium text-white">{sym}</span>
                      <span
                        className={`w-[16px] h-[16px] rounded-[4px] flex items-center justify-center shrink-0 transition-colors ${
                          checked
                            ? 'bg-[#17b26a] text-white'
                            : 'border border-[#64758b] bg-transparent'
                        }`}
                      >
                        {checked && (
                          <svg viewBox="0 0 14 14" className="w-[12px] h-[12px] block" fill="none">
                            <path
                              d="M12.0791 3.08748C12.307 3.31529 12.307 3.68463 12.0791 3.91244L5.66248 10.3291C5.43467 10.5569 5.06533 10.5569 4.83752 10.3291L1.92085 7.41244C1.69305 7.18463 1.69305 6.81529 1.92085 6.58748C2.14866 6.35967 2.51801 6.35967 2.74581 6.58748L5.25 9.09167L11.2542 3.08748C11.482 2.85967 11.8513 2.85967 12.0791 3.08748Z"
                              fill="currentColor"
                            />
                          </svg>
                        )}
                      </span>
                    </button>
                    <div className="h-[1px] bg-white/[0.07]" />
                  </div>
                );
              })}
            </div>

            {/* Stacked Apply / Cancel Footer Buttons (Matches step_24_shot_2.png) */}
            <div className="px-[20px] pt-[16px] pb-[18px] flex flex-col gap-[8px]">
              <button
                type="button"
                onClick={() => {
                  setSelectedHistorySymbols(draftHistorySymbols);
                  setInstrumentFilterOpen(false);
                }}
                className="w-full h-[40px] rounded-[8px] bg-[#1570ef] hover:bg-[#2e90fa] text-white text-[14px] font-semibold transition-colors cursor-pointer"
              >
                Apply
              </button>
              <button
                type="button"
                onClick={() => setInstrumentFilterOpen(false)}
                className="w-full h-[40px] rounded-[8px] border border-[#b9c9df]/[0.4] hover:bg-white/[0.06] bg-transparent text-white text-[14px] font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === RIGHT FULL LIVE CHART WORKSPACE === */}
      <div
        className={`${
          mobileView === 'chart' ? 'flex' : 'hidden desktop:flex'
        } flex-1 min-w-0 h-full`}
      >
        <TradingWorkspace
          mobileBackLabel="Trades"
          onMobileBack={() => setMobileView('blotter')}
          leftPanelCollapsed={blotterCollapsed}
          onExpandLeftPanel={() => setBlotterCollapsed(false)}
          openPriceAlertSeq={openPriceAlertSeq}
        />
      </div>
    </div>
  );
};
