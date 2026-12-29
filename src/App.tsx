import React, { useCallback, useEffect, useRef, useState } from 'react';
import { TOP_STORIES } from './data/dashboardData';
import { PAGE_TITLES } from './types/navigation';
import { AppStateProvider, useAppState } from './context/AppStateContext';
import { LiveMarketFeedProvider } from './context/LiveMarketFeedContext';
import {
  SidebarRail,
  TopHeader,
  MobileBottomNav,
  type MobileTabId,
  type RailTabId,
} from './components/AppShell';
import { AccountHeroRow } from './components/AccountHeroRow';
import {
  AVAILABLE_SHORTCUTS_ORDER,
  DEFAULT_DEMO_SHORTCUTS,
  DEFAULT_REAL_SHORTCUTS,
  HOME_SHORTCUT_CATALOG,
  QuickActionsAndPromos,
  type HomeShortcutId,
} from './components/QuickActionsAndPromos';
import { PortfolioWidget } from './components/PortfolioWidget';
import { TradersClubWidget } from './components/TradersClubWidget';
import { MarketsOverviewWidget } from './components/MarketsOverviewWidget';
import { TopStoriesWidget } from './components/TopStoriesWidget';
import { VerificationBanner } from './components/VerificationBanner';
import { CustomiseHome19Icon, XClose24Icon } from './components/Icons';
import { DashboardModal, type ModalState } from './components/DashboardModal';

import { MarketsPage } from './pages/MarketsPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { CopyTradingPage } from './pages/CopyTradingPage';
import { CompetitionsPage } from './pages/CompetitionsPage';
import { TradersClubPage } from './pages/TradersClubPage';

import { MoreDrawer } from './components/drawers/MoreDrawer';
import { NewsDrawer } from './components/drawers/NewsDrawer';
import { NotificationsDrawer } from './components/drawers/NotificationsDrawer';
import { ProfileDrawer } from './components/drawers/ProfileDrawer';
import { FundingDrawer } from './components/drawers/FundingDrawer';
import { CreateAccountDrawer } from './components/drawers/CreateAccountDrawer';

type HomeWidgetId = 'portfolio' | 'traders-club' | 'top-movers' | 'top-stories';

const HOME_WIDGET_LABELS: Record<HomeWidgetId, string> = {
  portfolio: 'My Portfolio',
  'traders-club': 'XM Traders Club',
  'top-movers': 'Top Movers',
  'top-stories': 'Top Stories',
};

const DEFAULT_WIDGET_ORDER: HomeWidgetId[] = [
  'portfolio',
  'traders-club',
  'top-movers',
  'top-stories',
];

const HOME_LAYOUT_STORAGE_KEY = 'xm_home_customisation_v1';

interface PersistedHomeLayout {
  customShortcuts: HomeShortcutId[] | null;
  widgetOrder: HomeWidgetId[];
  visibleWidgets: Record<HomeWidgetId, boolean>;
}

