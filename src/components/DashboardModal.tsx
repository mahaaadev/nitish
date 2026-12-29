import React, { useEffect, useState } from 'react';
import type { NewsStory, MarketInstrumentCard, TradingAccount } from '../data/dashboardData';
import { XM_LEVERAGE_OPTIONS } from '../utils/accountMath';
import { useAppState } from '../context/AppStateContext';
import {
  ChevronDown16Icon,
  ChevronRight24Icon,
  InstrumentIcon,
  Plus24Icon,
  SetBalanceIcon,
  UsFlagCircle,
  XClose24Icon,
} from './Icons';

export type ModalState =
  | null
  | { type: 'ai-summary'; story: NewsStory }
  | { type: 'instrument'; item: MarketInstrumentCard }
  | { type: 'manage'; account: TradingAccount }
  | { type: 'set-balance'; account: TradingAccount }
  | { type: 'info'; title: string; subtitle: string; badge?: string };

interface DashboardModalProps {
  modal: ModalState;
  liveAccount?: TradingAccount;
  onClose: () => void;
  onUpdateDemoBalance?: (newBalance: number) => void;
  onUpdateLeverage?: (accountId: string, newLeverage: string) => void;
  onOpenFundingView?: (view: 'methods' | 'withdraw' | 'transfer' | 'history') => void;
}

type ManageSubView =
  | 'root'
  | 'set-balance'
  | 'login-details'
  | 'change-password'
  | 'change-leverage'
  | 'change-name'
  | 'read-only-password'
  | 'close-account';

const parseMoney = (raw: string): string => {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? String(Math.round(num)) : '1000';
};

const formatCommaDigits = (digitsOnly: string): string => {
  const clean = digitsOnly.replace(/[^0-9]/g, '');
  if (!clean) return '';
  const num = Number(clean);
  if (!Number.isFinite(num)) return clean;
  return num.toLocaleString('en-US');
};

const DrawerBack24Svg: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block shrink-0" fill="none">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12.7071 4.29289C13.0976 4.68342 13.0976 5.31658 12.7071 5.70711L7.41421 11H19C19.5523 11 20 11.4477 20 12C20 12.5523 19.5523 13 19 13H7.41421L12.7071 18.2929C13.0976 18.6834 13.0976 19.3166 12.7071 19.7071C12.3166 20.0976 11.6834 20.0976 11.2929 19.7071L4.29289 12.7071C3.90237 12.3166 3.90237 11.6834 4.29289 11.2929L11.2929 4.29289C11.6834 3.90237 12.3166 3.90237 12.7071 4.29289Z"
      fill="currentColor"
    />
  </svg>
);

const EurFlagCircle20: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" className="rounded-full block shrink-0" fill="none">
    <circle cx="12" cy="12" r="12" fill="#003399" />
    {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
      const rad = (deg * Math.PI) / 180;
      const cx = 12 + 7 * Math.cos(rad);
      const cy = 12 + 7 * Math.sin(rad);
      return <circle key={deg} cx={cx} cy={cy} r="1.15" fill="#FFCC00" />;
    })}
  </svg>
);

