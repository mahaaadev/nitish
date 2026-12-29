import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAppState } from '../context/AppStateContext';
import {
  STRATEGY_ASSET_OPTIONS,
  STRATEGY_CATEGORY_TABS,
  STRATEGY_MANAGERS,
  type CopiedStrategy,
  type StrategyAssetClass,
  type StrategyCategoryTabId,
  type StrategyExecutionType,
  type StrategyManager,
  type TradingFrequencyLevel,
} from '../data/socialCompData';
import {
  ApexSparklineSvg,
  CopyTradingAvatar,
  formatDollar,
  formatReturnPct,
  getRiskPillClasses,
  ManagerAreaView,
  StrategyDetailView,
} from '../components/CopyTradingSubViews';
import { ChevronDown16Icon, XClose24Icon } from '../components/Icons';

const RIPPLE_RING_DELAYS_MS = [0, -375, -750, -1125] as const;

const AnimatedRippleEmptySvg: React.FC<{ size?: number; className?: string }> = ({
  size = 148,
  className = 'text-[#475569]',
}) => (
  <svg
    viewBox="0 0 150 150"
    width={size}
    height={size}
    className={`shrink-0 block ${className}`}
    fill="none"
    aria-hidden="true"
  >
    <g transform="translate(75, 75)">
      {RIPPLE_RING_DELAYS_MS.map((delayMs) => (
        <g
          key={delayMs}
          className="xm-conveyor-ripple-ring"
          style={{ animationDelay: `${delayMs}ms` }}
        >
          <circle cx="0" cy="0" r="67.5" stroke="currentColor" strokeWidth="4" fill="none" />
        </g>
      ))}
    </g>
  </svg>
);

type CopyTradingTopTab = 'strategies' | 'portfolio' | 'manager';

const VALID_CATEGORY_IDS = new Set<StrategyCategoryTabId>(
  STRATEGY_CATEGORY_TABS.map((t) => t.id)
);

interface ParsedCopyRoute {
  topTab: CopyTradingTopTab;
  categoryTab: StrategyCategoryTabId;
  detailId: string | null;
}