function readPersistedHomeLayout(): PersistedHomeLayout {
  const fallback: PersistedHomeLayout = {
    customShortcuts: null,
    widgetOrder: DEFAULT_WIDGET_ORDER,
    visibleWidgets: {
      portfolio: true,
      'traders-club': true,
      'top-movers': true,
      'top-stories': true,
    },
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(HOME_LAYOUT_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedHomeLayout>;
    const customShortcuts = Array.isArray(parsed.customShortcuts)
      ? parsed.customShortcuts
          .filter((id): id is HomeShortcutId => id in HOME_SHORTCUT_CATALOG)
          .slice(0, 8)
      : null;
    const widgetOrder =
      Array.isArray(parsed.widgetOrder) &&
      parsed.widgetOrder.length === DEFAULT_WIDGET_ORDER.length &&
      DEFAULT_WIDGET_ORDER.every((w) => parsed.widgetOrder!.includes(w))
        ? parsed.widgetOrder
        : fallback.widgetOrder;
    const visibleWidgets: Record<HomeWidgetId, boolean> = {
      portfolio: parsed.visibleWidgets?.portfolio ?? true,
      'traders-club': parsed.visibleWidgets?.['traders-club'] ?? true,
      'top-movers': parsed.visibleWidgets?.['top-movers'] ?? true,
      'top-stories': parsed.visibleWidgets?.['top-stories'] ?? true,
    };
    return {
      customShortcuts: customShortcuts && customShortcuts.length > 0 ? customShortcuts : null,
      widgetOrder,
      visibleWidgets,
    };
  } catch {
    return fallback;
  }
}

function renderFormattedToastText(msg: string): React.ReactNode {
  const switchMatch = msg.match(/^(You have successfully switched to your )(#[0-9]+\s*-\s*.+?)( account)$/);
  if (switchMatch) {
    return (
      <>
        {switchMatch[1]}
        <strong className="font-bold text-[#0f172a]">{switchMatch[2]}</strong>
        {switchMatch[3]}
      </>
    );
  }
  return msg;
}

interface AppShellContentProps {
  modal: ModalState;
  setModal: React.Dispatch<React.SetStateAction<ModalState>>;
}

const AppShellContent: React.FC<AppShellContentProps> = ({ modal, setModal }) => {
  const [initialLayout] = useState<PersistedHomeLayout>(() => readPersistedHomeLayout());
  const [customiseOpen, setCustomiseOpen] = useState(false);
  const [customiseTab, setCustomiseTab] = useState<'shortcuts' | 'widgets'>('shortcuts');
  const [customShortcuts, setCustomShortcuts] = useState<HomeShortcutId[] | null>(
    initialLayout.customShortcuts
  );
  const [widgetOrder, setWidgetOrder] = useState<HomeWidgetId[]>(initialLayout.widgetOrder);
  const [visibleWidgets, setVisibleWidgets] = useState<Record<HomeWidgetId, boolean>>(
    initialLayout.visibleWidgets
  );
  const [dragShortcutIdx, setDragShortcutIdx] = useState<number | null>(null);
  const [dragWidgetIdx, setDragWidgetIdx] = useState<number | null>(null);

  useEffect(() => {
    try {
      const payload: PersistedHomeLayout = {
        customShortcuts,
        widgetOrder,
        visibleWidgets,
      };
      window.localStorage.setItem(HOME_LAYOUT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
  }, [customShortcuts, widgetOrder, visibleWidgets]);

  const {
    activePage,
    navigate,
    leftDrawer,
    setLeftDrawer,
    toggleLeftDrawer,
    rightDrawer,
    setRightDrawer,
    toggleRightDrawer,
    openFundingDrawer,
    selectedSymbol,
    accounts,
    selectedAccount,
    setSelectedAccountId,
    isSwitchingAccount,
    updateDemoBalance,
    updateAccountLeverage,
    masked,
    toggleMasked,
    positions,
    unreadCount,
    openSupport,
    showToast,
    toastMessage,
    dismissToast,
  } = useAppState();

  const isTerminalPage = activePage === 'markets' || activePage === 'portfolio';
  const mainRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [activePage]);
  const defaultShortcutsForAccount =
    selectedAccount.accountType === 'Real' ? DEFAULT_REAL_SHORTCUTS : DEFAULT_DEMO_SHORTCUTS;
  const selectedShortcuts = customShortcuts ?? defaultShortcutsForAccount;

  const handleSelectAccountWithToast = useCallback(
    (accId: string) => {
      if (accId === selectedAccount.id) return;
      const target = accounts.find((a) => a.id === accId);
      setSelectedAccountId(accId);
      if (target) {
        showToast(
          `You have successfully switched to your #${target.id} - ${target.fullLabel} account`
        );
      }
    },
    [accounts, selectedAccount.id, setSelectedAccountId, showToast]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (modal) return;
      if (customiseOpen) {
        setCustomiseOpen(false);
      } else if (rightDrawer) {
        setRightDrawer(null);
      } else if (leftDrawer) {
        setLeftDrawer(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [customiseOpen, leftDrawer, modal, rightDrawer, setLeftDrawer, setRightDrawer]);

  const handleRailSelect = useCallback(
    (tab: RailTabId) => {
      if (tab === 'more') {
        toggleLeftDrawer('more');
        return;
      }
      navigate(tab);
    },
    [navigate, toggleLeftDrawer]
  );

  const handleMobileSelect = useCallback(
    (tab: MobileTabId) => {
      if (tab === 'more') {
        toggleLeftDrawer('more');
        return;
      }
      if (tab === 'trade') {
        navigate('markets', { symbol: selectedSymbol });
        return;
      }
      navigate(tab);
    },
    [navigate, selectedSymbol, toggleLeftDrawer]
  );

  const handleRemoveShortcut = (id: HomeShortcutId) => {
    setCustomShortcuts((prev) => {
      const base = prev ?? defaultShortcutsForAccount;
      return base.length <= 1 ? base : base.filter((item) => item !== id);
    });
  };

  const handleAddShortcut = (id: HomeShortcutId) => {
    setCustomShortcuts((prev) => {
      const base = prev ?? defaultShortcutsForAccount;
      if (base.includes(id) || base.length >= 8) return base;
      return [...base, id];
    });
  };

  const renderHomeWidget = (widgetId: HomeWidgetId) => {
    if (!visibleWidgets[widgetId]) return null;
    switch (widgetId) {
      case 'portfolio':
        return (
          <PortfolioWidget
            key="portfolio"
            positions={positions}
            masked={masked}
            onOpenPortfolio={() => navigate('portfolio')}
            onTradeNow={() => navigate('markets')}
          />
        );
      case 'traders-club':
        return (
          <TradersClubWidget
            key="traders-club"
            onOpenClub={() => navigate('traders-club')}
          />
        );
      case 'top-movers':
        return (
          <MarketsOverviewWidget
            key="top-movers"
            onSelectInstrument={(item) => navigate('markets', { symbol: item.symbol })}
          />
        );
      case 'top-stories':
        return (
          <TopStoriesWidget
            key="top-stories"
            stories={TOP_STORIES}
            onOpenAiSummary={(story) => setModal({ type: 'ai-summary', story })}
            onSeeAll={() => toggleLeftDrawer('news')}
            onSelectSymbol={(symbol) => navigate('markets', { symbol })}
          />
        );
    }
  };

  const renderPageContent = () => {
    switch (activePage) {
      case 'markets':
        return <MarketsPage />;
      case 'portfolio':
        return <PortfolioPage />;
      case 'copy-trading':
        return (
          <div className="w-full desktop:max-w-[1110px] min-[1366px]:max-w-none">
            <CopyTradingPage />
          </div>
        );
      case 'competitions':
        return (
          <div className="w-full desktop:max-w-[1110px] min-[1366px]:max-w-none">
            <CompetitionsPage />
          </div>
        );
      case 'traders-club':
        return (
          <div className="w-full desktop:max-w-[1110px] min-[1366px]:max-w-none">
            <TradersClubPage />
          </div>
        );
      case 'home':
      default:
        return (
          <>
            {/* Sticky Gold Verified Account Deposit Banner (exact match to live my.xm.com/member y=65 h=56px) */}
            <VerificationBanner
              variant="desktop"
              onVerify={() => openFundingDrawer('methods')}
            />

            {/* Centered 664px Single-Column Dashboard Feed with Strict 24px Vertical Rhythm */}
            <div className="w-full max-w-[664px] mx-auto px-[16px] desktop:px-0 pt-[16px] desktop:pt-[24px] pb-[28px] desktop:pb-[36px] flex flex-col gap-[24px]">
              <AccountHeroRow
                accounts={accounts}
                selectedAccount={selectedAccount}
                onSelectAccount={(acc) => handleSelectAccountWithToast(acc.id)}
                isSwitchingAccount={isSwitchingAccount}
                masked={masked}
                onToggleMasked={toggleMasked}
                onCreateAccount={() => setRightDrawer('create-account')}
                onOpenModal={(kind) => {
                  if (kind === 'deposit') {
                    openFundingDrawer('methods');
                  } else if (kind === 'open-account') {
                    setRightDrawer('create-account');
                  } else if (kind === 'manage') {
                    setModal({ type: 'manage', account: selectedAccount });
                  } else if (kind === 'set-balance') {
                    setModal({ type: 'set-balance', account: selectedAccount });
                  }
                }}
              />

              <QuickActionsAndPromos
                accountType={selectedAccount.accountType}
                selectedShortcuts={selectedShortcuts}
                onNavigate={(page) => navigate(page)}
                onOpenMore={() => toggleLeftDrawer('more')}
                onOpenFunding={() => openFundingDrawer('methods')}
              />

              {widgetOrder.map((wId) => renderHomeWidget(wId))}

              {/* Centered 200x46 Customise Home Pill Button (exact match to live my.xm.com/member) */}
              <div className="w-full flex justify-center pt-[4px]">
                <button
                  type="button"
                  onClick={() => {
                    setCustomiseTab('shortcuts');
                    setCustomiseOpen(true);
                  }}
                  className="w-[200px] h-[46px] rounded-full border border-[#4a5061] hover:border-[#646c82] bg-transparent hover:bg-[#94a3b8]/[0.12] text-white text-[16px] leading-[24px] font-semibold inline-flex items-center justify-center gap-[8px] transition-colors cursor-pointer"
                >
                  <CustomiseHome19Icon className="w-[19px] h-[19px] text-white shrink-0" />
                  <span>Customise Home</span>
                </button>
              </div>
            </div>
          </>
        );
    }
  };

  return (
    <div className="h-full w-full flex bg-[#0f172a] text-white overflow-hidden relative">
      {/* Desktop Left Navigation Rail (81px wide) */}
      <SidebarRail
        activePage={activePage}
        leftDrawer={leftDrawer}
        onSelectTab={handleRailSelect}
        onOpenSupport={openSupport}
        hasOpenPositions={positions.length > 0}
      />

      {/* Left 320px Push Drawer Slot (More / News — pushes main column right on desktop) */}
      {leftDrawer && (
        <div className="fixed inset-0 bottom-[65px] z-40 desktop:static desktop:inset-auto desktop:bottom-auto desktop:z-20 desktop:h-full desktop:shrink-0">
          {leftDrawer === 'more' && <MoreDrawer />}
          {leftDrawer === 'news' && <NewsDrawer />}
        </div>
      )}

      {/* Right Main Column */}
      <div className="flex-1 min-w-0 h-full flex flex-col overflow-hidden bg-[#0f172a]">
        {/* Context-Sensitive Top Header (mobileOnly on markets & portfolio where TradingWorkspace renders desktop 65px header) */}
        <TopHeader
          pageTitle={PAGE_TITLES[activePage]}
          activePage={activePage}
          rightDrawer={rightDrawer}
          unreadCount={unreadCount}
          accounts={accounts}
          selectedAccount={selectedAccount}
          onSelectAccount={handleSelectAccountWithToast}
          masked={masked}
          mobileOnly={isTerminalPage}
          onInvestorAccountClick={() =>
            setModal({
              type: 'info',
              title: 'Create Investor Account',
              subtitle:
                'Open an XM Copy Trading Investor Account to follow verified Strategy Managers with automatic proportional execution and customizable stop-loss protection.',
            })
          }
          onManageAccount={() => setModal({ type: 'manage', account: selectedAccount })}
          onCreateAccount={() => setRightDrawer('create-account')}
          onCopyAccountId={(id) => showToast(`Copied account ID #${id}`)}
          onHeaderAction={(action) => toggleRightDrawer(action)}
        />

        {/* Main Content Area: Full-bleed non-scrolling terminal for Markets/Portfolio, scrollable ion-content for others */}
        <main
          ref={mainRef}
          role="main"
          className={
            isTerminalPage
              ? 'flex-1 min-h-0 overflow-hidden relative'
              : 'flex-1 min-h-0 xm-scroll-container relative'
          }
        >
          {renderPageContent()}
        </main>

        {/* Mobile Sticky Gold Verified Banner on Home */}
        {activePage === 'home' && (
          <VerificationBanner
            variant="mobile"
            onVerify={() => openFundingDrawer('methods')}
          />
        )}

        {/* Mobile Bottom 5-Tab Navigation Bar (h=65px) */}
        <MobileBottomNav
          activePage={activePage}
          leftDrawer={leftDrawer}
          onSelectTab={handleMobileSelect}
          hasOpenPositions={positions.length > 0}
        />
      </div>

      {/* Right 375px Overlay Drawer Slot + Dark Scrim */}
      {rightDrawer && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setRightDrawer(null)}
            className="fixed inset-0 bg-black/45 z-40"
          />
          {rightDrawer === 'notifications' && <NotificationsDrawer />}
          {rightDrawer === 'profile' && <ProfileDrawer />}
          {rightDrawer === 'funding' && <FundingDrawer />}
          {rightDrawer === 'create-account' && <CreateAccountDrawer />}
        </>
      )}

      {/* Home Customisation 375px Right Slide-Over Drawer (Exact match to live step_8_shot_3.png & step_13_shot_1.png) */}
      {customiseOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setCustomiseOpen(false)}
            className="fixed inset-0 bg-black/45 z-[65]"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Home Customisation"
            className="fixed top-0 right-0 bottom-0 w-full desktop:w-[375px] z-[70] bg-[#0d1322] border-l border-[#253048] shadow-2xl flex flex-col overflow-hidden select-none"
          >
            {/* Top Close Row + Title */}
            <div className="pt-[16px] px-[24px] flex flex-col shrink-0">
              <div className="flex justify-end">
                <button
                  type="button"
                  aria-label="Close Home Customisation"
                  onClick={() => setCustomiseOpen(false)}
                  className="w-[28px] h-[28px] rounded-full flex items-center justify-center text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
                >
                  <XClose24Icon className="w-[22px] h-[22px]" />
                </button>
              </div>
              <h2 className="mt-[6px] mb-0 text-[20px] leading-[26px] font-bold text-white">
                Home Customisation
              </h2>

              {/* Segmented Control: Shortcuts | Widgets */}
              <div
                role="tablist"
                className="mt-[18px] h-[36px] rounded-[10px] bg-[#0d1322] border border-[#242e44] p-[2px] grid grid-cols-2"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={customiseTab === 'shortcuts'}
                  onClick={() => setCustomiseTab('shortcuts')}
                  className={`rounded-[8px] text-[13px] font-semibold transition-colors cursor-pointer ${
                    customiseTab === 'shortcuts'
                      ? 'bg-[#323c50] text-white'
                      : 'bg-transparent text-white/85 hover:text-white'
                  }`}
                >
                  Shortcuts
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={customiseTab === 'widgets'}
                  onClick={() => setCustomiseTab('widgets')}
                  className={`rounded-[8px] text-[13px] font-semibold transition-colors cursor-pointer ${
                    customiseTab === 'widgets'
                      ? 'bg-[#323c50] text-white'
                      : 'bg-transparent text-white/85 hover:text-white'
                  }`}
                >
                  Widgets
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto xm-scroll-container px-[24px] pt-[22px] pb-[28px]">
              {customiseTab === 'shortcuts' ? (
                <>
                  {/* Selected Shortcuts (8 slots: selected items + dashed empty slots) */}
                  <div>
                    <h3 className="text-[15px] leading-[20px] font-semibold text-white m-0">
                      Selected Shortcuts
                    </h3>
                    <p className="mt-[6px] mb-0 text-[13px] leading-[19px] text-[#8e9bb0]">
                      Add up to 8 shortcuts, then tap and drag to rearrange them. Your changes are
                      saved automatically.
                    </p>

                    <div className="mt-[20px] grid grid-cols-4 gap-x-[12px] gap-y-[18px]">
                      {Array.from({ length: 8 }, (_, slotIdx) => {
                        const shortcutId = selectedShortcuts[slotIdx];
                        if (!shortcutId) {
                          return (
                            <div
                              key={`empty-${slotIdx}`}
                              className="flex flex-col items-center gap-[8px]"
                            >
                              <div className="w-[56px] h-[56px] rounded-full bg-[#1a2234] border border-dashed border-[#3b4760]" />
                              <div className="w-[48px] h-[14px] rounded-[4px] bg-[#1a2234] border border-dashed border-[#3b4760]" />
                            </div>
                          );
                        }

                        const meta = HOME_SHORTCUT_CATALOG[shortcutId];
                        return (
                          <div
                            key={shortcutId}
                            draggable
                            onDragStart={() => setDragShortcutIdx(slotIdx)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => {
                              if (dragShortcutIdx === null || dragShortcutIdx === slotIdx) return;
                              setCustomShortcuts((prev) => {
                                const copy = [...(prev ?? defaultShortcutsForAccount)];
                                const [moved] = copy.splice(dragShortcutIdx, 1);
                                copy.splice(slotIdx, 0, moved);
                                return copy;
                              });
                              setDragShortcutIdx(null);
                            }}
                            onDragEnd={() => setDragShortcutIdx(null)}
                            className="flex flex-col items-center gap-[8px] cursor-grab active:cursor-grabbing"
                          >
                            <div className="relative w-[56px] h-[56px] rounded-full bg-[#1c2436] hover:bg-[#242e45] flex items-center justify-center text-white transition-colors">
                              {meta.renderIcon()}
                              {selectedShortcuts.length > 1 && (
                                <button
                                  type="button"
                                  aria-label={`Remove ${meta.label}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRemoveShortcut(shortcutId);
                                  }}
                                  className="absolute -top-[2px] -right-[2px] w-[20px] h-[20px] rounded-full bg-[#141d30] border border-[#28354f] hover:border-[#3b82f6] text-[#3b82f6] flex items-center justify-center cursor-pointer"
                                >
                                  <svg viewBox="0 0 12 12" className="w-[10px] h-[10px]" fill="none">
                                    <path
                                      d="M2.5 6H9.5"
                                      stroke="currentColor"
                                      strokeWidth="1.8"
                                      strokeLinecap="round"
                                    />
                                  </svg>
                                </button>
                              )}
                            </div>
                            <span className="text-[12px] leading-[15px] font-medium text-white text-center break-words max-w-[68px]">
                              {meta.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="h-[1px] bg-[#1e273a] my-[24px]" />

                  {/* Available Shortcuts */}
                  <div>
                    <h3 className="text-[15px] leading-[20px] font-semibold text-white m-0 mb-[18px]">
                      Available Shortcuts
                    </h3>

                    <div className="grid grid-cols-4 gap-x-[12px] gap-y-[18px]">
                      {AVAILABLE_SHORTCUTS_ORDER.map((id) => {
                        const meta = HOME_SHORTCUT_CATALOG[id];
                        const alreadySelected = selectedShortcuts.includes(id);
                        const canAdd = !alreadySelected && selectedShortcuts.length < 8;
                        return (
                          <button
                            key={id}
                            type="button"
                            disabled={!canAdd}
                            onClick={() => handleAddShortcut(id)}
                            className={`flex flex-col items-center gap-[8px] focus:outline-none ${
                              canAdd ? 'cursor-pointer group' : 'cursor-default'
                            }`}
                          >
                            <div
                              className={`relative w-[56px] h-[56px] rounded-full bg-[#1c2436] flex items-center justify-center text-white transition-colors ${
                                canAdd ? 'group-hover:bg-[#253048]' : 'opacity-90'
                              }`}
                            >
                              {meta.renderIcon()}
                              {canAdd && (
                                <span className="absolute -top-[2px] -right-[2px] w-[20px] h-[20px] rounded-full bg-[#141d30] border border-[#28354f] group-hover:border-[#3b82f6] text-[#3b82f6] flex items-center justify-center">
                                  <svg viewBox="0 0 12 12" className="w-[10px] h-[10px]" fill="none">
                                    <path
                                      d="M6 2.5V9.5M2.5 6H9.5"
                                      stroke="currentColor"
                                      strokeWidth="1.8"
                                      strokeLinecap="round"
                                    />
                                  </svg>
                                </span>
                              )}
                            </div>
                            <span className="text-[12px] leading-[15px] font-medium text-white text-center break-words max-w-[68px]">
                              {meta.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : (
                /* Home Widgets Tab (Exact match to live step_13_shot_1.png) */
                <div>
                  <h3 className="text-[15px] leading-[20px] font-semibold text-white m-0">
                    Home Widgets
                  </h3>
                  <p className="mt-[6px] mb-[18px] text-[13px] leading-[19px] text-[#8e9bb0]">
                    Show, hide, and reorder your preferred widgets on the home screen.
                  </p>

                  <div className="flex flex-col gap-[10px]">
                    {widgetOrder.map((wId, idx) => {
                      const enabled = visibleWidgets[wId];
                      return (
                        <div
                          key={wId}
                          draggable
                          onDragStart={() => setDragWidgetIdx(idx)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => {
                            if (dragWidgetIdx === null || dragWidgetIdx === idx) return;
                            setWidgetOrder((prev) => {
                              const copy = [...prev];
                              const [moved] = copy.splice(dragWidgetIdx, 1);
                              copy.splice(idx, 0, moved);
                              return copy;
                            });
                            setDragWidgetIdx(null);
                          }}
                          onDragEnd={() => setDragWidgetIdx(null)}
                          className="h-[52px] px-[16px] rounded-[12px] bg-[#0d1322] border border-[#242e44] hover:border-[#32405e] flex items-center justify-between transition-colors cursor-grab active:cursor-grabbing"
                        >
                          <div className="flex items-center gap-[12px]">
                            <svg
                              viewBox="0 0 16 16"
                              className="w-[15px] h-[15px] text-[#8e9bb0] shrink-0"
                              fill="none"
                              aria-hidden="true"
                            >
                              <path
                                d="M2.5 6H13.5M2.5 10H13.5"
                                stroke="currentColor"
                                strokeWidth="1.6"
                                strokeLinecap="round"
                              />
                            </svg>
                            <span className="text-[14px] font-semibold text-white">
                              {HOME_WIDGET_LABELS[wId]}
                            </span>
                          </div>

                          <button
                            type="button"
                            role="switch"
                            aria-label={`Toggle ${HOME_WIDGET_LABELS[wId]}`}
                            aria-checked={enabled}
                            onClick={(e) => {
                              e.stopPropagation();
                              setVisibleWidgets((prev) => ({ ...prev, [wId]: !prev[wId] }));
                            }}
                            className={`w-[44px] h-[24px] rounded-full p-[2px] transition-colors cursor-pointer shrink-0 ${
                              enabled ? 'bg-[#28b978]' : 'bg-[#2a3449]'
                            }`}
                          >
                            <span
                              className={`block w-[20px] h-[20px] rounded-full bg-white shadow transition-transform ${
                                enabled ? 'translate-x-[20px]' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </>
      )}

      {/* Pure White Global XM Toast Notification Card (Exact match to live step_110_shot_1.png & step_118_shot_1.png) */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-[20px] right-[20px] z-[95] w-[356px] max-w-[calc(100vw-32px)] rounded-[16px] bg-white shadow-2xl px-[18px] py-[16px] flex items-start gap-[14px] text-[13.5px] font-normal text-[#0f172a]"
        >
          <span className="w-[32px] h-[32px] rounded-[8px] border border-[#e2e8f0] bg-white text-[#17b26a] flex items-center justify-center shrink-0 mt-[1px]">
            <svg viewBox="0 0 16 16" className="w-[14px] h-[14px]" fill="none">
              <path
                d="M3.5 8.5L6.5 11.5L12.5 5"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="flex-1 leading-[20px] pr-[4px]">
            {renderFormattedToastText(toastMessage)}
          </span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={dismissToast}
            className="w-[20px] h-[20px] flex items-center justify-center text-[#334155] hover:text-[#0f172a] transition-colors shrink-0 cursor-pointer"
          >
            <svg viewBox="0 0 16 16" className="w-[13px] h-[13px]" fill="none">
              <path
                d="M3.5 3.5L12.5 12.5M12.5 3.5L3.5 12.5"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      )}

      {/* Interactive Modal / Bottom Sheet */}
      <DashboardModal
        modal={modal}
        liveAccount={selectedAccount}
        onClose={() => setModal(null)}
        onUpdateDemoBalance={(val) => {
          updateDemoBalance(val);
        }}
        onUpdateLeverage={(accId, nextLev) => {
          updateAccountLeverage(accId, nextLev);
        }}
        onOpenFundingView={(view) => openFundingDrawer(view)}
      />
    </div>
  );
};

export function App() {
  const [modal, setModal] = useState<ModalState>(null);

  const handleOpenSupport = useCallback(() => {
    setModal({
      type: 'info',
      title: 'XM LiveChat Support',
      subtitle:
        '24/7 multilingual client support launcher (matches <livechat-widget> on my.xm.com). Our specialists are ready to help with trading, deposits, and verification.',
    });
  }, []);

  return (
    <LiveMarketFeedProvider>
      <AppStateProvider onOpenSupport={handleOpenSupport}>
        <AppShellContent modal={modal} setModal={setModal} />
      </AppStateProvider>
    </LiveMarketFeedProvider>
  );
}

export default App;
