import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAppState } from '../context/AppStateContext';
import { useLiveMarketFeed } from '../context/LiveMarketFeedContext';
import {
  WATCHLIST_CATEGORIES,
  formatDisplaySymbol,
  formatPrice,
  matchesWatchlistCategory,
  type WatchlistCategory,
} from '../data/marketsData';
import { MarketInstrumentIcon, TradingWorkspace } from '../components/TradingWorkspace';
import { MarketSearchModal } from '../components/MarketsToolPanels';
import { ChevronDown16Icon, Plus24Icon, XClose24Icon } from '../components/Icons';

const CATEGORY_EMOJI: Record<string, string> = {
  Popular: '🔥',
  Forex: '💸',
  'Stocks CFDs': '📊',
  'Equity Indices': '🌍',
  'Thematic Indices': '🧩',
  ETFs: '🧺',
  Commodities: '🛢️',
  Cryptocurrencies: '₿',
  'Top Gainers': '📈',
  'Top Losers': '📉',
  'My Watchlist': '⭐',
};

const WatchlistCategoryIcon: React.FC<{ category: string; size?: number }> = ({
  category,
  size = 20,
}) => {
  const emoji = CATEGORY_EMOJI[category];
  if (emoji === '₿') {
    return (
      <span
        style={{ width: size, height: size }}
        className="shrink-0 inline-flex items-center justify-center text-[18px] font-semibold text-white leading-none"
      >
        ₿
      </span>
    );
  }
  if (emoji) {
    return (
      <span
        style={{ width: size, height: size, fontSize: Math.round(size * 0.92) }}
        className="shrink-0 inline-flex items-center justify-center leading-none select-none"
        aria-hidden="true"
      >
        {emoji}
      </span>
    );
  }
  return (
    <svg viewBox="0 0 20 20" width={size} height={size} className="shrink-0 text-[#60a5fa]" fill="none">
      <rect x="3.5" y="4" width="13" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M6.5 8H13.5M6.5 11.5H11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
};

export const MarketsPage: React.FC = () => {
  const {
    selectedSymbol,
    setSelectedSymbol,
    selectedAccount,
    isSwitchingAccount,
    favorites,
    toggleFavorite,
    showToast,
  } = useAppState();
  const { instruments, getInstrument } = useLiveMarketFeed();

  const [category, setCategory] = useState<string>('Popular');
  const [customWatchlists, setCustomWatchlists] = useState<string[]>([]);
  const [creatingWatchlist, setCreatingWatchlist] = useState<boolean>(false);
  const [manageWatchlistsOpen, setManageWatchlistsOpen] = useState<boolean>(false);
  const [newWatchlistName, setNewWatchlistName] = useState<string>('');
  const [categoryOpen, setCategoryOpen] = useState<boolean>(false);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchInitialCat, setSearchInitialCat] = useState<
    'All' | 'Stocks CFDs'
  >('All');
  const [watchlistCollapsed, setWatchlistCollapsed] = useState<boolean>(false);
  const [mobileView, setMobileView] = useState<'list' | 'chart'>('list');
  const [stockCountryFilter, setStockCountryFilter] = useState<string>('All');
  const [stockSectorFilter, setStockSectorFilter] = useState<string>('All');
  const [openStockSubMenu, setOpenStockSubMenu] = useState<'country' | 'sector' | null>(null);

  const categoryRef = useRef<HTMLDivElement | null>(null);
  const stockFilterRef = useRef<HTMLDivElement | null>(null);
  const newWlInputRef = useRef<HTMLInputElement | null>(null);

  const activeInstrument = useMemo(
    () => getInstrument(selectedSymbol),
    [getInstrument, selectedSymbol]
  );

  useEffect(() => {
    if (creatingWatchlist) {
      newWlInputRef.current?.focus();
    }
  }, [creatingWatchlist]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (categoryRef.current && !categoryRef.current.contains(e.target as Node)) {
        setCategoryOpen(false);
        setCreatingWatchlist(false);
      }
      if (stockFilterRef.current && !stockFilterRef.current.contains(e.target as Node)) {
        setOpenStockSubMenu(null);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const filteredInstruments = useMemo(() => {
    const isBuiltIn = (WATCHLIST_CATEGORIES as readonly string[]).includes(category);
    let list = isBuiltIn
      ? instruments.filter((item) =>
          matchesWatchlistCategory(item, category as WatchlistCategory, favorites)
        )
      : instruments.filter((item) => favorites.includes(item.symbol));

    if (category === 'Stocks CFDs') {
      if (stockCountryFilter !== 'All') {
        list = list.filter((i) => (i.stockCountry ?? 'United States') === stockCountryFilter);
      }
      if (stockSectorFilter !== 'All') {
        list = list.filter((i) => (i.stockSector ?? 'Technology') === stockSectorFilter);
      }
    }
    return list;
  }, [instruments, category, favorites, stockCountryFilter, stockSectorFilter]);

  const handleSelectInstrument = (symbol: string) => {
    setSelectedSymbol(symbol);
    setMobileView('chart');
  };

  const handleCreateWatchlist = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newWatchlistName.trim();
    if (!trimmed) return;
    if (!customWatchlists.includes(trimmed)) {
      setCustomWatchlists((prev) => [...prev, trimmed]);
    }
    setCategory(trimmed);
    setNewWatchlistName('');
    setCreatingWatchlist(false);
    setCategoryOpen(false);
    showToast(`Watchlist "${trimmed}" created`);
  };

  return (
    <div className="w-full h-full flex overflow-hidden bg-[#0f172a]">
      {/* === LEFT 320px WATCHLIST SIDEBAR (Exact live XM: 320px width, 4px inset slim #283043 scrollbar, 74px sticky header, 65px rows, 16px/13.5px font) === */}
      {!watchlistCollapsed && (
        <aside
          aria-label="Markets Watchlist"
          className={`${
            mobileView === 'list' ? 'flex' : 'hidden desktop:flex'
          } w-full desktop:w-[320px] desktop:pr-[4px] h-full shrink-0 border-r border-[#253048] bg-[#0f172a] flex-col overflow-hidden select-none`}
        >
          {/* Full-Height Ionic Watchlist Scroll Container (sticky header + rows so 4px scrollbar spans full height at 2x x=788..795) */}
          <div className="flex-1 min-h-0 flex flex-col xm-watchlist-scroll">
          {/* Top 74px Header (Aligned vertically with Left Rail XM logo at y=20..48; Search & Close pure crisp white) */}
          <div className="sticky top-0 bg-[#0f172a] h-[74px] pb-[6px] px-[16px] shrink-0 flex items-center justify-between gap-[8px] z-40">
            {/* Category Dropdown: 🔥 Popular v */}
            <div className="relative" ref={categoryRef}>
              <button
                type="button"
                aria-expanded={categoryOpen}
                onClick={() => {
                  setCategoryOpen((o) => !o);
                  setCreatingWatchlist(false);
                }}
                className="h-[28px] flex items-center gap-[10px] pr-[4px] rounded-[8px] hover:bg-white/[0.04] outline-none focus:outline-none transition-colors cursor-pointer"
              >
                <WatchlistCategoryIcon category={category} size={20} />
                <span className="text-[16px] font-semibold leading-[24px] text-white truncate max-w-[156px]">
                  {category}
                </span>
                <ChevronDown16Icon
                  className={`w-[16px] h-[16px] text-[#e2e8f0] transition-transform ${
                    categoryOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {categoryOpen && (
                <div
                  role="menu"
                  aria-label="Watchlist Categories"
                  className="absolute left-0 top-[44px] w-[294px] rounded-[16px] bg-[#242d41] shadow-2xl overflow-hidden z-50"
                >
                  <div className="max-h-[680px] overflow-y-auto xm-scroll-container">
                    {[...WATCHLIST_CATEGORIES, ...customWatchlists].map((cat, idx) => {
                      const isSelected = category === cat;
                      return (
                        <div key={cat} className="relative">
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setCategory(cat);
                              setCategoryOpen(false);
                            }}
                            className={`w-full h-[46px] px-[16px] text-left text-[14.5px] leading-[22px] flex items-center gap-[12px] transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#313d56] text-white font-semibold'
                                : 'text-[#e2e8f0] hover:bg-white/[0.05] font-normal'
                            }`}
                          >
                            <WatchlistCategoryIcon category={cat} size={20} />
                            <span className="truncate">{cat}</span>
                          </button>
                          {idx < WATCHLIST_CATEGORIES.length + customWatchlists.length - 1 && (
                            <div className="ml-[48px] h-[1px] bg-white/[0.07]" />
                          )}
                        </div>
                      );
                    })}

                    <div className="h-[1px] bg-white/[0.08]" />

                    {/* + New Watchlist Action */}
                    {creatingWatchlist ? (
                      <form
                        onSubmit={handleCreateWatchlist}
                        className="p-[10px] bg-[#1a2338] flex items-center gap-[6px]"
                      >
                        <input
                          ref={newWlInputRef}
                          type="text"
                          value={newWatchlistName}
                          onChange={(e) => setNewWatchlistName(e.target.value)}
                          placeholder="Watchlist name..."
                          className="flex-1 h-[34px] rounded-[8px] bg-[#0f172a] border border-[#2e90fa] px-[10px] text-[13px] text-white placeholder-[#64758b] outline-none"
                        />
                        <button
                          type="submit"
                          className="h-[34px] px-[12px] rounded-[8px] bg-[#1570ef] hover:bg-[#2e90fa] text-white text-[12px] font-semibold cursor-pointer"
                        >
                          Add
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setCreatingWatchlist(true)}
                        className="w-full h-[46px] px-[16px] text-left text-[14.5px] font-normal text-white hover:bg-white/[0.05] flex items-center gap-[12px] transition-colors cursor-pointer"
                      >
                        <Plus24Icon className="w-[20px] h-[20px] text-[#cbd5e1] shrink-0 block" />
                        <span>New Watchlist</span>
                      </button>
                    )}

                    <div className="ml-[48px] h-[1px] bg-white/[0.07]" />

                    {/* Manage Watchlists Action (Matches step_36_shot_2.png) */}
                    <button
                      type="button"
                      onClick={() => {
                        setCategoryOpen(false);
                        setManageWatchlistsOpen(true);
                      }}
                      className="w-full h-[46px] px-[16px] text-left text-[14.5px] font-normal text-white hover:bg-white/[0.05] flex items-center gap-[12px] transition-colors cursor-pointer"
                    >
                      <svg
                        viewBox="0 0 20 20"
                        className="w-[20px] h-[20px] text-[#cbd5e1] shrink-0 block"
                        fill="none"
                      >
                        <path
                          d="M14.166 2.917a1.768 1.768 0 0 1 2.5 2.5L6.25 15.833l-3.333.834.833-3.334L14.166 2.917Z"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <span>Manage Watchlists</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right Search + Close Icons (24x24 each, 16px gap, crisp pure #ffffff) */}
            <div className="flex items-center gap-[16px] text-white">
              <button
                type="button"
                aria-label="Search watchlist"
                onClick={() => {
                  setSearchInitialCat('All');
                  setSearchOpen(true);
                }}
                className="w-[24px] h-[24px] rounded-full hover:bg-white/[0.08] flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] block" fill="none">
                  <path
                    d="M20.5 20.5L17.1 17.1M19.5 11.25C19.5 15.8063 15.8063 19.5 11.25 19.5C6.69365 19.5 3 15.8063 3 11.25C3 6.69365 6.69365 3 11.25 3C15.8063 3 19.5 6.69365 19.5 11.25Z"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <button
                type="button"
                aria-label="Collapse watchlist"
                onClick={() => setWatchlistCollapsed(true)}
                className="hidden desktop:flex w-[24px] h-[24px] rounded-full hover:bg-white/[0.08] items-center justify-center text-white transition-colors cursor-pointer"
              >
                <XClose24Icon className="w-[24px] h-[24px]" />
              </button>
            </div>
          </div>

          {/* Stocks CFDs Countries / Sectors Sub-Filter Bar (Matches live step_21_shot_1.png) */}
          {category === 'Stocks CFDs' && (
            <div className="sticky top-[74px] bg-[#0f172a] px-[16px] pb-[10px] shrink-0 z-30" ref={stockFilterRef}>
              <div className="h-[38px] rounded-[10px] bg-[#94a3b8]/[0.12] px-[14px] flex items-center gap-[18px] text-[13px] text-[#e2e8f0]">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenStockSubMenu((cur) => (cur === 'country' ? null : 'country'))
                    }
                    className="inline-flex items-center gap-[6px] font-medium text-[#e2e8f0] hover:text-white cursor-pointer"
                  >
                    <span>
                      {stockCountryFilter === 'All' ? 'Countries' : stockCountryFilter}
                    </span>
                    <ChevronDown16Icon
                      className={`w-[14px] h-[14px] text-[#cbd5e1] transition-transform ${
                        openStockSubMenu === 'country' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {openStockSubMenu === 'country' && (
                    <div className="absolute left-0 top-[30px] w-[176px] rounded-[12px] bg-[#242d41] shadow-2xl overflow-hidden py-[4px] z-50">
                      {(['All', 'United States'] as const).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setStockCountryFilter(opt);
                            setOpenStockSubMenu(null);
                          }}
                          className={`w-full h-[38px] px-[14px] text-left text-[13px] flex items-center justify-between cursor-pointer ${
                            stockCountryFilter === opt
                              ? 'bg-[#313d56] text-white font-semibold'
                              : 'text-[#e2e8f0] hover:bg-white/[0.05]'
                          }`}
                        >
                          <span>{opt === 'All' ? 'All Countries' : opt}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenStockSubMenu((cur) => (cur === 'sector' ? null : 'sector'))
                    }
                    className="inline-flex items-center gap-[6px] font-medium text-[#e2e8f0] hover:text-white cursor-pointer"
                  >
                    <span>
                      {stockSectorFilter === 'All'
                        ? 'Sectors'
                        : stockSectorFilter === 'Aerospace & Technology'
                          ? 'Aerospace'
                          : stockSectorFilter}
                    </span>
                    <ChevronDown16Icon
                      className={`w-[14px] h-[14px] text-[#cbd5e1] transition-transform ${
                        openStockSubMenu === 'sector' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {openStockSubMenu === 'sector' && (
                    <div className="absolute left-0 top-[30px] w-[186px] rounded-[12px] bg-[#242d41] shadow-2xl overflow-hidden py-[4px] z-50">
                      {(
                        [
                          { val: 'All', label: 'All Sectors' },
                          { val: 'Technology', label: 'Technology' },
                          { val: 'Consumer', label: 'Consumer' },
                          { val: 'Aerospace & Technology', label: 'Aerospace' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => {
                            setStockSectorFilter(opt.val);
                            setOpenStockSubMenu(null);
                          }}
                          className={`w-full h-[38px] px-[14px] text-left text-[13px] flex items-center justify-between cursor-pointer ${
                            stockSectorFilter === opt.val
                              ? 'bg-[#313d56] text-white font-semibold'
                              : 'text-[#e2e8f0] hover:bg-white/[0.05]'
                          }`}
                        >
                          <span>{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Instrument Watchlist Rows (exact 65px pitch, inset hairline dividers) */}
          <div className="flex-1 flex flex-col">
            {isSwitchingAccount ? (
              <div className="px-[16px] py-[6px] space-y-[10px]">
                {Array.from({ length: 11 }).map((_, idx) => (
                  <div key={idx} className="h-[55px] flex items-center justify-between gap-[12px] animate-pulse">
                    <div className="flex items-center gap-[12px] flex-1">
                      <div className="w-[32px] h-[32px] rounded-full bg-[#1a2338] shrink-0" />
                      <div className="flex-1 space-y-[7px]">
                        <div className="h-[13px] w-[86px] rounded bg-[#1a2338]" />
                        <div className="h-[11px] w-[112px] rounded bg-[#161e32]" />
                      </div>
                    </div>
                    <div className="space-y-[7px] flex flex-col items-end">
                      <div className="h-[13px] w-[62px] rounded bg-[#1a2338]" />
                      <div className="h-[11px] w-[42px] rounded bg-[#161e32]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredInstruments.length === 0 ? (
              <div className="h-full px-[24px] py-[40px] flex flex-col items-center justify-center text-center">
                <p className="text-[14px] leading-[20px] text-[#94a3b8] m-0 max-w-[240px]">
                  Your watchlist is empty. Add instruments that interest you for easy access.
                </p>
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  className="mt-[16px] h-[38px] px-[16px] rounded-[10px] border border-white/[0.16] hover:bg-white/[0.06] text-white text-[13px] font-semibold inline-flex items-center gap-[6px] cursor-pointer transition-colors"
                >
                  <Plus24Icon className="w-[18px] h-[18px]" />
                  <span>Add Instrument</span>
                </button>
              </div>
            ) : (
              <>
                {filteredInstruments.map((item, idx) => {
                  const isSelected = activeInstrument.id === item.id;
                  const isZeroPct =
                    Math.abs(item.changePercent) < 0.005 ||
                    item.changeLabel === '0.00%' ||
                    item.changeLabel === '+0.00%';
                  const isPos = item.changePercent > 0;
                  const isClosed = Boolean(item.marketClosed);
                  const displaySym = formatDisplaySymbol(item.symbol, selectedAccount);
                  const subtitleText = isClosed
                    ? 'Market Closed'
                    : item.name === 'Brent Cash'
                      ? 'BRENT Cash'
                      : item.name;

                  const priceColor = 'text-white';
                  const pctColor = isZeroPct
                    ? 'text-[#94a3b8]'
                    : isPos
                      ? 'text-[#28b882]'
                      : 'text-[#f04438]';
                  const pctText = isZeroPct ? '0.00%' : item.changeLabel;

                  return (
                    <div key={item.id} className="relative h-[65px] shrink-0">
                      <button
                        type="button"
                        aria-current={isSelected ? 'true' : undefined}
                        onClick={() => handleSelectInstrument(item.symbol)}
                        className={`w-full h-full px-[16px] flex items-center justify-between gap-[10px] text-left transition-colors cursor-pointer bg-transparent hover:bg-[#94a3b8]/[0.07] ${
                          isClosed ? 'opacity-[0.38]' : ''
                        }`}
                      >
                        <div className="flex items-center gap-[12px] min-w-0 flex-1">
                          <MarketInstrumentIcon instrument={item} size={32} />
                          <div className="min-w-0 flex-1">
                            <div className="text-[16px] font-semibold text-white leading-[22px] truncate">
                              {displaySym}
                            </div>
                            <div className="text-[13.5px] font-normal text-[#94a3b8] leading-[18px] mt-[1px] truncate">
                              {subtitleText}
                            </div>
                          </div>
                        </div>

                        <div className="text-right tabular-nums shrink-0 pl-[4px]">
                          <div className={`text-[16px] font-semibold leading-[22px] ${priceColor}`}>
                            {formatPrice(item.bid, item.decimals)}
                          </div>
                          <div className={`text-[13.5px] font-normal leading-[18px] mt-[1px] ${pctColor}`}>
                            {pctText}
                          </div>
                        </div>
                      </button>
                      {/* Ionic bottom 1px row divider aligned with text column (x=60px..right-0, never cutting under 32x32 icon) */}
                      {idx < filteredInstruments.length - 1 && (
                        <div className="pointer-events-none absolute bottom-0 left-[60px] right-0 h-[1px] bg-[#253048]/85" />
                      )}
                    </div>
                  );
                })}

                {category === 'Stocks CFDs' && (
                  <div className="px-[20px] py-[22px] border-t border-[#253048]/80 flex flex-col items-center text-center gap-[14px]">
                    <p className="text-[12.5px] leading-[18px] text-[#94a3b8] m-0">
                      We display the top 40 instruments here. Additional instruments can be accessed
                      through search.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchInitialCat('Stocks CFDs');
                        setSearchOpen(true);
                      }}
                      className="h-[36px] px-[16px] rounded-[8px] border border-white/[0.16] hover:bg-white/[0.06] text-white text-[13px] font-semibold transition-colors cursor-pointer"
                    >
                      Search More
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
          </div>
        </aside>
      )}

      {/* === RIGHT FULL LIVE CHART WORKSPACE === */}
      <div
        className={`${
          mobileView === 'chart' ? 'flex' : 'hidden desktop:flex'
        } flex-1 min-w-0 h-full`}
      >
        <TradingWorkspace
          mobileBackLabel="Watchlist"
          onMobileBack={() => setMobileView('list')}
          leftPanelCollapsed={watchlistCollapsed}
          onExpandLeftPanel={() => setWatchlistCollapsed(false)}
          showOnboardingTour
        />
      </div>

      {/* === MANAGE WATCHLISTS MODAL === */}
      {manageWatchlistsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Manage Watchlists"
          onClick={() => setManageWatchlistsOpen(false)}
          className="fixed inset-0 z-[75] flex items-center justify-center bg-black/55 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] rounded-[20px] bg-[#232d42] p-[22px] shadow-2xl"
          >
            <div className="flex items-center justify-between mb-[16px]">
              <h3 className="text-[16px] font-semibold text-white m-0">Manage Watchlists</h3>
              <button
                type="button"
                aria-label="Close Manage Watchlists"
                onClick={() => setManageWatchlistsOpen(false)}
                className="w-[28px] h-[28px] rounded-lg hover:bg-white/10 text-[#cbd5e1] flex items-center justify-center cursor-pointer"
              >
                <XClose24Icon className="w-[18px] h-[18px]" />
              </button>
            </div>
            {customWatchlists.length === 0 ? (
              <p className="text-[13.5px] text-[#94a3b8] m-0 py-[16px] text-center">
                You haven&apos;t created any custom watchlists yet.
              </p>
            ) : (
              <div className="divide-y divide-white/[0.08]">
                {customWatchlists.map((wl) => (
                  <div key={wl} className="py-[10px] flex items-center justify-between">
                    <span className="text-[14px] font-medium text-white">{wl}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomWatchlists((prev) => prev.filter((x) => x !== wl));
                        if (category === wl) setCategory('Popular');
                        showToast(`Deleted watchlist "${wl}"`);
                      }}
                      className="text-[12.5px] font-semibold text-[#f97066] hover:text-[#f04438] cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* === CENTERED MARKET SEARCH MODAL === */}
      {searchOpen && (
        <MarketSearchModal
          instruments={instruments}
          favorites={favorites}
          initialCategory={searchInitialCat}
          onToggleFavorite={(sym) => {
            const exists = favorites.includes(sym);
            const disp = formatDisplaySymbol(sym, selectedAccount);
            toggleFavorite(sym);
            showToast(
              exists ? `Removed ${disp} from My Watchlist` : `Added ${disp} to My Watchlist`
            );
          }}
          onSelectSymbol={handleSelectInstrument}
          onClose={() => setSearchOpen(false)}
          renderIcon={(inst, size) => <MarketInstrumentIcon instrument={inst} size={size} />}
        />
      )}
    </div>
  );
};
