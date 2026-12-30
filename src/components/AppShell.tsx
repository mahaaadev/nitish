import React, { useEffect, useRef, useState } from 'react';
import { useAppState } from '../context/AppStateContext';
import type { TradingAccount } from '../data/dashboardData';
import type { LeftDrawerId, PageId, RightDrawerId } from '../types/navigation';
import {
  XmLogoIcon,
  NavHomeIcon,
  NavMarketsIcon,
  NavTradeIcon,
  NavPortfolioIcon,
  NavCopyTradingIcon,
  NavCompetitionsIcon,
  NavMoreIcon,
  NavSupportIcon,
  HeaderBellIcon,
  HeaderWalletIcon,
  HeaderProfileIcon,
  ChevronDown16Icon,
  Plus24Icon,
  SlidersIcon,
  XClose24Icon,
} from './Icons';

export type RailTabId =
  | 'home'
  | 'markets'
  | 'portfolio'
  | 'copy-trading'
  | 'competitions'
  | 'more';

export type MobileTabId = 'home' | 'markets' | 'trade' | 'portfolio' | 'more';

interface SidebarRailProps {
  activePage: PageId;
  leftDrawer: LeftDrawerId;
  onSelectTab: (tab: RailTabId) => void;
  onOpenSupport: () => void;
  hasOpenPositions?: boolean;
}