export const DashboardModal: React.FC<DashboardModalProps> = ({
  modal,
  liveAccount,
  onClose,
  onUpdateDemoBalance,
  onUpdateLeverage,
  onOpenFundingView,
}) => {
  const {
    accounts,
    selectedAccount,
    setSelectedAccountId,
    setRightDrawer,
    openFundingDrawer,
    updateDemoBalance,
    updateAccountLeverage,
    showToast,
  } = useAppState();

  const [manageSubView, setManageSubView] = useState<ManageSubView>('root');
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [balanceRaw, setBalanceRaw] = useState('1000');
  const [draftLeverage, setDraftLeverage] = useState('1000:1');
  const [customAccNames, setCustomAccNames] = useState<Record<string, string>>({});
  const [draftAccName, setDraftAccName] = useState('');
  const [draftPassword, setDraftPassword] = useState('');

  const activeAcc =
    modal && (modal.type === 'manage' || modal.type === 'set-balance')
      ? accounts.find((a) => a.id === selectedAccount.id) ??
        (liveAccount && liveAccount.id === modal.account.id ? liveAccount : modal.account)
      : selectedAccount;

  useEffect(() => {
    setManageSubView('root');
    setSwitcherOpen(false);
    setDraftPassword('');
    if (modal?.type === 'set-balance') {
      setBalanceRaw(parseMoney(modal.account.balance));
    } else if (modal?.type === 'manage') {
      const target = liveAccount ?? modal.account;
      setDraftLeverage(target.leverage);
      setBalanceRaw(parseMoney(target.balance));
      setDraftAccName(customAccNames[target.id] ?? target.fullLabel);
    }
  }, [modal]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setDraftLeverage(activeAcc.leverage);
    setDraftAccName(customAccNames[activeAcc.id] ?? activeAcc.fullLabel);
  }, [activeAcc.id, activeAcc.leverage, customAccNames, activeAcc.fullLabel]);

  useEffect(() => {
    if (!modal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (switcherOpen) setSwitcherOpen(false);
        else if (manageSubView !== 'root') setManageSubView('root');
        else onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modal, manageSubView, switcherOpen, onClose]);

  if (!modal) return null;

  const displayFullLabel = customAccNames[activeAcc.id] ?? activeAcc.fullLabel;

  const formatMarginLevel = (raw: string): string => {
    if (!raw || raw === '-' || raw === '—') return '-';
    const trimmed = raw.trim();
    if (trimmed.endsWith('%') && !trimmed.endsWith(' %')) {
      return `${trimmed.slice(0, -1)} %`;
    }
    return trimmed;
  };

  const submitBalance = (fromManageSubView: boolean) => {
    const val = Number(balanceRaw.replace(/[^0-9.]/g, ''));
    if (Number.isFinite(val) && val > 0) {
      if (onUpdateDemoBalance) {
        onUpdateDemoBalance(val);
      } else {
        updateDemoBalance(val);
      }
      showToast(
        `Demo balance updated to $${val.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      );
    }
    if (fromManageSubView) {
      setManageSubView('root');
    } else {
      onClose();
    }
  };

  const triggerFunding = (view: 'methods' | 'withdraw' | 'transfer' | 'history') => {
    onClose();
    if (onOpenFundingView) {
      onOpenFundingView(view);
    } else {
      openFundingDrawer(view);
    }
  };

  /* ========================================================================
     1. RIGHT 375px SLIDE-OVER DRAWER: MANAGE (Demo & Real) + SET BALANCE
     Matches step_6_shot_1.png, step_11_shot_2.png, step_110_shot_1.png 1:1
     ======================================================================== */
  if (modal.type === 'manage' || modal.type === 'set-balance') {
    const showingSetBalance =
      modal.type === 'set-balance' ||
      (modal.type === 'manage' && manageSubView === 'set-balance');
    const isDemo = activeAcc.accountType === 'Demo';
    const isShares = /\bShares\b/i.test(activeAcc.platform);

    const renderSetBalanceBody = (fromManage: boolean) => (
      <>
        <div className="h-[58px] pl-[27px] pr-[24px] py-[13px] flex items-center justify-between shrink-0">
          {fromManage ? (
            <button
              type="button"
              aria-label="Back to Manage"
              onClick={() => setManageSubView('root')}
              className="w-[24px] h-[24px] rounded-[6px] text-white hover:text-[#cbd5e1] flex items-center justify-center transition-colors cursor-pointer"
            >
              <DrawerBack24Svg />
            </button>
          ) : (
            <span className="w-[24px] h-[24px] shrink-0" />
          )}

          <button
            type="button"
            aria-label="Close Set Balance drawer"
            onClick={onClose}
            className="w-[24px] h-[24px] rounded-[6px] text-[#cbd5e1] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <XClose24Icon className="w-[24px] h-[24px]" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto xm-scroll-container px-[23px] pb-[28px]">
          <h2 className="text-[20px] leading-[28px] font-bold text-white m-0">Set Balance</h2>

          <div className="mt-[22px] text-[15px] leading-[22px] font-bold text-white">
            {displayFullLabel} ({activeAcc.id})
          </div>

          <p className="mt-[8px] mb-0 text-[13.5px] leading-[20px] text-[#94a3b8]">
            Manually set the desired amount for your Demo account.
          </p>

          <label className="mt-[20px] w-full h-[50px] rounded-[10px] border border-[#334155] focus-within:border-[#2e90fa] bg-[#0f172a] px-[14px] flex flex-col justify-center cursor-text transition-colors">
            <span className="text-[11px] leading-[15px] text-[#64758b]">
              Balance ({activeAcc.currency})
            </span>
            <input
              type="text"
              inputMode="numeric"
              value={formatCommaDigits(balanceRaw)}
              onChange={(e) => setBalanceRaw(e.target.value.replace(/[^0-9]/g, ''))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  submitBalance(fromManage);
                }
              }}
              aria-label={`Balance (${activeAcc.currency})`}
              className="w-full bg-transparent border-0 outline-none text-[15px] leading-[20px] font-medium text-white tabular-nums mt-[1px]"
            />
          </label>

          <button
            type="button"
            disabled={!balanceRaw || Number(balanceRaw) <= 0}
            onClick={() => submitBalance(fromManage)}
            className={`mt-[20px] w-full h-[48px] rounded-[10px] text-[15px] font-semibold transition-colors ${
              balanceRaw && Number(balanceRaw) > 0
                ? 'bg-[#0b7eff] hover:bg-[#1f8bff] text-white cursor-pointer'
                : 'bg-[#182135] border border-[#253048] text-[#64758b] cursor-not-allowed'
            }`}
          >
            Set Balance
          </button>
        </div>
      </>
    );

    const menuRows = [
      {
        id: 'login-details' as const,
        label: 'MetaTrader Login Details',
        rightBadge: null,
        icon: (
          <svg viewBox="0 0 20 20" className="w-[18px] h-[18px] block shrink-0" fill="none">
            <rect
              x="2.5"
              y="3.333"
              width="15"
              height="13.333"
              rx="2.5"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <path
              d="M5.5 12.2L8.3 9.4L10.8 11.6L14.5 7.8"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ),
        onClick: () => setManageSubView('login-details'),
      },
      {
        id: 'change-password' as const,
        label: 'Change MetaTrader Password',
        rightBadge: null,
        icon: (
          <svg viewBox="0 0 20 20" className="w-[18px] h-[18px] block shrink-0" fill="none">
            <rect
              x="4.167"
              y="9.167"
              width="11.667"
              height="8.333"
              rx="2"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <path
              d="M6.667 9.167V5.833C6.667 3.992 8.159 2.5 10 2.5C11.841 2.5 13.333 3.992 13.333 5.833V9.167"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        ),
        onClick: () => setManageSubView('change-password'),
      },
      {
        id: 'change-leverage' as const,
        label: 'Change Leverage',
        rightBadge: activeAcc.leverage,
        icon: (
          <svg viewBox="0 0 20 20" className="w-[18px] h-[18px] block shrink-0" fill="none">
            <path
              d="M10 3.333V16.667M4.167 6.25H15.833M6.667 16.667H13.333"
              stroke="currentColor"
              strokeWidth="1.55"
              strokeLinecap="round"
            />
            <path
              d="M4.5 6.25L2.5 10.833C2.5 12 3.4 12.917 4.5 12.917C5.6 12.917 6.5 12 6.5 10.833L4.5 6.25ZM15.5 6.25L13.5 10.833C13.5 12 14.4 12.917 15.5 12.917C16.6 12.917 17.5 12 17.5 10.833L15.5 6.25Z"
              stroke="currentColor"
              strokeWidth="1.45"
              strokeLinejoin="round"
            />
          </svg>
        ),
        onClick: () => {
          if (isShares) {
            showToast('Leverage is fixed at 1:1 on Shares accounts');
          } else {
            setManageSubView('change-leverage');
          }
        },
      },
      {
        id: 'change-name' as const,
        label: 'Change Account Name',
        rightBadge: null,
        icon: (
          <svg viewBox="0 0 20 20" className="w-[18px] h-[18px] block shrink-0" fill="none">
            <circle cx="8.333" cy="6.667" r="2.917" stroke="currentColor" strokeWidth="1.6" />
            <path
              d="M3.333 15.833C3.333 13.532 5.2 11.667 7.5 11.667H9.167"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M14.583 11.25L16.667 13.333L13.333 16.667H11.25V14.583L14.583 11.25Z"
              stroke="currentColor"
              strokeWidth="1.45"
              strokeLinejoin="round"
            />
          </svg>
        ),
        onClick: () => setManageSubView('change-name'),
      },
      ...(!isDemo
        ? [
            {
              id: 'read-only-password' as const,
              label: 'Set Read-Only MetaTrader Password',
              rightBadge: null,
              icon: (
                <svg viewBox="0 0 20 20" className="w-[18px] h-[18px] block shrink-0" fill="none">
                  <circle cx="7.5" cy="10" r="3.333" stroke="currentColor" strokeWidth="1.6" />
                  <path
                    d="M10.833 10H17.5M15 10V12.5M17.5 10V12.5"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              ),
              onClick: () => setManageSubView('read-only-password'),
            },
            {
              id: 'view-tx-history' as const,
              label: 'View Transaction History',
              rightBadge: null,
              icon: (
                <svg viewBox="0 0 20 20" className="w-[18px] h-[18px] block shrink-0" fill="none">
                  <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.6" />
                  <path
                    d="M10 5.833V10L12.917 11.667"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ),
              onClick: () => triggerFunding('history'),
            },
            {
              id: 'close-account' as const,
              label: 'Close MetaTrader Account',
              rightBadge: null,
              icon: (
                <svg viewBox="0 0 20 20" className="w-[18px] h-[18px] block shrink-0" fill="none">
                  <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.6" />
                  <path
                    d="M7.5 7.5L12.5 12.5M12.5 7.5L7.5 12.5"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              ),
              onClick: () => setManageSubView('close-account'),
            },
          ]
        : []),
    ];

    return (
      <>
        <div
          aria-hidden="true"
          onClick={onClose}
          className="fixed inset-0 bg-black/45 z-50"
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label={showingSetBalance ? 'Set Balance' : 'Manage'}
          onClick={(e) => e.stopPropagation()}
          className="fixed top-0 right-0 bottom-0 w-full max-w-[375px] h-full bg-[#0f172a] border-l border-[#253048] flex flex-col z-[55] text-white shadow-[0_0_40px_rgba(0,0,0,0.6)]"
        >
          {showingSetBalance ? (
            renderSetBalanceBody(modal.type === 'manage')
          ) : manageSubView === 'root' ? (
            <>
              {/* Header: Manage + X */}
              <div className="h-[58px] pl-[23px] pr-[24px] flex items-center justify-between shrink-0">
                <h2 className="text-[18px] leading-[26px] font-bold text-white m-0">Manage</h2>
                <button
                  type="button"
                  aria-label="Close Manage drawer"
                  onClick={onClose}
                  className="w-[24px] h-[24px] flex items-center justify-center text-[#cbd5e1] hover:text-white transition-colors cursor-pointer"
                >
                  <XClose24Icon className="w-[24px] h-[24px]" />
                </button>
              </div>

              {/* Scrollable Manage Content */}
              <div className="flex-1 overflow-y-auto xm-scroll-container px-[23px] pt-[8px] pb-[84px] relative">
                {/* Account Switcher Pill */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setSwitcherOpen((o) => !o)}
                    className="max-w-full h-[36px] pl-[8px] pr-[12px] rounded-full bg-[#253048] hover:bg-[#2f3d5c] inline-flex items-center gap-[8px] transition-colors cursor-pointer"
                  >
                    {activeAcc.currency === 'EUR' ? (
                      <EurFlagCircle20 />
                    ) : (
                      <UsFlagCircle size={20} />
                    )}
                    <span className="text-[13.5px] leading-[20px] font-medium text-white truncate">
                      {displayFullLabel} #{activeAcc.id}
                    </span>
                    <ChevronDown16Icon
                      className={`w-[16px] h-[16px] text-[#cbd5e1] shrink-0 transition-transform ${
                        switcherOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {switcherOpen && (
                    <div className="absolute left-0 right-0 top-[42px] rounded-[12px] bg-[#1e2738] border border-[#334155] shadow-2xl py-[6px] z-30 max-h-[260px] overflow-y-auto xm-scroll-container">
                      {accounts.map((acc) => {
                        const isSel = acc.id === activeAcc.id;
                        return (
                          <button
                            key={acc.id}
                            type="button"
                            onClick={() => {
                              setSwitcherOpen(false);
                              if (acc.id !== activeAcc.id) {
                                setSelectedAccountId(acc.id);
                                setBalanceRaw(parseMoney(acc.balance));
                                showToast(
                                  `You have successfully switched to your #${acc.id} - ${acc.fullLabel} account`
                                );
                              }
                            }}
                            className={`w-full px-[14px] py-[10px] flex items-center justify-between gap-[10px] text-left transition-colors cursor-pointer ${
                              isSel ? 'bg-white/[0.08]' : 'hover:bg-white/[0.04]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-[13.5px] font-semibold text-white truncate">
                                {customAccNames[acc.id] ?? acc.fullLabel} #{acc.id}
                              </div>
                              <div className="text-[12px] text-[#94a3b8] tabular-nums mt-[1px]">
                                {acc.equityInt}
                                {acc.equityDec} · {acc.platform}
                              </div>
                            </div>
                            <span
                              className={`h-[20px] px-[7px] rounded-[5px] border text-[11px] font-medium inline-flex items-center shrink-0 ${
                                acc.accountType === 'Demo'
                                  ? 'border-[#e68a2e] text-[#fdb022]'
                                  : 'border-[#17b26a] text-[#47cd89]'
                              }`}
                            >
                              {acc.accountType}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Outline Badges Row: Demo/Real + MT5 Platform */}
                <div className="mt-[18px] flex items-center gap-[6px] flex-wrap">
                  <span
                    className={`h-[20px] px-[8px] rounded-[5px] border text-[11.5px] leading-[16px] font-medium inline-flex items-center ${
                      isDemo
                        ? 'border-[#e68a2e] text-[#fdb022]'
                        : 'border-[#17b26a] text-[#47cd89]'
                    }`}
                  >
                    {activeAcc.accountType}
                  </span>
                  <span className="h-[20px] px-[8px] rounded-[5px] border border-[#475569] text-[#94a3b8] text-[11.5px] leading-[16px] font-medium inline-flex items-center">
                    {activeAcc.platform}
                  </span>
                </div>

                {/* Account Name + #ID Copy Row */}
                <div className="mt-[10px] text-[18px] leading-[26px] font-bold text-white">
                  {displayFullLabel}
                </div>
                <div className="mt-[2px] flex items-center gap-[6px] text-[14px] leading-[20px] text-[#94a3b8] tabular-nums">
                  <span>#{activeAcc.id}</span>
                  <button
                    type="button"
                    aria-label="Copy account ID"
                    onClick={() => {
                      navigator.clipboard?.writeText(activeAcc.id).catch(() => {});
                      showToast(`Account ID #${activeAcc.id} copied`);
                    }}
                    className="text-[#94a3b8] hover:text-white transition-colors cursor-pointer"
                  >
                    <svg viewBox="0 0 16 16" className="w-[15px] h-[15px] block" fill="none">
                      <rect
                        x="5.333"
                        y="5.333"
                        width="8"
                        height="8"
                        rx="1.5"
                        stroke="currentColor"
                        strokeWidth="1.35"
                      />
                      <path
                        d="M3.333 10.667H2.667C2.114 10.667 1.667 10.219 1.667 9.667V3C1.667 2.448 2.114 2 2.667 2H9.333C9.886 2 10.333 2.448 10.333 3V3.667"
                        stroke="currentColor"
                        strokeWidth="1.35"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                </div>

                {/* 8 Clean Borderless Financial Rows (Equity .. Leverage) */}
                <div className="mt-[22px] flex flex-col gap-[10px] text-[13.5px] leading-[20px]">
                  <div className="flex items-center justify-between gap-[12px]">
                    <span className="text-[#94a3b8]">Equity</span>
                    <span className="text-[15px] leading-[22px] font-bold text-white tabular-nums">
                      {activeAcc.equityInt}
                      {activeAcc.equityDec}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-[12px]">
                    <span className="text-[#94a3b8]">Unrealized P/L</span>
                    <span
                      className={`font-medium tabular-nums ${
                        activeAcc.pnlState === 'negative'
                          ? 'text-[#f04438]'
                          : activeAcc.pnlState === 'positive'
                            ? 'text-[#17b26a]'
                            : 'text-[#e2e8f0]'
                      }`}
                    >
                      {activeAcc.unrealizedPnl}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-[12px]">
                    <span className="text-[#94a3b8]">Balance</span>
                    <span className="font-medium text-white tabular-nums">{activeAcc.balance}</span>
                  </div>
                  <div className="flex items-center justify-between gap-[12px]">
                    <span className="text-[#94a3b8]">Margin</span>
                    <span className="font-medium text-white tabular-nums">{activeAcc.margin}</span>
                  </div>
                  <div className="flex items-center justify-between gap-[12px]">
                    <span className="text-[#94a3b8]">Free Margin</span>
                    <span className="font-medium text-white tabular-nums">
                      {activeAcc.freeMargin}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-[12px]">
                    <span className="text-[#94a3b8]">Margin Level</span>
                    <span className="font-medium text-white tabular-nums">
                      {formatMarginLevel(activeAcc.marginLevel)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-[12px]">
                    <span className="text-[#94a3b8]">Credit</span>
                    <span className="font-medium text-white tabular-nums">{activeAcc.credit}</span>
                  </div>
                  <div className="flex items-center justify-between gap-[12px]">
                    <span className="text-[#94a3b8]">Leverage</span>
                    <span className="font-medium text-white tabular-nums">
                      {activeAcc.leverage}
                    </span>
                  </div>
                </div>

                {/* Action Section: Full-width White Set Balance Pill on Demo vs 3 Circular Action Icons on Real */}
                {isDemo ? (
                  <button
                    type="button"
                    onClick={() => {
                      setBalanceRaw(parseMoney(activeAcc.balance));
                      setManageSubView('set-balance');
                    }}
                    className="mt-[24px] w-full h-[44px] rounded-full bg-white hover:bg-[#f1f5f9] text-[#0f172a] text-[14px] font-semibold inline-flex items-center justify-center gap-[8px] transition-colors cursor-pointer"
                  >
                    <SetBalanceIcon />
                    <span>Set Balance</span>
                  </button>
                ) : (
                  <div className="mt-[24px] px-[8px] grid grid-cols-3 gap-[12px]">
                    {(
                      [
                        {
                          id: 'deposit',
                          label: 'Deposit',
                          onClick: () => triggerFunding('methods'),
                          icon: (
                            <svg viewBox="0 0 24 24" className="w-[20px] h-[20px]" fill="none">
                              <path
                                d="M12 19V5M12 5L6 11M12 5L18 11"
                                stroke="currentColor"
                                strokeWidth="1.9"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          ),
                        },
                        {
                          id: 'withdraw',
                          label: 'Withdraw',
                          onClick: () => triggerFunding('withdraw'),
                          icon: (
                            <svg viewBox="0 0 24 24" className="w-[20px] h-[20px]" fill="none">
                              <path
                                d="M12 5V19M12 19L6 13M12 19L18 13"
                                stroke="currentColor"
                                strokeWidth="1.9"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          ),
                        },
                        {
                          id: 'transfer',
                          label: 'Transfer',
                          onClick: () => triggerFunding('transfer'),
                          icon: (
                            <svg viewBox="0 0 24 24" className="w-[20px] h-[20px]" fill="none">
                              <path
                                d="M4 8H19M19 8L15.5 4.5M19 8L15.5 11.5M20 16H5M5 16L8.5 12.5M5 16L8.5 19.5"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          ),
                        },
                      ] as const
                    ).map((act) => (
                      <button
                        key={act.id}
                        type="button"
                        onClick={act.onClick}
                        className="flex flex-col items-center gap-[8px] group cursor-pointer"
                      >
                        <span className="w-[50px] h-[50px] rounded-full bg-[#1e273b] group-hover:bg-[#2a3650] text-white flex items-center justify-center transition-colors">
                          {act.icon}
                        </span>
                        <span className="text-[12.5px] leading-[16px] font-medium text-[#e2e8f0]">
                          {act.label}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Rounded Settings Card (4 rows on Demo, 7 rows on Real) */}
                <div className="mt-[24px] rounded-[12px] bg-[#182135] overflow-hidden">
                  {menuRows.map((row, idx) => (
                    <button
                      key={row.id}
                      type="button"
                      onClick={row.onClick}
                      className="group w-full h-[52px] pl-[18px] flex items-center text-left hover:bg-white/[0.04] transition-colors cursor-pointer text-white"
                    >
                      <span className="w-[20px] h-[20px] mr-[14px] shrink-0 flex items-center justify-center text-[#e2e8f0]">
                        {row.icon}
                      </span>
                      <span
                        className={`flex-1 h-full pr-[16px] flex items-center justify-between gap-[8px] ${
                          idx < menuRows.length - 1 ? 'border-b border-[#253048]' : ''
                        }`}
                      >
                        <span className="text-[13.5px] leading-[20px] font-medium text-white truncate">
                          {row.label}
                        </span>
                        <span className="flex items-center gap-[8px] shrink-0">
                          {row.rightBadge && (
                            <span className="px-[10px] py-[2px] rounded-full bg-[#2a354d] text-[12px] font-semibold text-white tabular-nums">
                              {row.rightBadge}
                            </span>
                          )}
                          <ChevronRight24Icon className="w-[18px] h-[18px] text-[#94a3b8] group-hover:text-white transition-colors shrink-0 block" />
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Bottom-Right Circular Blue '+' FAB (Create New Account) */}
              <button
                type="button"
                aria-label="Create New Account"
                title="Create New Account"
                onClick={() => {
                  onClose();
                  setRightDrawer('create-account');
                }}
                className="absolute right-[20px] bottom-[20px] w-[44px] h-[44px] rounded-full bg-[#1d74f5] hover:bg-[#2e85ff] text-white shadow-[0_6px_16px_rgba(29,116,245,0.45)] flex items-center justify-center transition-colors cursor-pointer z-20"
              >
                <Plus24Icon className="w-[20px] h-[20px]" />
              </button>
            </>
          ) : (
            /* Manage Sub-Views (Login Details, Change Password, Change Leverage, Change Name, Read-Only, Close Account) */
            <>
              <div className="h-[58px] pl-[27px] pr-[24px] py-[13px] flex items-center justify-between shrink-0">
                <button
                  type="button"
                  aria-label="Back to Manage"
                  onClick={() => setManageSubView('root')}
                  className="w-[24px] h-[24px] rounded-[6px] text-white hover:text-[#cbd5e1] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <DrawerBack24Svg />
                </button>
                <button
                  type="button"
                  aria-label="Close Manage drawer"
                  onClick={onClose}
                  className="w-[24px] h-[24px] rounded-[6px] text-[#cbd5e1] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <XClose24Icon className="w-[24px] h-[24px]" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto xm-scroll-container px-[23px] pb-[28px] flex flex-col gap-[16px]">
                {manageSubView === 'login-details' && (
                  <>
                    <h2 className="text-[20px] leading-[28px] font-bold text-white m-0">
                      MetaTrader Login Details
                    </h2>
                    <div className="rounded-[12px] bg-[#182135] divide-y divide-[#253048] overflow-hidden">
                      {[
                        { label: 'Login ID', value: activeAcc.id },
                        {
                          label: 'Server',
                          value: activeAcc.platform.includes('MT4')
                            ? 'XMGlobal-MT4 4'
                            : 'XMGlobal-MT5 7',
                        },
                        { label: 'Platform', value: activeAcc.platform },
                        { label: 'Base Currency', value: activeAcc.currency },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="px-[16px] py-[14px] flex items-center justify-between gap-[10px]"
                        >
                          <div>
                            <div className="text-[11.5px] text-[#94a3b8]">{item.label}</div>
                            <div className="text-[14px] font-semibold text-white mt-[2px] tabular-nums">
                              {item.value}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(item.value).catch(() => {});
                              showToast(`${item.label} copied`);
                            }}
                            className="px-[10px] py-[5px] rounded-[8px] bg-[#253048] hover:bg-[#31405e] text-[12px] font-semibold text-white cursor-pointer"
                          >
                            Copy
                          </button>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {(manageSubView === 'change-password' ||
                  manageSubView === 'read-only-password') && (
                  <>
                    <h2 className="text-[20px] leading-[28px] font-bold text-white m-0">
                      {manageSubView === 'read-only-password'
                        ? 'Set Read-Only Password'
                        : 'Change MetaTrader Password'}
                    </h2>
                    <p className="text-[13.5px] leading-[20px] text-[#94a3b8] m-0">
                      {manageSubView === 'read-only-password'
                        ? 'Set an investor read-only password allowing view-only access in MetaTrader without trade execution permissions.'
                        : `Enter a new password for ${displayFullLabel} (#${activeAcc.id}).`}
                    </p>
                    <label className="w-full h-[50px] rounded-[10px] border border-[#334155] focus-within:border-[#2e90fa] bg-[#0f172a] px-[14px] flex flex-col justify-center">
                      <span className="text-[11px] text-[#64758b]">New Password</span>
                      <input
                        type="password"
                        value={draftPassword}
                        onChange={(e) => setDraftPassword(e.target.value)}
                        placeholder="10–15 characters"
                        className="w-full bg-transparent border-0 outline-none text-[14px] text-white placeholder-[#475569]"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={draftPassword.trim().length < 8}
                      onClick={() => {
                        setDraftPassword('');
                        setManageSubView('root');
                        showToast('MetaTrader password updated successfully');
                      }}
                      className={`h-[48px] rounded-[10px] text-[15px] font-semibold transition-colors ${
                        draftPassword.trim().length >= 8
                          ? 'bg-[#0b7eff] hover:bg-[#1f8bff] text-white cursor-pointer'
                          : 'bg-[#182135] border border-[#253048] text-[#64758b] cursor-not-allowed'
                      }`}
                    >
                      Save Password
                    </button>
                  </>
                )}

                {manageSubView === 'change-leverage' && (
                  <>
                    <h2 className="text-[20px] leading-[28px] font-bold text-white m-0">
                      Change Leverage
                    </h2>
                    <div className="flex flex-col gap-[8px]">
                      {XM_LEVERAGE_OPTIONS.map((lev) => {
                        const sel = draftLeverage === lev;
                        return (
                          <button
                            key={lev}
                            type="button"
                            onClick={() => setDraftLeverage(lev)}
                            className={`w-full h-[48px] px-[16px] rounded-[10px] flex items-center justify-between text-[14px] font-semibold tabular-nums transition-all cursor-pointer ${
                              sel
                                ? 'bg-[#182135] border-[1.5px] border-[#3b82f6] text-white'
                                : 'bg-[#182135] border border-transparent hover:bg-[#1f2b44] text-[#cbd5e1]'
                            }`}
                          >
                            <span>{lev}</span>
                            {sel && <span className="text-[#22c55e]">✓</span>}
                          </button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (onUpdateLeverage) {
                          onUpdateLeverage(activeAcc.id, draftLeverage);
                        } else {
                          updateAccountLeverage(activeAcc.id, draftLeverage);
                        }
                        setManageSubView('root');
                        showToast(`Account #${activeAcc.id} leverage updated to ${draftLeverage}`);
                      }}
                      className="mt-[4px] h-[48px] rounded-[10px] bg-[#0b7eff] hover:bg-[#1f8bff] text-white text-[15px] font-semibold transition-colors cursor-pointer"
                    >
                      Confirm Leverage
                    </button>
                  </>
                )}

                {manageSubView === 'change-name' && (
                  <>
                    <h2 className="text-[20px] leading-[28px] font-bold text-white m-0">
                      Change Account Name
                    </h2>
                    <label className="w-full h-[50px] rounded-[10px] border border-[#334155] focus-within:border-[#2e90fa] bg-[#0f172a] px-[14px] flex flex-col justify-center">
                      <span className="text-[11px] text-[#64758b]">Account Name</span>
                      <input
                        type="text"
                        value={draftAccName}
                        onChange={(e) => setDraftAccName(e.target.value)}
                        maxLength={28}
                        className="w-full bg-transparent border-0 outline-none text-[14.5px] font-medium text-white"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={!draftAccName.trim()}
                      onClick={() => {
                        const clean = draftAccName.trim();
                        if (!clean) return;
                        setCustomAccNames((prev) => ({ ...prev, [activeAcc.id]: clean }));
                        setManageSubView('root');
                        showToast(`Account name updated to "${clean}"`);
                      }}
                      className="h-[48px] rounded-[10px] bg-[#0b7eff] hover:bg-[#1f8bff] text-white text-[15px] font-semibold transition-colors cursor-pointer"
                    >
                      Save
                    </button>
                  </>
                )}

                {manageSubView === 'close-account' && (
                  <>
                    <h2 className="text-[20px] leading-[28px] font-bold text-white m-0">
                      Close MetaTrader Account
                    </h2>
                    <p className="text-[13.5px] leading-[20px] text-[#94a3b8] m-0">
                      Before archiving #{activeAcc.id}, ensure all open positions and pending orders
                      are closed and any remaining balance is withdrawn or transferred.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setManageSubView('root');
                        showToast('Primary active account cannot be archived in preview');
                      }}
                      className="h-[48px] rounded-[10px] bg-[#182135] hover:bg-[#222e47] border border-[#f04438]/50 text-[#f97066] text-[14px] font-semibold transition-colors cursor-pointer"
                    >
                      Request Account Closure
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </aside>
      </>
    );
  }

  /* ========================================================================
     2. CENTERED MODALS: AI SUMMARY (step_81_shot_1.png), INSTRUMENT, INFO
     ======================================================================== */
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[400px] rounded-[16px] bg-[#1e2738] border border-white/[0.06] p-[24px] text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {modal.type === 'ai-summary' && (
          <>
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] leading-[26px] font-bold text-white m-0">AI Summary</h3>
              <button
                type="button"
                onClick={onClose}
                className="w-[24px] h-[24px] flex items-center justify-center text-[#cbd5e1] hover:text-white transition-colors cursor-pointer"
                aria-label="Close AI Summary"
              >
                <XClose24Icon className="w-[22px] h-[22px]" />
              </button>
            </div>
            <p className="mt-[14px] mb-[24px] text-[14px] leading-[22px] text-[#cbd5e1]">
              {modal.story.aiSummary.join(' ')}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full h-[44px] rounded-[10px] bg-[#2f6fed] hover:bg-[#3b7bf6] text-white text-[14px] font-semibold transition-colors cursor-pointer"
            >
              Done
            </button>
          </>
        )}

        {modal.type === 'instrument' && (
          <>
            <div className="flex items-center justify-between mb-[14px]">
              <div className="flex items-center gap-3">
                <InstrumentIcon iconKey={modal.item.iconKey} size={40} />
                <div>
                  <h3 className="text-[16px] font-semibold text-white m-0">{modal.item.symbol}</h3>
                  <p className="text-[12px] text-[#94a3b8] m-0">{modal.item.description}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="w-[28px] h-[28px] rounded-full flex items-center justify-center text-[#94a3b8] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <XClose24Icon className="w-[20px] h-[20px]" />
              </button>
            </div>
            <div className="rounded-[12px] bg-[#0f172a] p-4 flex items-center justify-between mb-4">
              <div>
                <div className="text-[11.5px] text-[#94a3b8]">Indicative Price</div>
                <div className="text-[22px] font-bold tabular-nums">{modal.item.price}</div>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-[13px] font-semibold tabular-nums ${
                  modal.item.isPositive
                    ? 'bg-[#17b26a]/20 text-[#47cd89]'
                    : 'bg-[#f04438]/20 text-[#f97066]'
                }`}
              >
                {modal.item.changePercent}
              </span>
            </div>
            {modal.item.sentiment && (
              <div className="mb-4">
                <div className="flex justify-between text-[12px] mb-1.5 font-medium tabular-nums">
                  <span className="text-[#17b26a]">{modal.item.sentiment.buyPercent}% Buy</span>
                  <span className="text-[#f04438]">{modal.item.sentiment.sellPercent}% Sell</span>
                </div>
                <div className="w-full h-[8px] rounded-full bg-[#d92d20] overflow-hidden">
                  <div
                    className="h-full bg-[#17b26a]"
                    style={{ width: `${modal.item.sentiment.buyPercent}%` }}
                  />
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-full h-[44px] rounded-[10px] bg-[#2f6fed] hover:bg-[#3b7bf6] text-white text-[14px] font-semibold transition-colors cursor-pointer"
            >
              Done
            </button>
          </>
        )}

        {modal.type === 'info' && (
          <>
            <div className="flex items-center justify-between mb-[12px]">
              <div className="flex items-center gap-2">
                <h3 className="text-[18px] leading-[26px] font-bold text-white m-0">
                  {modal.title}
                </h3>
                {modal.badge && (
                  <span className="px-2 py-0.5 rounded-full bg-[#1570ef]/20 text-[#53b1fd] text-[11px] font-semibold">
                    {modal.badge}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="w-[24px] h-[24px] flex items-center justify-center text-[#cbd5e1] hover:text-white transition-colors cursor-pointer"
              >
                <XClose24Icon className="w-[22px] h-[22px]" />
              </button>
            </div>
            <p className="text-[14px] text-[#cbd5e1] leading-[22px] mt-0 mb-[24px]">
              {modal.subtitle}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full h-[44px] rounded-[10px] bg-[#2f6fed] hover:bg-[#3b7bf6] text-white text-[14px] font-semibold transition-colors cursor-pointer"
            >
              Done
            </button>
          </>
        )}
      </div>
    </div>
  );
};