function parseCopyTradingRouteFromHash(): ParsedCopyRoute {
  if (typeof window === 'undefined') {
    return { topTab: 'strategies', categoryTab: 'featured', detailId: null };
  }
  const rawHash = window.location.hash.replace(/^#\/?/, '').trim();
  const [pathPart, queryPart = ''] = rawHash.split('?');
  const normalizedPath = pathPart.toLowerCase();

  const params = new URLSearchParams(queryPart);
  const rawTab = params.get('tab') as StrategyCategoryTabId | null;
  const categoryTab: StrategyCategoryTabId =
    rawTab && VALID_CATEGORY_IDS.has(rawTab) ? rawTab : 'featured';

  if (normalizedPath === 'copy-trading/manager-area') {
    return { topTab: 'manager', categoryTab, detailId: null };
  }
  if (
    normalizedPath === 'copy-trading/portfolio' ||
    normalizedPath.startsWith('copy-trading/portfolio/')
  ) {
    return { topTab: 'portfolio', categoryTab, detailId: null };
  }

  const detailMatch = pathPart.match(/^copy-trading\/strategies\/([^/?#]+)/i);
  if (detailMatch && detailMatch[1]) {
    return {
      topTab: 'strategies',
      categoryTab,
      detailId: decodeURIComponent(detailMatch[1]),
    };
  }

  return { topTab: 'strategies', categoryTab, detailId: null };
}

/* Highlight matched query substrings in amber/orange (#f59e0b) matching step_77_shot_2_search_modal_results_gold.png */
function renderHighlightedText(text: string, query: string): React.ReactNode {
  const q = query.trim();
  if (q.length < 4) return text;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, idx) =>
    part.toLowerCase() === q.toLowerCase() ? (
      <span key={idx} className="text-[#f59e0b]">
        {part}
      </span>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export const CopyTradingPage: React.FC = () => {
  const {
    selectedAccount,
    showToast,
    copiedStrategies,
    setCopiedStrategies,
    addTransaction,
    getWithdrawableAmount,
    openFundingDrawer,
  } = useAppState();

  const initialRoute = parseCopyTradingRouteFromHash();
  const [activeTab, setActiveTab] = useState<CopyTradingTopTab>(initialRoute.topTab);
  const [categoryTab, setCategoryTab] = useState<StrategyCategoryTabId>(
    initialRoute.categoryTab
  );
  const [detailStrategyId, setDetailStrategyId] = useState<string | null>(
    initialRoute.detailId
  );

  // Dropdowns, Search Modal & Filters Drawer state
  const [openDropdown, setOpenDropdown] = useState<'category' | 'assets' | null>(null);
  const [selectedAssets, setSelectedAssets] = useState<StrategyAssetClass[]>([]);
  const [draftAssets, setDraftAssets] = useState<StrategyAssetClass[]>([]);
  const [infoTooltipOpen, setInfoTooltipOpen] = useState<boolean>(false);

  // Right-hand 375px Filters Drawer (Matches step_79_shot_1_filter_modal_open_1440x900.png)
  const [filtersDrawerOpen, setFiltersDrawerOpen] = useState<boolean>(false);
  const [appliedTypes, setAppliedTypes] = useState<StrategyExecutionType[]>([]);
  const [appliedMinRisk, setAppliedMinRisk] = useState<number>(0);
  const [appliedMinFee, setAppliedMinFee] = useState<number>(0);
  const [appliedMinInv, setAppliedMinInv] = useState<number>(0);
  const [appliedFrequencies, setAppliedFrequencies] = useState<TradingFrequencyLevel[]>([]);

  const [draftTypes, setDraftTypes] = useState<StrategyExecutionType[]>([]);
  const [draftMinRisk, setDraftMinRisk] = useState<number>(0);
  const [draftMinFee, setDraftMinFee] = useState<number>(0);
  const [draftMinInv, setDraftMinInv] = useState<number>(0);
  const [draftFrequencies, setDraftFrequencies] = useState<TradingFrequencyLevel[]>([]);

  // Full 980px Search Modal (Matches step_77_shot_1 & step_77_shot_2)
  const [searchModalOpen, setSearchModalOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Watchlist strategy IDs (starts empty matching step_57_shot_2_tab_watchlist_1440x900.png)
  const [watchlistIds, setWatchlistIds] = useState<string[]>([]);

  // Portfolio sub-tabs (Matches step_93_shot_1.png: Subscriptions 0 | Positions 0 + Active | History)
  const [portfolioSection, setPortfolioSection] = useState<'subscriptions' | 'positions'>(
    'subscriptions'
  );
  const [subscriptionsView, setSubscriptionsView] = useState<'active' | 'history'>('active');
  const [positionsView, setPositionsView] = useState<'open' | 'closed'>('open');
  const [stoppedHistory, setStoppedHistory] = useState<CopiedStrategy[]>([]);

  // Copy Investment Modal (for Verified account flow)
  const [copyModalStrategy, setCopyModalStrategy] = useState<StrategyManager | null>(null);
  const [investAmount, setInvestAmount] = useState<string>('250');
  const [stopLossPct, setStopLossPct] = useState<number>(20);
  const [copyMode, setCopyMode] = useState<'Proportional' | 'Fixed Multiplier'>('Proportional');

  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Sync URL hash to /copy-trading/strategies?tab=featured on initial entry & Back/Forward
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const raw = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
      if (raw === 'copy-trading' || raw === 'copy-trading/strategies') {
        window.history.replaceState(null, '', '#/copy-trading/strategies?tab=featured');
      }
    }
    const onHashChange = () => {
      const parsed = parseCopyTradingRouteFromHash();
      setActiveTab(parsed.topTab);
      setCategoryTab(parsed.categoryTab);
      setDetailStrategyId(parsed.detailId);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Close popovers on outside click / Escape
  useEffect(() => {
    const onDocDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (toolbarRef.current && !toolbarRef.current.contains(t)) {
        setOpenDropdown(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setSearchModalOpen(false);
        setFiltersDrawerOpen(false);
        setCopyModalStrategy(null);
        setInfoTooltipOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocDown);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    if (searchModalOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 30);
    }
  }, [searchModalOpen]);

  const updateRouteHash = useCallback((nextHash: string) => {
    if (typeof window !== 'undefined' && window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }, []);

  const handleSelectTopTab = (tab: CopyTradingTopTab) => {
    setActiveTab(tab);
    setDetailStrategyId(null);
    setOpenDropdown(null);
    if (tab === 'strategies') {
      updateRouteHash(`#/copy-trading/strategies?tab=${categoryTab}`);
    } else if (tab === 'portfolio') {
      updateRouteHash('#/copy-trading/portfolio/subscriptions');
    } else {
      updateRouteHash('#/copy-trading/manager-area');
    }
  };

  const handleSelectCategory = (catId: StrategyCategoryTabId) => {
    setCategoryTab(catId);
    setOpenDropdown(null);
    setInfoTooltipOpen(false);
    updateRouteHash(`#/copy-trading/strategies?tab=${catId}`);
  };

  const handleOpenStrategyDetail = (strategy: StrategyManager) => {
    setDetailStrategyId(strategy.id);
    setActiveTab('strategies');
    setSearchModalOpen(false);
    setOpenDropdown(null);
    updateRouteHash(`#/copy-trading/strategies/${encodeURIComponent(strategy.id)}`);
    if (typeof document !== 'undefined') {
      const scroller = document.querySelector('main.xm-scroll-container');
      if (scroller) scroller.scrollTop = 0;
    }
  };

  const handleBackFromDetail = () => {
    setDetailStrategyId(null);
    updateRouteHash(`#/copy-trading/strategies?tab=${categoryTab}`);
  };

  const toggleWatchlist = useCallback((id: string) => {
    setWatchlistIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const strategyMap = useMemo(() => {
    const m = new Map<string, StrategyManager>();
    STRATEGY_MANAGERS.forEach((s) => m.set(s.id, s));
    // Defensive legacy alias if older localStorage snapshot had 'steady-harbor'
    const fallbackFirst = STRATEGY_MANAGERS[0];
    if (fallbackFirst && !m.has('steady-harbor')) {
      m.set('steady-harbor', fallbackFirst);
    }
    return m;
  }, []);

  const activeCategoryMeta = useMemo(
    () =>
      STRATEGY_CATEGORY_TABS.find((t) => t.id === categoryTab) ?? STRATEGY_CATEGORY_TABS[0],
    [categoryTab]
  );

  const activeFiltersCount = useMemo(() => {
    let c = 0;
    if (appliedTypes.length > 0) c++;
    if (appliedMinRisk > 0) c++;
    if (appliedMinFee > 0) c++;
    if (appliedMinInv > 0) c++;
    if (appliedFrequencies.length > 0) c++;
    return c;
  }, [appliedFrequencies, appliedMinFee, appliedMinInv, appliedMinRisk, appliedTypes]);

  // Filter & order strategies according to active 11-option category tab + Choose Assets + Filters drawer
  const visibleStrategies = useMemo(() => {
    let base = STRATEGY_MANAGERS.filter((s) => {
      if (categoryTab === 'featured') {
        if (typeof s.featuredRank !== 'number') return false;
      } else if (categoryTab === 'watchlist') {
        if (!watchlistIds.includes(s.id)) return false;
      } else if (categoryTab === 'lowRisk') {
        if (s.riskLevel !== 'Low Risk') return false;
      }

      if (selectedAssets.length > 0) {
        const hasAsset = selectedAssets.some((a) => s.assetClasses.includes(a));
        if (!hasAsset) return false;
      }
      if (appliedTypes.length > 0 && !appliedTypes.includes(s.strategyType)) {
        return false;
      }
      if (appliedMinRisk > 0 && s.riskScore > appliedMinRisk) {
        return false;
      }
      if (appliedMinFee > 0 && s.fee > appliedMinFee) {
        return false;
      }
      if (appliedMinInv > 0 && s.minInvestment > appliedMinInv) {
        return false;
      }
      if (
        appliedFrequencies.length > 0 &&
        !appliedFrequencies.includes(s.tradingFrequency)
      ) {
        return false;
      }
      return true;
    });

    base = [...base].sort((a, b) => {
      switch (categoryTab) {
        case 'featured':
          return (a.featuredRank ?? 999) - (b.featuredRank ?? 999);
        case 'bestPerformers':
          return b.return1M - a.return1M;
        case 'highWinRatio':
          return b.winRate - a.winRate || b.return1M - a.return1M;
        case 'highOwnFunds':
          return b.ownFunds - a.ownFunds;
        case 'lowRisk':
          return b.return1M - a.return1M;
        case 'lowDrawdown':
          return a.drawdown - b.drawdown || b.return1M - a.return1M;
        case 'lowFees':
          return a.fee - b.fee || b.return1M - a.return1M;
        case 'mostPopular':
          return b.investors - a.investors;
        case 'mostInvested':
          return b.invested - a.invested;
        case 'watchlist':
        case 'all':
        default:
          return b.return1M - a.return1M;
      }
    });

    return base;
  }, [
    appliedFrequencies,
    appliedMinFee,
    appliedMinInv,
    appliedMinRisk,
    appliedTypes,
    categoryTab,
    selectedAssets,
    watchlistIds,
  ]);

  // Search Modal results (>= 4 characters matching step_77.json)
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 4) return [];
    return STRATEGY_MANAGERS.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.handle.toLowerCase().includes(q) ||
        s.primaryInstruments.some((sym) => sym.toLowerCase().includes(q))
    );
  }, [searchQuery]);

  const detailStrategy = useMemo(
    () => (detailStrategyId ? strategyMap.get(detailStrategyId) ?? null : null),
    [detailStrategyId, strategyMap]
  );

  const assetsButtonLabel =
    selectedAssets.length === 0
      ? 'All Assets'
      : selectedAssets.length === 1
        ? selectedAssets[0]
        : `Assets (${selectedAssets.length})`;

  const openFiltersDrawer = () => {
    setDraftTypes(appliedTypes);
    setDraftMinRisk(appliedMinRisk);
    setDraftMinFee(appliedMinFee);
    setDraftMinInv(appliedMinInv);
    setDraftFrequencies(appliedFrequencies);
    setOpenDropdown(null);
    setFiltersDrawerOpen(true);
  };

  const openCopyModal = (strategy: StrategyManager) => {
    setCopyModalStrategy(strategy);
    setInvestAmount(String(strategy.minInvestment));
    setStopLossPct(strategy.riskLevel === 'Low Risk' ? 15 : 25);
    setCopyMode('Proportional');
  };

  const handleConfirmInvest = () => {
    if (!copyModalStrategy) return;
    const numeric = Number(investAmount);
    if (Number.isNaN(numeric) || numeric < copyModalStrategy.minInvestment) {
      showToast(
        `Minimum investment for ${copyModalStrategy.name} is ${formatDollar(
          copyModalStrategy.minInvestment
        )}.`
      );
      return;
    }

    const avail = getWithdrawableAmount(selectedAccount.id);
    if (selectedAccount.accountType === 'Real' && numeric > avail + 0.005) {
      showToast(
        `Insufficient Free Margin ($${avail.toFixed(
          2
        )} available on #${selectedAccount.id}). Deposit funds first.`
      );
      setCopyModalStrategy(null);
      openFundingDrawer('methods');
      return;
    }

    if (selectedAccount.accountType === 'Real') {
      addTransaction({
        type: 'Withdrawal',
        method: `Copy Trading Investment (${copyModalStrategy.name})`,
        amount: `-$${numeric.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`,
        status: 'Completed',
        accountId: selectedAccount.id,
      });
    }

    const existing = copiedStrategies.find((c) => c.strategyId === copyModalStrategy.id);
    if (existing) {
      setCopiedStrategies((prev) =>
        prev.map((c) =>
          c.strategyId === copyModalStrategy.id
            ? {
                ...c,
                allocatedAmount: c.allocatedAmount + numeric,
                stopLossPercent: stopLossPct,
                copyMode,
                status: 'Active',
              }
            : c
        )
      );
      showToast(`Added ${formatDollar(numeric)} to ${copyModalStrategy.name}.`);
    } else {
      const next: CopiedStrategy = {
        id: `copy-${Date.now()}`,
        strategyId: copyModalStrategy.id,
        allocatedAmount: numeric,
        stopLossPercent: stopLossPct,
        copyMode,
        status: 'Active',
        currentPnl: 0,
        currentPnlPercent: 0,
        copiedSince: 'Just now',
        accountId: selectedAccount.id,
      };
      setCopiedStrategies((prev) => [next, ...prev]);
      showToast(`Now copying ${copyModalStrategy.name} with ${formatDollar(numeric)}.`);
    }

    setCopyModalStrategy(null);
    handleSelectTopTab('portfolio');
  };

  // Filter out any legacy demo seed IDs from older browser localStorage snapshots
  const userCopiedStrategies = useMemo(
    () =>
      copiedStrategies.filter(
        (c) => c.id !== 'copy-seed-1' && c.id !== 'copy-seed-2'
      ),
    [copiedStrategies]
  );

  const handleTogglePause = (id: string) => {
    const target = userCopiedStrategies.find((c) => c.id === id);
    if (!target) return;
    const strat = strategyMap.get(target.strategyId);
    const nextStatus = target.status === 'Active' ? 'Paused' : 'Active';
    setCopiedStrategies((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
    );
    showToast(
      nextStatus === 'Paused'
        ? `Paused copying ${strat?.name ?? 'strategy'}.`
        : `Resumed live mirroring for ${strat?.name ?? 'strategy'}.`
    );
  };

  const handleStopCopy = (id: string) => {
    const target = userCopiedStrategies.find((c) => c.id === id);
    if (!target) return;
    const strat = strategyMap.get(target.strategyId);
    setStoppedHistory((prev) => [target, ...prev]);
    setCopiedStrategies((prev) => prev.filter((item) => item.id !== id));

    const returnUsd = Math.max(0, Number((target.allocatedAmount + target.currentPnl).toFixed(2)));
    const refundAccId = target.accountId || selectedAccount.id;
    if (returnUsd > 0 && selectedAccount.accountType === 'Real') {
      addTransaction({
        type: 'Deposit',
        method: `Copy Trading Return (${strat?.name ?? 'Strategy'})`,
        amount: `+$${returnUsd.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`,
        status: 'Completed',
        accountId: refundAccId,
      });
    }

    showToast(
      `Stopped copying ${strat?.name ?? 'strategy'}. ${formatDollar(
        returnUsd
      )} returned to #${refundAccId}.`
    );
  };

  return (
    <div className="w-full max-w-[1150px] mx-auto px-[16px] desktop:px-[24px] pb-[44px]">
      {/* Page Title (ctTitleBox: h=56 at y=67 -> flex items-center h-[56px]) */}
      <div className="h-[56px] flex items-center">
        <h1 className="text-[20px] desktop:text-[20px] font-semibold text-white leading-[24px] m-0">
          Copy Trading
        </h1>
      </div>

      {/* Top-Level Copy Trading Underline Tabs: Strategies | Portfolio | Manager Area (ctTablistBox: h=32 at y=123, gap=12px) */}
      <div className="mb-[16px]">
        <div
          role="tablist"
          aria-label="Copy Trading Sections"
          className="inline-flex items-center gap-[12px] border-b border-[#253048]"
        >
          {(
            [
              { id: 'strategies', label: 'Strategies' },
              { id: 'portfolio', label: 'Portfolio' },
              { id: 'manager', label: 'Manager Area' },
            ] as const
          ).map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectTopTab(tab.id)}
                className={`h-[32px] -mb-[1px] text-[14px] leading-[20px] transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'text-white font-semibold border-b-[2px] border-[#2e90fa]'
                    : 'text-[#94a3b8] hover:text-white font-normal border-b-[2px] border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ====================================================================
          TAB 1: STRATEGIES (Grid or In-Page Strategy Detail)
          ==================================================================== */}
      {activeTab === 'strategies' && (
        <>
          {detailStrategy ? (
            <StrategyDetailView
              strategy={detailStrategy}
              isWatchlisted={watchlistIds.includes(detailStrategy.id)}
              onToggleWatchlist={toggleWatchlist}
              onBack={handleBackFromDetail}
              onOpenCopyModal={openCopyModal}
              onShowToast={showToast}
            />
          ) : (
            <>
              {/* Toolbar Row (h=48, Featured v | All Assets v ... Sliders 40x40 + Search 40x40) */}
              <div
                ref={toolbarRef}
                className="min-h-[48px] flex items-center justify-between gap-[12px] mb-[12px] flex-wrap"
              >
                {/* Left Comboboxes: Category (11 options) + All Assets (Choose Assets) */}
                <div className="flex items-center gap-[8px] flex-wrap">
                  {/* 1. 11-Option Category Combobox (Featured v) */}
                  <div className="relative">
                    <button
                      type="button"
                      role="combobox"
                      aria-expanded={openDropdown === 'category'}
                      onClick={() =>
                        setOpenDropdown((prev) => (prev === 'category' ? null : 'category'))
                      }
                      className={`h-[40px] px-[14px] rounded-[8px] bg-[#0f172a] text-white text-[14px] leading-[20px] font-medium inline-flex items-center gap-[10px] transition-all cursor-pointer ${
                        openDropdown === 'category'
                          ? 'border border-[#2e90fa] ring-[3px] ring-[#2e90fa]/30'
                          : 'border border-[#334155] hover:border-[#475569]'
                      }`}
                    >
                      <span>{activeCategoryMeta.label}</span>
                      <ChevronDown16Icon
                        className={`w-[16px] h-[16px] text-[#cbd5e1] transition-transform ${
                          openDropdown === 'category' ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {/* 290x318 Scrollable Category Listbox (Matches step_53_shot_1_category_dropdown_open_1440x900.png) */}
                    {openDropdown === 'category' && (
                      <ul
                        role="listbox"
                        aria-label="Strategy categories"
                        className="absolute left-0 top-[48px] z-40 w-[290px] max-h-[318px] overflow-y-auto xm-scroll-container rounded-[12px] bg-[#243046] border border-white/[0.08] shadow-2xl m-0 p-0 list-none"
                      >
                        {STRATEGY_CATEGORY_TABS.map((opt, idx) => {
                          const selected = categoryTab === opt.id;
                          return (
                            <li
                              key={opt.id}
                              role="option"
                              aria-selected={selected}
                              onClick={() => handleSelectCategory(opt.id)}
                              className={`px-[16px] h-[52px] flex items-center justify-between text-[14px] font-medium text-white hover:bg-white/[0.05] cursor-pointer ${
                                idx < STRATEGY_CATEGORY_TABS.length - 1
                                  ? 'border-b border-white/[0.07]'
                                  : ''
                              }`}
                            >
                              <span>{opt.label}</span>
                              {selected && (
                                <svg
                                  width="16"
                                  height="16"
                                  viewBox="0 0 16 16"
                                  fill="none"
                                  aria-hidden="true"
                                  className="w-[16px] h-[16px] text-[#47cd89] shrink-0 block"
                                >
                                  <path
                                    fillRule="evenodd"
                                    clipRule="evenodd"
                                    d="M13.8047 3.52851C14.0651 3.78886 14.0651 4.21097 13.8047 4.47132L6.4714 11.8047C6.21106 12.065 5.78894 12.065 5.5286 11.8047L2.19526 8.47132C1.93491 8.21097 1.93491 7.78886 2.19526 7.52851C2.45561 7.26816 2.87772 7.26816 3.13807 7.52851L6 10.3904L12.8619 3.52851C13.1223 3.26816 13.5444 3.26816 13.8047 3.52851Z"
                                    fill="currentColor"
                                  />
                                </svg>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>

                  {/* 2. All Assets Combobox -> Choose Assets Multi-Checkbox Popover (Matches step_63_shot_1) */}
                  <div className="relative">
                    <button
                      type="button"
                      role="combobox"
                      aria-expanded={openDropdown === 'assets'}
                      onClick={() => {
                        setDraftAssets(selectedAssets);
                        setOpenDropdown((prev) => (prev === 'assets' ? null : 'assets'));
                      }}
                      className={`h-[40px] px-[14px] rounded-[8px] bg-[#0f172a] text-white text-[14px] leading-[20px] font-medium inline-flex items-center gap-[10px] transition-all cursor-pointer ${
                        openDropdown === 'assets'
                          ? 'border border-[#2e90fa] ring-[3px] ring-[#2e90fa]/30'
                          : 'border border-[#334155] hover:border-[#475569]'
                      }`}
                    >
                      <span>{assetsButtonLabel}</span>
                      <ChevronDown16Icon
                        className={`w-[16px] h-[16px] text-[#cbd5e1] transition-transform ${
                          openDropdown === 'assets' ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {openDropdown === 'assets' && (
                      <div
                        role="dialog"
                        aria-label="Choose Assets"
                        className="absolute left-0 top-[48px] z-40 w-[290px] rounded-[14px] bg-[#243046] border border-white/[0.08] shadow-2xl overflow-hidden"
                      >
                        <div className="px-[18px] pt-[16px] pb-[10px] flex items-center justify-between">
                          <h3 className="text-[16px] font-semibold text-white m-0">
                            Choose Assets
                          </h3>
                          <button
                            type="button"
                            aria-label="Close Choose Assets"
                            onClick={() => setOpenDropdown(null)}
                            className="w-[24px] h-[24px] rounded-md hover:bg-white/10 text-[#cbd5e1] hover:text-white flex items-center justify-center cursor-pointer"
                          >
                            <XClose24Icon className="w-[20px] h-[20px]" />
                          </button>
                        </div>

                        <div className="px-[18px]">
                          {/* All Assets Row */}
                          <button
                            type="button"
                            onClick={() => setDraftAssets([])}
                            className="w-full h-[46px] flex items-center justify-between text-left border-b border-white/[0.07] cursor-pointer"
                          >
                            <span className="text-[14px] font-medium text-white">
                              All Assets
                            </span>
                            <span
                              className={`w-[16px] h-[16px] rounded-[4px] flex items-center justify-center shrink-0 transition-colors ${
                                draftAssets.length === 0
                                  ? 'bg-[#47cd89] text-white'
                                  : 'border border-[#64758b] bg-transparent'
                              }`}
                            >
                              {draftAssets.length === 0 && (
                                <svg
                                  viewBox="0 0 14 14"
                                  className="w-[12px] h-[12px] block"
                                  fill="none"
                                >
                                  <path
                                    d="M12.0791 3.08748C12.307 3.31529 12.307 3.68463 12.0791 3.91244L5.66248 10.3291C5.43467 10.5569 5.06533 10.5569 4.83752 10.3291L1.92085 7.41244C1.69305 7.18463 1.69305 6.81529 1.92085 6.58748C2.14866 6.35967 2.51801 6.35967 2.74581 6.58748L5.25 9.09167L11.2542 3.08748C11.482 2.85967 11.8513 2.85967 12.0791 3.08748Z"
                                    fill="currentColor"
                                  />
                                </svg>
                              )}
                            </span>
                          </button>

                          {STRATEGY_ASSET_OPTIONS.map((asset) => {
                            const checked = draftAssets.includes(asset);
                            return (
                              <button
                                key={asset}
                                type="button"
                                onClick={() =>
                                  setDraftAssets((prev) =>
                                    prev.includes(asset)
                                      ? prev.filter((a) => a !== asset)
                                      : [...prev, asset]
                                  )
                                }
                                className="w-full h-[46px] flex items-center justify-between text-left border-b border-white/[0.07] cursor-pointer"
                              >
                                <span className="text-[14px] font-medium text-white">
                                  {asset}
                                </span>
                                <span
                                  className={`w-[16px] h-[16px] rounded-[4px] flex items-center justify-center shrink-0 transition-colors ${
                                    checked
                                      ? 'bg-[#47cd89] text-white'
                                      : 'border border-[#64758b] bg-transparent'
                                  }`}
                                >
                                  {checked && (
                                    <svg
                                      viewBox="0 0 14 14"
                                      className="w-[12px] h-[12px] block"
                                      fill="none"
                                    >
                                      <path
                                        d="M12.0791 3.08748C12.307 3.31529 12.307 3.68463 12.0791 3.91244L5.66248 10.3291C5.43467 10.5569 5.06533 10.5569 4.83752 10.3291L1.92085 7.41244C1.69305 7.18463 1.69305 6.81529 1.92085 6.58748C2.14866 6.35967 2.51801 6.35967 2.74581 6.58748L5.25 9.09167L11.2542 3.08748C11.482 2.85967 11.8513 2.85967 12.0791 3.08748Z"
                                        fill="currentColor"
                                      />
                                    </svg>
                                  )}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="px-[18px] pt-[14px] pb-[16px] flex flex-col gap-[8px]">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedAssets(draftAssets);
                              setOpenDropdown(null);
                            }}
                            className="w-full h-[40px] rounded-[8px] bg-[#2e7cf6] hover:bg-[#1570ef] text-white text-[14px] font-semibold transition-colors cursor-pointer"
                          >
                            Apply
                          </button>
                          <button
                            type="button"
                            onClick={() => setOpenDropdown(null)}
                            className="w-full h-[40px] rounded-[8px] border border-[#b9c9df]/[0.4] hover:bg-white/[0.06] bg-transparent text-white text-[14px] font-semibold transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right 40x40 Verbatim Sliders & Search Icon Buttons (Matches step_10.json tbBtnInfo) */}
                <div className="flex items-center">
                  <button
                    type="button"
                    aria-label="Open strategy filters"
                    title="Filters"
                    onClick={openFiltersDrawer}
                    className="relative w-[40px] h-[40px] rounded-[8px] text-white hover:bg-white/[0.05] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <svg
                      width="20"
                      height="16"
                      viewBox="0 0 20 16"
                      fill="none"
                      className="w-[20px] h-[16px] block"
                    >
                      <path
                        fillRule="evenodd"
                        clipRule="evenodd"
                        d="M16 2C14.8954 2 14 2.89543 14 4C14 5.10457 14.8954 6 16 6C17.1046 6 18 5.10457 18 4C18 2.89543 17.1046 2 16 2ZM12.126 3C12.5701 1.27477 14.1362 0 16 0C18.2091 0 20 1.79086 20 4C20 6.20914 18.2091 8 16 8C14.1362 8 12.5701 6.72523 12.126 5L1 5C0.447715 5 0 4.55228 0 4C5.96046e-08 3.44772 0.447715 3 1 3L12.126 3ZM4 10C2.89543 10 2 10.8954 2 12C2 13.1046 2.89543 14 4 14C5.10457 14 6 13.1046 6 12C6 10.8954 5.10457 10 4 10ZM0 12C0 9.79086 1.79086 8 4 8C5.86384 8 7.42994 9.27477 7.87398 11L19 11C19.5523 11 20 11.4477 20 12C20 12.5523 19.5523 13 19 13L7.87398 13C7.42994 14.7252 5.86384 16 4 16C1.79086 16 0 14.2091 0 12Z"
                        fill="currentColor"
                      />
                    </svg>
                    {activeFiltersCount > 0 && (
                      <span className="absolute top-[4px] right-[4px] min-w-[15px] h-[15px] px-[3px] rounded-full bg-[#f79009] text-white text-[10px] font-bold inline-flex items-center justify-center leading-none">
                        {activeFiltersCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    aria-label="Search strategies"
                    title="Search strategies"
                    onClick={() => {
                      setSearchQuery('');
                      setOpenDropdown(null);
                      setSearchModalOpen(true);
                    }}
                    className="w-[40px] h-[40px] rounded-[8px] text-white hover:bg-white/[0.05] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 20 20"
                      fill="none"
                      className="w-[20px] h-[20px] block"
                    >
                      <path
                        fillRule="evenodd"
                        clipRule="evenodd"
                        d="M9.5 2C5.35786 2 2 5.35786 2 9.5C2 13.6421 5.35786 17 9.5 17C11.5131 17 13.341 16.2069 14.6881 14.916C14.7192 14.8729 14.7542 14.8317 14.793 14.7929C14.8318 14.7541 14.873 14.7191 14.9161 14.688C16.2069 13.3409 17 11.5131 17 9.5C17 5.35786 13.6421 2 9.5 2ZM16.8876 15.4733C18.2086 13.8414 19 11.7631 19 9.5C19 4.25329 14.7467 0 9.5 0C4.25329 0 0 4.25329 0 9.5C0 14.7467 4.25329 19 9.5 19C11.7632 19 13.8415 18.2086 15.4734 16.8875L18.2929 19.7071C18.6834 20.0976 19.3166 20.0976 19.7071 19.7071C20.0976 19.3166 20.0976 18.6834 19.7071 18.2929L16.8876 15.4733Z"
                        fill="currentColor"
                      />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Non-Featured Category Subheader Row (e.g. "High Win Ratio ⓘ" or "Watchlist" — step_38_shot_1 & step_57_shot_2) */}
              {categoryTab !== 'featured' && (
                <div className="mb-[14px] relative flex items-center gap-[5px]">
                  <span className="text-[14px] leading-[20px] font-normal text-[#e2e8f0]">
                    {activeCategoryMeta.label}
                  </span>
                  {activeCategoryMeta.hasInfoTooltip && (
                    <button
                      type="button"
                      aria-label={`About ${activeCategoryMeta.label}`}
                      onClick={() => setInfoTooltipOpen((o) => !o)}
                      className="text-[#cbd5e1] hover:text-white inline-flex items-center justify-center cursor-pointer"
                    >
                      <svg viewBox="0 0 16 16" className="w-[15px] h-[15px]" fill="none">
                        <circle
                          cx="8"
                          cy="8"
                          r="6.4"
                          stroke="currentColor"
                          strokeWidth="1.3"
                        />
                        <path
                          d="M8 7.2V11M8 5.1H8.01"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        />
                      </svg>
                    </button>
                  )}
                  {infoTooltipOpen && activeCategoryMeta.infoDescription && (
                    <div className="absolute left-0 top-[26px] z-30 max-w-[320px] rounded-[10px] bg-[#243046] border border-white/[0.08] px-[12px] py-[8px] text-[12px] text-[#e2e8f0] shadow-xl">
                      {activeCategoryMeta.infoDescription}
                    </div>
                  )}
                </div>
              )}

              {/* 3-Column Strategy Cards Grid (523x436 x 2 at 1280x800; 356.66x436 x 3 = 1102px at 1440x900) */}
              {visibleStrategies.length === 0 ? (
                <div className="py-[96px] flex flex-col items-center justify-center text-center">
                  <AnimatedRippleEmptySvg size={148} />
                  <div className="mt-[22px] text-[14px] leading-[20px] text-[#94a3b8]">
                    No data to display
                  </div>
                </div>
              ) : (
                <section
                  aria-label="Copy Trading Strategies"
                  className="grid grid-cols-1 md:grid-cols-2 min-[1366px]:grid-cols-3 gap-[16px]"
                >
                  {visibleStrategies.map((strategy) => {
                    const isPos = strategy.return1M >= 0;
                    return (
                      <article
                        key={strategy.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleOpenStrategyDetail(strategy)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleOpenStrategyDetail(strategy);
                          }
                        }}
                        className="h-[436px] rounded-[16px] bg-[#161e31] border border-[#242e44] hover:border-[#364463] px-[16px] pt-[18px] pb-[18px] cursor-pointer transition-colors flex flex-col text-left focus:outline-none focus:border-[#2e90fa]"
                      >
                        {/* Card Header: 48x48 Avatar + Strategy Name / @handle + Vertically-Centered Rounded-full Risk Pill */}
                        <div className="flex items-center justify-between gap-[10px] h-[48px] shrink-0">
                          <div className="flex items-center gap-[12px] min-w-0 flex-1">
                            <CopyTradingAvatar
                              avatarUrl={strategy.avatarUrl}
                              variant={strategy.avatarVariant}
                              alt={strategy.handle.replace(/^@/, '')}
                              size={48}
                            />
                            <div className="min-w-0 flex-1">
                              <h2 className="text-[16px] font-semibold text-white leading-[22px] m-0 truncate">
                                {strategy.name}
                              </h2>
                              <div className="text-[12px] text-[#94a3b8] leading-[16px] mt-[2px] truncate">
                                {strategy.handle}
                              </div>
                            </div>
                          </div>

                          <span
                            className={`shrink-0 h-[20px] px-[10px] rounded-full text-[12px] leading-[16px] font-medium inline-flex items-center justify-center whitespace-nowrap ${getRiskPillClasses(
                              strategy.riskLevel
                            )}`}
                          >
                            {strategy.riskLevel}
                          </span>
                        </div>

                        {/* Sparkline Row: 66px Soft-Glow ApexCharts <svg> Curve + Return 1M */}
                        <div className="my-[16px] flex items-center justify-between gap-[20px]">
                          <div className="flex-1 min-w-0">
                            <ApexSparklineSvg
                              data={strategy.equityCurve}
                              isPositive={isPos}
                              height={66}
                            />
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-[12px] text-[#94a3b8] leading-[16px]">
                              Return 1M
                            </div>
                            <div
                              className={`text-[18px] font-semibold leading-[24px] tabular-nums mt-[2px] ${
                                isPos ? 'text-[#18be6d]' : 'text-[#d70c3b]'
                              }`}
                            >
                              {formatReturnPct(strategy.return1M)}
                            </div>
                          </div>
                        </div>

                        {/* Bordered Stat Boxes: Own Funds (50%) | Min. Investment (50%) — exact 57px compact height */}
                        <div className="grid grid-cols-2 gap-[8px] mb-[8px]">
                          <div className="rounded-[8px] border border-[#232c42] px-[12px] py-[8px]">
                            <div className="text-[12px] text-[#94a3b8] leading-[16px]">
                              Own Funds
                            </div>
                            <div className="text-[16px] font-semibold text-white leading-[22px] tabular-nums mt-[2px]">
                              {formatDollar(strategy.ownFunds)}
                            </div>
                          </div>
                          <div className="rounded-[8px] border border-[#232c42] px-[12px] py-[8px]">
                            <div className="text-[12px] text-[#94a3b8] leading-[16px]">
                              Min. Investment
                            </div>
                            <div className="text-[16px] font-semibold text-white leading-[22px] tabular-nums mt-[2px]">
                              {formatDollar(strategy.minInvestment)}
                            </div>
                          </div>
                        </div>

                        {/* Bordered Stat Box: Invested (100%) — exact 57px compact height */}
                        <div className="rounded-[8px] border border-[#232c42] px-[12px] py-[8px] mb-[12px]">
                          <div className="text-[12px] text-[#94a3b8] leading-[16px]">
                            Invested
                          </div>
                          <div className="text-[16px] font-semibold text-white leading-[22px] tabular-nums mt-[2px]">
                            {formatDollar(strategy.invested)}
                          </div>
                        </div>

                        {/* 3-Column Stats Row: Fee | Investors | Drawdown */}
                        <div className="grid grid-cols-3 gap-[8px] text-left mb-[14px]">
                          <div className="px-[4px] py-[4px]">
                            <div className="text-[12px] text-[#94a3b8] leading-[16px]">
                              Fee
                            </div>
                            <div className="text-[16px] font-semibold text-white leading-[22px] tabular-nums mt-[2px]">
                              {strategy.fee}%
                            </div>
                          </div>
                          <div className="px-[4px] py-[4px]">
                            <div className="text-[12px] text-[#94a3b8] leading-[16px]">
                              Investors
                            </div>
                            <div className="text-[16px] font-semibold text-white leading-[22px] tabular-nums mt-[2px]">
                              {strategy.investors.toLocaleString('en-US')}
                            </div>
                          </div>
                          <div className="px-[4px] py-[4px]">
                            <div className="text-[12px] text-[#94a3b8] leading-[16px]">
                              Drawdown
                            </div>
                            <div className="text-[16px] font-semibold text-white leading-[22px] tabular-nums mt-[2px]">
                              {strategy.drawdown}%
                            </div>
                          </div>
                        </div>

                        {/* Full-Width 48px Blue Copy CTA Button (489x48 inside 523px card — Matches step_85_shot_1.png) */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openCopyModal(strategy);
                          }}
                          className="mt-auto pt-0 w-full h-[48px] rounded-[8px] bg-[#0b7eff] hover:bg-[#2e90fa] text-white text-[14px] font-semibold flex items-center justify-center transition-colors cursor-pointer"
                        >
                          Copy
                        </button>
                      </article>
                    );
                  })}
                </section>
              )}
            </>
          )}
        </>
      )}

      {/* ====================================================================
          TAB 2: PORTFOLIO (1:1 Match to step_93_shot_1.png — Subscriptions 0 | Positions 0)
          ==================================================================== */}
      {activeTab === 'portfolio' && (
        <section aria-label="Copy Trading Portfolio" className="flex flex-col gap-[16px]">
          {/* Top Pill Sub-Tabs: Subscriptions [0] | Positions [0] */}
          <div role="tablist" aria-label="Portfolio sections" className="flex items-center gap-[8px]">
            <button
              type="button"
              role="tab"
              aria-selected={portfolioSection === 'subscriptions'}
              onClick={() => {
                setPortfolioSection('subscriptions');
                updateRouteHash('#/copy-trading/portfolio/subscriptions');
              }}
              className={`h-[38px] px-[16px] rounded-full text-[13.5px] font-semibold inline-flex items-center gap-[8px] transition-colors cursor-pointer ${
                portfolioSection === 'subscriptions'
                  ? 'bg-[#f8f9fd] text-[#0c111d]'
                  : 'bg-[#1e273c] text-[#94a3b8] hover:text-white'
              }`}
            >
              <span>Subscriptions</span>
              <span className="min-w-[20px] h-[20px] px-[6px] rounded-full bg-[#9a4a06] text-white text-[11.5px] font-semibold inline-flex items-center justify-center leading-none tabular-nums">
                {userCopiedStrategies.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={portfolioSection === 'positions'}
              onClick={() => {
                setPortfolioSection('positions');
                updateRouteHash('#/copy-trading/portfolio/positions');
              }}
              className={`h-[38px] px-[16px] rounded-full text-[13.5px] font-semibold inline-flex items-center gap-[8px] transition-colors cursor-pointer ${
                portfolioSection === 'positions'
                  ? 'bg-[#f8f9fd] text-[#0c111d]'
                  : 'bg-[#1e273c] text-[#94a3b8] hover:text-white'
              }`}
            >
              <span>Positions</span>
              <span className="min-w-[20px] h-[20px] px-[6px] rounded-full bg-[#b54708] text-white text-[11.5px] font-semibold inline-flex items-center justify-center leading-none tabular-nums">
                0
              </span>
            </button>
          </div>

          {/* Main Subscriptions / Positions Card */}
          <div className="rounded-[16px] bg-[#161e31] border border-[#242f46] overflow-hidden">
            {/* Card Header with Segmented Toggle */}
            <div className="h-[64px] px-[24px] border-b border-[#242f46] flex items-center justify-between gap-[12px]">
              <h2 className="text-[16px] font-medium text-white m-0">
                {portfolioSection === 'subscriptions' ? 'Subscriptions' : 'Positions'}
              </h2>

              {portfolioSection === 'subscriptions' ? (
                <div className="p-[3px] rounded-[8px] bg-[#0f172a] border border-[#263147] inline-flex items-center">
                  {(['active', 'history'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setSubscriptionsView(mode)}
                      className={`h-[30px] px-[16px] rounded-[6px] text-[13px] font-medium capitalize transition-colors cursor-pointer ${
                        subscriptionsView === mode
                          ? 'bg-[#3b475e] text-white'
                          : 'text-[#cbd5e1] hover:text-white'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-[3px] rounded-[8px] bg-[#0f172a] border border-[#263147] inline-flex items-center">
                  {(['open', 'closed'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPositionsView(mode)}
                      className={`h-[30px] px-[16px] rounded-[6px] text-[13px] font-medium capitalize transition-colors cursor-pointer ${
                        positionsView === mode
                          ? 'bg-[#3b475e] text-white'
                          : 'text-[#cbd5e1] hover:text-white'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Card Body */}
            {portfolioSection === 'subscriptions' &&
            subscriptionsView === 'active' &&
            userCopiedStrategies.length > 0 ? (
              <div className="p-[20px] flex flex-col gap-[14px]">
                {userCopiedStrategies.map((item) => {
                  const strat = strategyMap.get(item.strategyId);
                  if (!strat) return null;
                  const isPaused = item.status === 'Paused';

                  return (
                    <div
                      key={item.id}
                      className="rounded-[14px] bg-[#182136] border border-[#263147] p-[18px] flex flex-col gap-[14px]"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[12px]">
                        <div
                          onClick={() => handleOpenStrategyDetail(strat)}
                          className="flex items-center gap-[12px] min-w-0 cursor-pointer"
                        >
                          <CopyTradingAvatar
                            avatarUrl={strat.avatarUrl}
                            variant={strat.avatarVariant}
                            alt={strat.handle.replace(/^@/, '')}
                            size={44}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-[8px] flex-wrap">
                              <span className="text-[15px] font-semibold text-white truncate hover:underline">
                                {strat.name}
                              </span>
                              <span
                                className={`h-[20px] px-[10px] rounded-full text-[11.5px] font-medium inline-flex items-center ${
                                  isPaused
                                    ? 'bg-[#45270d] text-[#f79009]'
                                    : 'bg-[#093824] text-[#47cd89]'
                                }`}
                              >
                                {item.status}
                              </span>
                              <span
                                className={`h-[20px] px-[10px] rounded-full text-[11.5px] font-medium inline-flex items-center ${getRiskPillClasses(
                                  strat.riskLevel
                                )}`}
                              >
                                {strat.riskLevel}
                              </span>
                            </div>
                            <div className="text-[12px] text-[#94a3b8] mt-[2px]">
                              {strat.handle} · {item.copyMode} · Since {item.copiedSince}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-[8px] shrink-0">
                          <button
                            type="button"
                            onClick={() => openCopyModal(strat)}
                            className="h-[34px] px-[12px] rounded-[8px] bg-[#243046] hover:bg-[#2f3e59] text-white text-[12.5px] font-semibold transition-colors cursor-pointer"
                          >
                            + Add Funds
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTogglePause(item.id)}
                            className={`h-[34px] px-[12px] rounded-[8px] text-[12.5px] font-semibold transition-colors cursor-pointer ${
                              isPaused
                                ? 'bg-[#0b7eff] hover:bg-[#2e90fa] text-white'
                                : 'border border-[#334155] hover:bg-white/[0.05] text-[#cbd5e1]'
                            }`}
                          >
                            {isPaused ? 'Resume' : 'Pause'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStopCopy(item.id)}
                            className="h-[34px] px-[12px] rounded-[8px] bg-[#48181d] hover:bg-[#5f1f26] text-[#f97066] text-[12.5px] font-semibold transition-colors cursor-pointer"
                          >
                            Stop
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-[8px]">
                        <div className="rounded-[8px] border border-[#28334a] px-[12px] py-[10px]">
                          <div className="text-[11.5px] text-[#94a3b8]">Invested</div>
                          <div className="text-[15px] font-semibold text-white tabular-nums mt-[2px]">
                            ${item.allocatedAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </div>
                        </div>
                        <div className="rounded-[8px] border border-[#28334a] px-[12px] py-[10px]">
                          <div className="text-[11.5px] text-[#94a3b8]">Floating P/L</div>
                          <div
                            className={`text-[15px] font-semibold tabular-nums mt-[2px] ${
                              item.currentPnl >= 0 ? 'text-[#47cd89]' : 'text-[#f04438]'
                            }`}
                          >
                            {item.currentPnl >= 0 ? '+' : '-'}$
                            {Math.abs(item.currentPnl).toFixed(2)}
                          </div>
                        </div>
                        <div className="rounded-[8px] border border-[#28334a] px-[12px] py-[10px]">
                          <div className="text-[11.5px] text-[#94a3b8]">Return</div>
                          <div className="text-[15px] font-semibold text-[#47cd89] tabular-nums mt-[2px]">
                            +{item.currentPnlPercent.toFixed(2)}%
                          </div>
                        </div>
                        <div className="rounded-[8px] border border-[#28334a] px-[12px] py-[10px]">
                          <div className="text-[11.5px] text-[#94a3b8]">Stop-Loss</div>
                          <div className="text-[15px] font-semibold text-[#f79009] tabular-nums mt-[2px]">
                            -{item.stopLossPercent}%
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : portfolioSection === 'subscriptions' &&
              subscriptionsView === 'history' &&
              stoppedHistory.length > 0 ? (
              <div className="p-[20px] flex flex-col gap-[10px]">
                {stoppedHistory.map((item) => {
                  const strat = strategyMap.get(item.strategyId);
                  return (
                    <div
                      key={item.id}
                      className="rounded-[12px] bg-[#182136] border border-[#263147] px-[16px] py-[14px] flex items-center justify-between"
                    >
                      <span className="text-[14px] font-semibold text-white">
                        {strat?.name ?? item.strategyId}
                      </span>
                      <span className="text-[13px] text-[#94a3b8] tabular-nums">
                        Stopped · ${item.allocatedAmount.toFixed(2)}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="min-h-[430px] py-[72px] px-[24px] flex flex-col items-center justify-center text-center">
                <AnimatedRippleEmptySvg size={148} />
                <div className="mt-[24px] text-[13.5px] leading-[20px] text-[#94a3b8]">
                  {portfolioSection === 'subscriptions' && subscriptionsView === 'active'
                    ? "You don't have any active subscription yet. Visit strategies to find the best for you."
                    : "There's nothing here yet."}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ====================================================================
          TAB 3: MANAGER AREA (1:1 Match to step_104_shot_1 & step_106_shot_1)
          ==================================================================== */}
      {activeTab === 'manager' && <ManagerAreaView onShowToast={showToast} />}

      {/* ====================================================================
          RIGHT-HAND 375px FILTERS DRAWER (1:1 Match to step_79_shot_1_filter_modal_open_1440x900.png)
          ==================================================================== */}
      {filtersDrawerOpen && (
        <div
          className="fixed inset-0 z-[75] bg-black/45 flex justify-end"
          onClick={() => setFiltersDrawerOpen(false)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Filters"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[375px] h-full bg-[#0f172a] border-l border-[#253048] flex flex-col overflow-hidden shadow-2xl"
          >
            {/* Header */}
            <div className="h-[64px] px-[24px] flex items-center justify-between shrink-0">
              <h2 className="text-[20px] font-semibold text-white m-0">Filters</h2>
              <button
                type="button"
                aria-label="Close Filters"
                onClick={() => setFiltersDrawerOpen(false)}
                className="w-[24px] h-[24px] text-white hover:text-[#cbd5e1] flex items-center justify-center cursor-pointer"
              >
                <XClose24Icon className="w-[24px] h-[24px]" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto xm-scroll-container px-[24px] py-[8px] flex flex-col gap-[20px]">
              {/* Strategy type (h=32 pills matching step_87_shot_1.png) */}
              <section className="flex flex-col gap-[12px]">
                <label className="text-[14px] font-medium text-white">Strategy type</label>
                <div className="flex flex-wrap items-center gap-[6px]">
                  {(['Human', 'Algo', 'Supervised Algo'] as const).map((tp) => {
                    const active = draftTypes.includes(tp);
                    return (
                      <button
                        key={tp}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setDraftTypes((prev) =>
                            prev.includes(tp) ? prev.filter((x) => x !== tp) : [...prev, tp]
                          )
                        }
                        className={`h-[32px] px-[16px] rounded-full text-[13px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#f8f9fd] text-[#0c111d]'
                            : 'bg-[#1e273c] hover:bg-[#27324b] text-[#cbd5e1]'
                        }`}
                      >
                        {tp}
                      </button>
                    );
                  })}
                </div>
              </section>

              <hr className="border-0 border-t border-[#253048] m-0" />

              {/* Sliders: Risk score (0..10), Fees (0%..50%), Min. Investment (0..1000) with hollow white-ring thumb */}
              <section className="flex flex-col gap-[22px]">
                {[
                  {
                    label: 'Risk score',
                    min: 0,
                    max: 10,
                    step: 1,
                    val: draftMinRisk,
                    setVal: setDraftMinRisk,
                    leftTxt: '0',
                    rightTxt: draftMinRisk > 0 ? `≤ ${draftMinRisk}` : '10',
                  },
                  {
                    label: 'Fees',
                    min: 0,
                    max: 50,
                    step: 5,
                    val: draftMinFee,
                    setVal: setDraftMinFee,
                    leftTxt: '0%',
                    rightTxt: draftMinFee > 0 ? `≤ ${draftMinFee}%` : '50%',
                  },
                  {
                    label: 'Min. Investment',
                    min: 0,
                    max: 1000,
                    step: 50,
                    val: draftMinInv,
                    setVal: setDraftMinInv,
                    leftTxt: '0',
                    rightTxt: draftMinInv > 0 ? `≤ $${draftMinInv}` : '1000',
                  },
                ].map((sl) => {
                  const pct = ((sl.val - sl.min) / (sl.max - sl.min)) * 100;
                  return (
                    <div key={sl.label}>
                      <div className="text-[14px] font-medium text-white mb-[8px]">
                        {sl.label}
                      </div>
                      <div className="flex items-center justify-between text-[13px] text-[#94a3b8] mb-[10px] tabular-nums">
                        <span>{sl.leftTxt}</span>
                        <span>{sl.rightTxt}</span>
                      </div>
                      <div className="relative h-[20px] flex items-center">
                        <div className="w-full h-[3px] rounded-full bg-[#263147] overflow-hidden">
                          <div
                            className="h-full bg-[#0b7eff]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span
                          aria-hidden="true"
                          style={{ left: `calc(${pct}% - ${(pct / 100) * 20}px)` }}
                          className="pointer-events-none absolute w-[20px] h-[20px] rounded-full border-[4px] border-white bg-[#0f172a] shadow"
                        />
                        <input
                          type="range"
                          min={sl.min}
                          max={sl.max}
                          step={sl.step}
                          value={sl.val}
                          onChange={(e) => sl.setVal(Number(e.target.value))}
                          aria-label={sl.label}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer m-0"
                        />
                      </div>
                    </div>
                  );
                })}
              </section>

              <hr className="border-0 border-t border-[#253048] m-0" />

              {/* Trading Frequency (h=32 pills matching step_87_shot_1.png) */}
              <section className="flex flex-col gap-[12px]">
                <label className="text-[14px] font-medium text-white">
                  Trading Frequency
                </label>
                <div className="grid grid-cols-3 gap-[6px]">
                  {(['Low', 'Medium', 'High'] as const).map((freq) => {
                    const active = draftFrequencies.includes(freq);
                    return (
                      <button
                        key={freq}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setDraftFrequencies((prev) =>
                            prev.includes(freq)
                              ? prev.filter((x) => x !== freq)
                              : [...prev, freq]
                          )
                        }
                        className={`h-[32px] rounded-full text-[13px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#f8f9fd] text-[#0c111d]'
                            : 'bg-[#1e273c] hover:bg-[#27324b] text-[#cbd5e1]'
                        }`}
                      >
                        {freq}
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Footer: Reset (132x40 left) + Save (128x40 right), no top divider matching step_87_shot_1.png */}
            <div className="px-[24px] py-[20px] flex items-center justify-between gap-[16px] shrink-0">
              <button
                type="button"
                onClick={() => {
                  setDraftTypes([]);
                  setDraftMinRisk(0);
                  setDraftMinFee(0);
                  setDraftMinInv(0);
                  setDraftFrequencies([]);
                }}
                className="w-[132px] h-[40px] rounded-[8px] border border-[#334155] hover:bg-white/[0.06] text-white text-[14px] font-semibold transition-colors cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => {
                  setAppliedTypes(draftTypes);
                  setAppliedMinRisk(draftMinRisk);
                  setAppliedMinFee(draftMinFee);
                  setAppliedMinInv(draftMinInv);
                  setAppliedFrequencies(draftFrequencies);
                  setFiltersDrawerOpen(false);
                }}
                className="w-[128px] h-[40px] rounded-[8px] bg-[#0b7eff] hover:bg-[#2e90fa] text-white text-[14px] font-semibold transition-colors cursor-pointer"
              >
                Save
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* ====================================================================
          FULL 980px SEARCH MODAL (1:1 Match to step_77_shot_1 & step_77_shot_2)
          ==================================================================== */}
      {searchModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search Strategy or Username"
          onClick={() => setSearchModalOpen(false)}
          className="fixed inset-0 z-[80] bg-black/55 flex items-end desktop:items-end justify-center pt-[36px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[980px] h-[calc(100%-36px)] rounded-t-[20px] bg-[#243046] shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Top Grab Handle */}
            <div className="pt-[12px] pb-[10px] flex justify-center shrink-0">
              <span className="w-[48px] h-[4px] rounded-full bg-white/25" />
            </div>

            {/* Search Input Bar + Cancel Button */}
            <div className="px-[24px] pb-[14px] shrink-0">
              <div className="flex items-center gap-[16px]">
                <div className="relative flex-1">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    className="w-[16px] h-[16px] absolute left-[14px] top-1/2 -translate-y-1/2 pointer-events-none"
                  >
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M7.66671 2.66668C4.90528 2.66668 2.66671 4.90525 2.66671 7.66668C2.66671 10.4281 4.90528 12.6667 7.66671 12.6667C9.00877 12.6667 10.2273 12.1379 11.1255 11.2774C11.1462 11.2486 11.1695 11.2211 11.1954 11.1953C11.2212 11.1694 11.2487 11.1461 11.2775 11.1254C12.138 10.2273 12.6667 9.00871 12.6667 7.66668C12.6667 4.90525 10.4281 2.66668 7.66671 2.66668ZM12.5917 11.6489C13.4725 10.561 14 9.17543 14 7.66668C14 4.16887 11.1645 1.33334 7.66671 1.33334C4.1689 1.33334 1.33337 4.16887 1.33337 7.66668C1.33337 11.1645 4.1689 14 7.66671 14C9.17549 14 10.561 13.4724 11.6489 12.5917L13.5286 14.4714C13.789 14.7318 14.2111 14.7318 14.4714 14.4714C14.7318 14.2111 14.7318 13.789 14.4715 13.5286L12.5917 11.6489Z"
                      fill="#64758B"
                    />
                  </svg>
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Strategy or Username"
                    aria-label="Strategy or Username"
                    className="w-full h-[42px] rounded-[10px] bg-[#0c111d] border-[1.5px] border-[#2e90fa] pl-[38px] pr-[36px] text-[14px] text-white placeholder-[#64758b] focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={() => setSearchQuery('')}
                      className="w-[18px] h-[18px] rounded-full bg-[#94a3b8] text-[#0c111d] text-[11px] font-bold flex items-center justify-center absolute right-[12px] top-1/2 -translate-y-1/2 cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setSearchModalOpen(false)}
                  className="h-[40px] px-[8px] text-[14px] font-semibold text-white hover:text-[#cbd5e1] shrink-0 cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="mt-[8px] text-[12px] leading-[16px] font-medium text-[#94a3b8]">
                Should have at least 4 characters.
              </div>
            </div>

            {/* Search Body */}
            <div className="flex-1 overflow-y-auto xm-scroll-container px-[24px] pb-[24px] flex flex-col">
              {searchQuery.trim().length < 4 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center">
                  <AnimatedRippleEmptySvg size={148} className="text-[#64758b]" />
                  <div className="mt-[28px] text-[14px] text-[#94a3b8]">
                    Enter a strategy name or username to find what you&apos;re looking for
                  </div>
                </div>
              ) : searchResults.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center">
                  <AnimatedRippleEmptySvg size={148} className="text-[#64758b]" />
                  <div className="mt-[28px] text-[14px] text-[#94a3b8]">
                    No data to display
                  </div>
                </div>
              ) : (
                <div className="flex flex-col">
                  {searchResults.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleOpenStrategyDetail(s)}
                      className="w-full py-[12px] border-b border-white/[0.08] flex items-center justify-between gap-[12px] text-left hover:bg-white/[0.04] px-[6px] rounded-[8px] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-[12px] min-w-0">
                        <CopyTradingAvatar
                          avatarUrl={s.avatarUrl}
                          variant={s.avatarVariant}
                          alt={s.handle.replace(/^@/, '')}
                          size={42}
                        />
                        <div className="min-w-0">
                          <div className="text-[14.5px] font-semibold text-white truncate">
                            {renderHighlightedText(s.name, searchQuery)}
                          </div>
                          <div className="text-[12px] text-[#94a3b8] truncate mt-[1px]">
                            {renderHighlightedText(s.handle, searchQuery)}
                          </div>
                        </div>
                      </div>

                      <svg
                        viewBox="0 0 20 20"
                        className="w-[18px] h-[18px] text-[#94a3b8] shrink-0"
                        fill="none"
                      >
                        <path
                          d="M4.16669 10H15.8334M15.8334 10L10.8334 5M15.8334 10L10.8334 15"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          COPY STRATEGY INVESTMENT MODAL (Verified Account Flow)
          ==================================================================== */}
      {copyModalStrategy && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Copy ${copyModalStrategy.name}`}
          onClick={() => setCopyModalStrategy(null)}
          className="fixed inset-0 z-[85] bg-black/65 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] rounded-[20px] bg-[#182032] border border-[#2a3650] p-[24px] shadow-2xl flex flex-col gap-[16px]"
          >
            <div className="flex items-center justify-between gap-[10px]">
              <div className="flex items-center gap-[12px] min-w-0">
                <CopyTradingAvatar
                  avatarUrl={copyModalStrategy.avatarUrl}
                  variant={copyModalStrategy.avatarVariant}
                  alt={copyModalStrategy.handle.replace(/^@/, '')}
                  size={44}
                />
                <div className="min-w-0">
                  <div className="text-[16px] font-semibold text-white truncate">
                    {copyModalStrategy.name}
                  </div>
                  <div className="text-[12px] text-[#94a3b8]">
                    {copyModalStrategy.handle} · Fee {copyModalStrategy.fee}%
                  </div>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close Copy Strategy modal"
                onClick={() => setCopyModalStrategy(null)}
                className="text-[#94a3b8] hover:text-white cursor-pointer"
              >
                <XClose24Icon className="w-[22px] h-[22px]" />
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between text-[12.5px] mb-[6px]">
                <label
                  htmlFor="copy-invest-input"
                  className="text-[#cbd5e1] font-medium"
                >
                  Investment Amount (USD)
                </label>
                <span className="text-[#94a3b8] tabular-nums">
                  Min {formatDollar(copyModalStrategy.minInvestment)}
                </span>
              </div>
              <input
                id="copy-invest-input"
                type="number"
                min={copyModalStrategy.minInvestment}
                step={50}
                value={investAmount}
                onChange={(e) => setInvestAmount(e.target.value)}
                className="w-full h-[42px] rounded-[8px] bg-[#0f172a] border border-[#2d3850] px-[12px] text-[15px] font-semibold text-white tabular-nums focus:outline-none focus:border-[#2e90fa]"
              />
            </div>

            <div>
              <div className="text-[12.5px] text-[#cbd5e1] font-medium mb-[6px]">
                Copy Mode
              </div>
              <div className="grid grid-cols-2 gap-[8px]">
                {(['Proportional', 'Fixed Multiplier'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setCopyMode(m)}
                    className={`h-[36px] rounded-[8px] text-[12.5px] font-semibold transition-colors cursor-pointer ${
                      copyMode === m
                        ? 'bg-[#1570ef] text-white'
                        : 'bg-[#0f172a] border border-[#2d3850] text-[#94a3b8] hover:text-white'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-[12.5px] mb-[4px]">
                <span className="text-[#cbd5e1] font-medium">Stop-Loss Protection</span>
                <span className="text-[#f79009] font-semibold tabular-nums">
                  -{stopLossPct}%
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={50}
                step={5}
                value={stopLossPct}
                onChange={(e) => setStopLossPct(Number(e.target.value))}
                className="w-full accent-[#2e90fa]"
              />
            </div>

            <div className="flex items-center gap-[10px] pt-[4px]">
              <button
                type="button"
                onClick={() => setCopyModalStrategy(null)}
                className="flex-1 h-[40px] rounded-[8px] border border-[#b9c9df]/[0.4] hover:bg-white/[0.05] text-white text-[13.5px] font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmInvest}
                className="flex-1 h-[40px] rounded-[8px] bg-[#1570ef] hover:bg-[#2e90fa] text-white text-[13.5px] font-semibold transition-colors cursor-pointer"
              >
                Copy Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