export const SidebarRail: React.FC<SidebarRailProps> = ({
  activePage,
  leftDrawer,
  onSelectTab,
  onOpenSupport,
  hasOpenPositions,
}) => {
  const { positions, pendingOrders } = useAppState();
  const showPortfolioDot =
    (hasOpenPositions ?? positions.length > 0) || pendingOrders.length > 0;

  // Determine active rail icon: left drawer ('more'/'news') or 'traders-club' highlights 'more'
  const effectiveActive: RailTabId =
    leftDrawer === 'more' || leftDrawer === 'news'
      ? 'more'
      : activePage === 'traders-club'
        ? 'more'
        : activePage;

  const desktopTabs: {
    id: RailTabId;
    label: string;
    icon: (active: boolean) => React.ReactNode;
  }[] = [
    { id: 'home', label: 'Home', icon: (a) => <NavHomeIcon active={a} /> },
    { id: 'markets', label: 'Markets', icon: (a) => <NavMarketsIcon active={a} /> },
    {
      id: 'portfolio',
      label: 'Portfolio',
      icon: (a) => <NavPortfolioIcon active={a} hasDot={showPortfolioDot} />,
    },
    { id: 'copy-trading', label: 'Copy Trading', icon: (a) => <NavCopyTradingIcon active={a} /> },
    { id: 'competitions', label: 'Competitions', icon: (a) => <NavCompetitionsIcon active={a} /> },
    { id: 'more', label: 'More', icon: (a) => <NavMoreIcon active={a} /> },
  ];

  return (
    <aside
      aria-label="Primary Sidebar Navigation"
      className="hidden desktop:flex w-[81px] h-full shrink-0 bg-[#0f172a] border-r border-[#253048] flex-col items-center relative z-30 select-none"
    >
      {/* Top XM Logo — x=16, y=20 (48x28) */}
      <button
        type="button"
        onClick={() => onSelectTab('home')}
        aria-label="XM Home"
        className="mt-[20px] mb-[37px] w-[48px] h-[28px] flex items-center justify-center text-white hover:opacity-90 transition-opacity focus:outline-none cursor-pointer shrink-0"
      >
        <XmLogoIcon className="w-[48px] h-[28px] block" />
      </button>

      {/* 6 Primary Tabs: 40x40 each at 64px vertical pitch */}
      <nav role="tablist" className="flex flex-col items-center gap-[24px]">
        {desktopTabs.map((tab) => {
          const isActive = effectiveActive === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-label={tab.label}
              aria-selected={isActive}
              title={tab.label}
              onClick={() => onSelectTab(tab.id)}
              className={`group relative w-[40px] h-[40px] rounded-full flex items-center justify-center transition-colors focus:outline-none cursor-pointer hover:bg-white/[0.04] ${
                isActive ? 'text-[#45cb76]' : 'text-[#94a3b8] hover:text-white'
              }`}
            >
              {tab.icon(isActive)}
              <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-[56px] whitespace-nowrap rounded-[8px] bg-white px-[10px] py-[6px] text-[12px] font-semibold text-[#0f172a] shadow-xl z-50">
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Support Button — 40x40 at bottom 30.5px */}
      <div className="mt-auto mb-[30.5px]">
        <button
          type="button"
          aria-label="Support"
          title="LiveChat Support"
          onClick={onOpenSupport}
          className="group relative w-[40px] h-[40px] rounded-full bg-[#94a3b8]/[0.12] hover:bg-[#94a3b8]/[0.2] flex items-center justify-center transition-colors focus:outline-none cursor-pointer"
        >
          <NavSupportIcon />
          <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-[56px] whitespace-nowrap rounded-[8px] bg-white px-[10px] py-[6px] text-[12px] font-semibold text-[#0f172a] shadow-xl z-50">
            Support
          </span>
        </button>
      </div>
    </aside>
  );
};

interface HeaderAccountPillProps {
  accounts: TradingAccount[];
  selectedAccount: TradingAccount;
  onSelectAccount: (id: string) => void;
  masked?: boolean;
  onManageAccount?: () => void;
  onCreateAccount?: () => void;
  onCopyAccountId?: (id: string) => void;
}

export const HeaderAccountPill: React.FC<HeaderAccountPillProps> = ({
  accounts,
  selectedAccount,
  onSelectAccount,
  masked = false,
  onManageAccount,
  onCreateAccount,
  onCopyAccountId,
}) => {
  const [open, setOpen] = useState(false);
  const [switchModalOpen, setSwitchModalOpen] = useState(false);
  const pillRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (pillRef.current && !pillRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setSwitchModalOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const isDemo = selectedAccount.accountType === 'Demo';
  const platformTrim = selectedAccount.platform.trim();
  const labelTrim = selectedAccount.fullLabel.trim();
  const platformBadgeLabel = !platformTrim
    ? labelTrim
    : platformTrim.toLowerCase().includes(labelTrim.toLowerCase()) || /\s/.test(platformTrim)
      ? platformTrim
      : labelTrim.toLowerCase().startsWith(platformTrim.toLowerCase())
        ? labelTrim
        : `${platformTrim} ${labelTrim}`;
  const formattedMarginLevel =
    selectedAccount.marginLevel &&
    selectedAccount.marginLevel.endsWith('%') &&
    !selectedAccount.marginLevel.endsWith(' %')
      ? `${selectedAccount.marginLevel.slice(0, -1)} %`
      : selectedAccount.marginLevel;

  const summaryRows: { label: string; value: string; valueClass?: string }[] = [
    {
      label: 'Equity',
      value: `${selectedAccount.equityInt}${selectedAccount.equityDec}`,
    },
    {
      label: 'Unrealized P/L',
      value: selectedAccount.unrealizedPnl,
      valueClass:
        selectedAccount.pnlState === 'zero'
          ? 'text-white'
          : selectedAccount.pnlPositive
            ? 'text-[#47cd89]'
            : 'text-[#f04438]',
    },
    { label: 'Balance', value: selectedAccount.balance },
    { label: 'Margin', value: selectedAccount.margin },
    { label: 'Free Margin', value: selectedAccount.freeMargin },
    { label: 'Margin Level', value: formattedMarginLevel },
    { label: 'Credit', value: selectedAccount.credit },
    { label: 'Leverage', value: selectedAccount.leverage },
  ];

  return (
    <>
      <div ref={pillRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label="Switch trading account"
          aria-expanded={open}
          className="h-[38px] rounded-full bg-[#1e263a] hover:bg-[#263048] pl-[8px] pr-[10px] inline-flex items-center gap-[7px] transition-colors cursor-pointer"
        >
          <span
            className={`h-[20px] px-[7px] rounded-[5px] text-[12px] font-semibold leading-none inline-flex items-center ${
              isDemo ? 'bg-[#4e1d09] text-[#f79009]' : 'bg-[#103727] text-[#47cd89]'
            }`}
          >
            {selectedAccount.accountType}
          </span>
          <span className="text-[14px] font-semibold leading-[20px] text-white tabular-nums">
            {masked ? '••••••' : `${selectedAccount.equityInt}${selectedAccount.equityDec}`}
          </span>
          {selectedAccount.pnlState !== 'zero' && (
            <span
              className={`text-[12px] font-semibold leading-[16px] tabular-nums ${
                selectedAccount.pnlPositive ? 'text-[#47cd89]' : 'text-[#f97066]'
              }`}
            >
              {masked ? '••••' : selectedAccount.pnlDisplay}
            </span>
          )}
          <ChevronDown16Icon
            className={`w-[15px] h-[15px] text-[#e2e8f0] transition-transform ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>

        {/* Exact Live XM Account Summary Popover (matches step_18_shot_2.png & step_112_shot_1.png) */}
        {open && (
          <div
            role="dialog"
            aria-label="Account Summary"
            className="absolute left-0 top-[46px] w-[356px] rounded-[16px] bg-[#262f43] p-[24px] shadow-2xl z-50"
          >
            <div className="flex justify-end">
              <button
                type="button"
                aria-label="Close Account Summary"
                onClick={() => setOpen(false)}
                className="w-[24px] h-[24px] rounded-full flex items-center justify-center text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
              >
                <XClose24Icon className="w-[20px] h-[20px]" />
              </button>
            </div>

            <div className="mt-[4px] flex items-center gap-[8px] flex-wrap">
              <span
                className={`px-[8px] py-[2px] rounded-[6px] text-[12px] leading-[16px] font-medium border bg-transparent ${
                  isDemo
                    ? 'border-[#e68a2e] text-[#f59e0b]'
                    : 'border-[#17b26a] text-[#17b26a]'
                }`}
              >
                {selectedAccount.accountType}
              </span>
              <span className="px-[8px] py-[2px] rounded-[6px] text-[12px] leading-[16px] font-medium border border-[#94a3b8]/60 bg-transparent text-[#cbd5e1]">
                {platformBadgeLabel}
              </span>
            </div>

            <div className="mt-[10px] text-[16px] font-bold leading-[22px] text-white">
              {selectedAccount.fullLabel}
            </div>

            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(selectedAccount.id).catch(() => {});
                onCopyAccountId?.(selectedAccount.id);
              }}
              className="mt-[6px] inline-flex items-center gap-[6px] text-[13px] leading-[18px] text-[#8e9bb0] hover:text-white transition-colors cursor-pointer"
            >
              <span className="tabular-nums">#{selectedAccount.id}</span>
              <svg viewBox="0 0 16 16" className="w-[14px] h-[14px]" fill="none">
                <rect
                  x="5.5"
                  y="5.5"
                  width="8"
                  height="8"
                  rx="1.6"
                  stroke="currentColor"
                  strokeWidth="1.35"
                />
                <path
                  d="M3.5 10.5H3C2.44772 10.5 2 10.0523 2 9.5V3C2 2.44772 2.44772 2 3 2H9.5C10.0523 2 10.5 2.44772 10.5 3V3.5"
                  stroke="currentColor"
                  strokeWidth="1.35"
                  strokeLinecap="round"
                />
              </svg>
            </button>

            <div className="h-[1px] bg-white/[0.08] my-[16px]" />

            <div className="flex flex-col gap-[8px]">
              {summaryRows.map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between text-[13.5px] leading-[20px]"
                >
                  <span className="text-[#8e9bb0] font-normal">{row.label}</span>
                  <span className={`font-semibold tabular-nums ${row.valueClass ?? 'text-white'}`}>
                    {masked ? '••••••' : row.value}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-[20px] flex flex-col gap-[10px]">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onManageAccount?.();
                }}
                className="w-full h-[42px] rounded-[10px] bg-white hover:bg-[#f1f5f9] text-[#0f172a] text-[14px] font-semibold flex items-center justify-center gap-[8px] transition-colors cursor-pointer"
              >
                <SlidersIcon className="w-[18px] h-[18px]" />
                <span>Manage</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setSwitchModalOpen(true);
                }}
                className="w-full h-[42px] rounded-[10px] border border-[#64758b]/60 hover:bg-white/[0.06] bg-transparent text-white text-[14px] font-semibold flex items-center justify-center gap-[8px] transition-colors cursor-pointer"
              >
                <svg viewBox="0 0 18 18" className="w-[16px] h-[16px]" fill="none">
                  <path
                    d="M3.5 6.5H14.5M14.5 6.5L11.8 3.8M14.5 6.5L11.8 9.2M14.5 11.5H3.5M3.5 11.5L6.2 8.8M3.5 11.5L6.2 14.2"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>Switch Account</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onCreateAccount?.();
                }}
                className="mt-[2px] w-full h-[28px] text-[#2e90fa] hover:text-[#53b1fd] text-[13.5px] font-semibold text-center transition-colors cursor-pointer"
              >
                Create New Account
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Centered Select Account Modal (matches live step_8_shot_2.png) */}
      {switchModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Select Account"
          onClick={() => setSwitchModalOpen(false)}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[480px] rounded-[24px] bg-[#20293d] p-[24px] shadow-2xl"
          >
            <h2 className="text-center text-[16px] font-semibold leading-[24px] text-white mb-[18px]">
              Select Account
            </h2>

            <div className="flex flex-col gap-[8px] max-h-[360px] overflow-y-auto xm-scroll-container">
              {accounts.map((acc) => {
                const active = acc.id === selectedAccount.id;
                const accIsReal = acc.accountType === 'Real';
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      onSelectAccount(acc.id);
                      setSwitchModalOpen(false);
                    }}
                    className={`w-full rounded-[14px] p-[16px] flex items-center justify-between text-left transition-colors cursor-pointer ${
                      active ? 'bg-[#2c364c]' : 'bg-transparent hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="min-w-0 pr-3">
                      <div className="text-[14px] font-medium leading-[20px] text-white">
                        {acc.fullLabel}
                      </div>
                      <div className="text-[18px] font-bold leading-[24px] text-white mt-[4px] tabular-nums">
                        {masked ? '••••••' : `${acc.equityInt}${acc.equityDec}`}
                      </div>
                      <div className="text-[12px] leading-[16px] text-[#8e9bb0] mt-[6px] tabular-nums">
                        #{acc.id}, {acc.accountSubtitle}
                      </div>
                    </div>

                    <div className="flex items-center gap-[6px] shrink-0 flex-wrap justify-end">
                      <span
                        className={`px-[8px] py-[2px] rounded-[6px] text-[12px] leading-[16px] font-medium border bg-transparent ${
                          accIsReal
                            ? 'border-[#17b26a] text-[#17b26a]'
                            : 'border-[#e68a2e] text-[#f59e0b]'
                        }`}
                      >
                        {acc.accountType}
                      </span>
                      {acc.roleBadge && (
                        <span className="px-[8px] py-[2px] rounded-[6px] text-[11.5px] font-semibold bg-[#542228] text-[#f97066]">
                          {acc.roleBadge}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setSwitchModalOpen(false);
                onCreateAccount?.();
              }}
              className="mt-[18px] w-full h-[46px] rounded-[10px] bg-[#0b7eff] hover:bg-[#258bff] text-white text-[14px] font-semibold flex items-center justify-center gap-[8px] transition-colors cursor-pointer"
            >
              <Plus24Icon className="w-[18px] h-[18px]" />
              <span>Create New Account</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};

interface TopHeaderProps {
  pageTitle: string;
  activePage: PageId;
  rightDrawer: RightDrawerId;
  unreadCount?: number;
  accounts: TradingAccount[];
  selectedAccount: TradingAccount;
  onSelectAccount: (id: string) => void;
  masked?: boolean;
  onInvestorAccountClick?: () => void;
  onManageAccount?: () => void;
  onCreateAccount?: () => void;
  onCopyAccountId?: (id: string) => void;
  onHeaderAction: (action: 'notifications' | 'funding' | 'profile') => void;
  mobileOnly?: boolean;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  pageTitle,
  activePage,
  rightDrawer: _rightDrawer,
  unreadCount = 0,
  accounts,
  selectedAccount,
  onSelectAccount,
  masked = false,
  onInvestorAccountClick,
  onManageAccount,
  onCreateAccount,
  onCopyAccountId,
  onHeaderAction,
  mobileOnly = false,
}) => {
  const showDesktopBottomBorder =
    activePage === 'home' ||
    activePage === 'copy-trading' ||
    activePage === 'competitions' ||
    activePage === 'traders-club';

  return (
    <header
      className={`${
        mobileOnly ? 'flex desktop:hidden' : 'flex'
      } w-full h-[56px] desktop:h-[65px] shrink-0 bg-[#0f172a] ${
        showDesktopBottomBorder ? 'desktop:border-b desktop:border-[#253048]' : ''
      } items-center justify-between px-[16px] desktop:pl-[24px] desktop:pr-[12px] relative z-20`}
    >
      {/* Mobile Title (hidden on desktop >= 1025px; omitted on Home matching my.xm.com/member) */}
      {activePage !== 'home' ? (
        <h1 className="desktop:hidden text-[20px] leading-[24px] font-semibold tracking-[-0.01em] text-white truncate pr-3">
          {pageTitle}
        </h1>
      ) : (
        <div className="desktop:hidden" />
      )}

      {/* Context-Sensitive Desktop Left Header Slot */}
      <div className="hidden desktop:flex items-center">
        {activePage === 'copy-trading' && (
          <button
            type="button"
            onClick={onInvestorAccountClick}
            className="h-[32px] px-[12px] rounded-[8px] border border-[#b9c9df]/[0.4] hover:bg-white/[0.06] bg-transparent text-white text-[12px] leading-[18px] font-semibold inline-flex items-center gap-[4px] transition-colors cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-[16px] h-[16px] shrink-0 block" fill="none">
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M12 4C12.5523 4 13 4.44772 13 5V11H19C19.5523 11 20 11.4477 20 12C20 12.5523 19.5523 13 19 13H13V19C13 19.5523 12.5523 20 12 20C11.4477 20 11 19.5523 11 19V13H5C4.44772 13 4 12.5523 4 12C4 11.4477 4.44772 11 5 11H11V5C11 4.44772 11.4477 4 12 4Z"
                fill="currentColor"
              />
            </svg>
            <span>Investor Account</span>
          </button>
        )}

        {activePage === 'traders-club' && (
          <HeaderAccountPill
            accounts={accounts}
            selectedAccount={selectedAccount}
            onSelectAccount={onSelectAccount}
            masked={masked}
            onManageAccount={onManageAccount}
            onCreateAccount={onCreateAccount}
            onCopyAccountId={onCopyAccountId}
          />
        )}
      </div>

      {/* Right-aligned 3 header icon buttons: 24x24 button boxes with 24px desktop gap & 30x30 verbatim SVGs matching live xm-header-buttons */}
      <div className="flex items-center gap-[16px] desktop:gap-[24px] text-[#94a3b8] shrink-0">
        <button
          type="button"
          id="notifications-button"
          aria-label="Notifications"
          data-has-unread-notifications={unreadCount > 0 ? 'true' : 'false'}
          onClick={() => onHeaderAction('notifications')}
          className="group relative w-[24px] h-[24px] p-0 rounded-[6px] bg-transparent text-[#94a3b8] hover:text-white active:text-[#94a3b8] flex items-center justify-center transition-colors cursor-pointer"
        >
          <HeaderBellIcon />
          {unreadCount > 0 && (
            <span
              data-testid="unread-notifications-dot"
              aria-hidden="true"
              className="absolute -top-[1px] -right-[1px] w-[8px] h-[8px] rounded-full bg-[#f04438] ring-2 ring-[#0f172a]"
            />
          )}
        </button>
        <button
          type="button"
          data-appcues-id="funding-button"
          aria-label="Funding"
          onClick={() => onHeaderAction('funding')}
          className="group relative w-[24px] h-[24px] p-0 rounded-[6px] bg-transparent text-[#94a3b8] hover:text-white active:text-[#94a3b8] flex items-center justify-center transition-colors cursor-pointer"
        >
          <HeaderWalletIcon />
        </button>
        <button
          type="button"
          aria-label="Profile"
          onClick={() => onHeaderAction('profile')}
          className="group relative w-[24px] h-[24px] p-0 rounded-[6px] bg-transparent text-[#94a3b8] hover:text-white active:text-[#94a3b8] flex items-center justify-center transition-colors cursor-pointer"
        >
          <HeaderProfileIcon />
        </button>
      </div>
    </header>
  );
};

interface MobileBottomNavProps {
  activePage: PageId;
  leftDrawer: LeftDrawerId;
  onSelectTab: (tab: MobileTabId) => void;
  hasOpenPositions?: boolean;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activePage,
  leftDrawer,
  onSelectTab,
  hasOpenPositions,
}) => {
  const { positions, pendingOrders } = useAppState();
  const showPortfolioDot =
    (hasOpenPositions ?? positions.length > 0) || pendingOrders.length > 0;

  const currentActive: MobileTabId =
    leftDrawer === 'more' || leftDrawer === 'news'
      ? 'more'
      : activePage === 'home' || activePage === 'markets' || activePage === 'portfolio'
        ? activePage
        : 'more';

  const mobileTabs: {
    id: MobileTabId;
    label: string;
    icon: (active: boolean) => React.ReactNode;
  }[] = [
    { id: 'home', label: 'Home', icon: (a) => <NavHomeIcon active={a} /> },
    { id: 'markets', label: 'Markets', icon: (a) => <NavMarketsIcon active={a} /> },
    { id: 'trade', label: 'Trade', icon: (a) => <NavTradeIcon active={a} /> },
    {
      id: 'portfolio',
      label: 'Portfolio',
      icon: (a) => <NavPortfolioIcon active={a} hasDot={showPortfolioDot} />,
    },
    { id: 'more', label: 'More', icon: (a) => <NavMoreIcon active={a} /> },
  ];

  return (
    <nav
      role="tablist"
      aria-label="Mobile Bottom Navigation"
      className="desktop:hidden w-full h-[65px] shrink-0 bg-[#0f172a] border-t border-[#253048] grid grid-cols-5 items-center z-30 select-none"
    >
      {mobileTabs.map((tab) => {
        const isActive = currentActive === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            aria-label={tab.label}
            aria-current={isActive ? 'page' : undefined}
            onClick={() => onSelectTab(tab.id)}
            className={`flex flex-col items-center justify-center gap-[2px] h-full focus:outline-none cursor-pointer ${
              isActive ? 'text-[#45cb76]' : 'text-[#8e9bb0]'
            }`}
          >
            <div className="scale-[0.86]">{tab.icon(isActive)}</div>
            <span
              className={`text-[11px] leading-[14px] font-medium ${
                isActive ? 'text-white' : 'text-[#8e9bb0]'
              }`}
            >
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
