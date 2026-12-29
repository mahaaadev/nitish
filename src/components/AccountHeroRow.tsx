import React, { useState, useEffect } from 'react';
import accountWidgetCardBg from '../assets/account-widget-card-bg.png';
import type { TradingAccount } from '../data/dashboardData';
import {
  UsFlagCircle,
  EyeIcon,
  SlidersIcon,
  SetBalanceIcon,
  DepositArrowIcon,
  ChevronDown16Icon,
  Plus24Icon,
} from './Icons';

interface AccountHeroRowProps {
  accounts: TradingAccount[];
  selectedAccount: TradingAccount;
  onSelectAccount: (acc: TradingAccount) => void;
  isSwitchingAccount?: boolean;
  masked: boolean;
  onToggleMasked: () => void;
  onOpenModal: (kind: 'manage' | 'set-balance' | 'open-account' | 'deposit') => void;
  onCreateAccount?: () => void;
}

const MASK_WIDTHS = [59, 40, 84, 53, 53, 80, 49];

export const AccountHeroRow: React.FC<AccountHeroRowProps> = ({
  accounts,
  selectedAccount,
  onSelectAccount,
  isSwitchingAccount = false,
  masked,
  onToggleMasked,
  onOpenModal,
  onCreateAccount,
}) => {
  const [flipped, setFlipped] = useState(false);
  const [selectModalOpen, setSelectModalOpen] = useState(false);

  const isReal = selectedAccount.accountType === 'Real';

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1025) {
        setFlipped(false);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!selectModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectModalOpen]);

  const pnlValueClass =
    selectedAccount.pnlState === 'zero'
      ? 'text-white'
      : selectedAccount.pnlPositive
        ? 'text-[#17b26a]'
        : 'text-[#f04438]';

  const pnlPillBg =
    selectedAccount.pnlState === 'zero'
      ? 'bg-[#94a3b8]/[0.28]'
      : selectedAccount.pnlPositive
        ? 'bg-[#17b26a]'
        : 'bg-[#f97066]';

  const formattedMarginLevel =
    selectedAccount.marginLevel &&
    selectedAccount.marginLevel.endsWith('%') &&
    !selectedAccount.marginLevel.endsWith(' %')
      ? `${selectedAccount.marginLevel.slice(0, -1)} %`
      : selectedAccount.marginLevel;

  const detailRows: { label: string; value: string; valueClass?: string }[] = [
    {
      label: 'Unrealized P/L',
      value: selectedAccount.unrealizedPnl,
      valueClass: pnlValueClass,
    },
    { label: 'Balance', value: selectedAccount.balance },
    { label: 'Margin', value: selectedAccount.margin },
    { label: 'Free Margin', value: selectedAccount.freeMargin },
    { label: 'Margin Level', value: formattedMarginLevel },
    { label: 'Credit', value: selectedAccount.credit },
    { label: 'Leverage', value: selectedAccount.leverage },
  ];

  const realMeshBackground =
    'radial-gradient(ellipse 75% 24% at 54% 0%, rgba(12, 48, 92, 0.85) 0%, rgba(2, 0, 73, 0) 100%), radial-gradient(circle at 6% 96%, #b41d63 0%, #7e144a 32%, rgba(75, 16, 72, 0) 68%), linear-gradient(153deg, rgba(50, 21, 69, 0.92) 0%, rgba(2, 0, 73, 0.96) 46%, rgba(1, 0, 196, 0) 48.5%), linear-gradient(135deg, #321545 0%, #020049 44%, #0100c2 74%, #0000ea 100%)';

  return (
    <>
      <section
        aria-label="Account Overview"
        className="w-full flex flex-col desktop:flex-row items-stretch gap-[24px]"
      >
        {/* Left Card: 3D Flippable Account Balance Card (320x272 on desktop, 100%x272 on mobile) */}
        <div className="account-card-wrapper w-full desktop:w-[320px] h-[272px] shrink-0">
          <div
            className={`account-card-inner ${flipped ? 'account-card-inner--flipped' : ''}`}
            onClick={(e) => {
              if (
                window.innerWidth >= 1025 ||
                selectModalOpen ||
                (e.target as HTMLElement).closest('button, [data-no-flip]')
              ) {
                return;
              }
              setFlipped((f) => !f);
            }}
          >
            {/* FRONT FACE */}
            <div
              className={`account-card-face relative p-[16px] flex flex-col justify-between cursor-pointer desktop:cursor-default ${
                isReal ? '' : 'bg-[#475569]'
              }`}
              style={isReal ? { background: realMeshBackground } : undefined}
            >
              {isReal && (
                <img
                  src={accountWidgetCardBg}
                  alt=""
                  decoding="sync"
                  className="absolute inset-0 w-full h-full object-cover rounded-[32px] pointer-events-none select-none z-0"
                />
              )}

              {/* Row 1: Switcher Pill (240x36) + Plus Button (36x36) */}
              <div className="relative z-10 flex items-center gap-[12px]">
                <button
                  type="button"
                  onClick={() => setSelectModalOpen(true)}
                  className={`flex-1 h-[36px] min-w-0 rounded-full p-[8px] flex items-center gap-[8px] transition-colors cursor-pointer ${
                    isReal
                      ? 'bg-[#94a3b8]/[0.24] hover:bg-[#94a3b8]/[0.14]'
                      : 'bg-[#616c7f] hover:bg-[#6d798d]'
                  }`}
                >
                  <UsFlagCircle size={20} />
                  <div className="flex items-center gap-[4px] flex-1 min-w-0 text-[14px] leading-[20px] font-medium text-white">
                    <span className="flex-1 min-w-0 truncate text-left">
                      {selectedAccount.fullLabel}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      #{selectedAccount.id}
                    </span>
                  </div>
                  <ChevronDown16Icon
                    className={`w-[20px] h-[20px] text-white shrink-0 ml-auto transition-transform ${
                      selectModalOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <button
                  type="button"
                  aria-label="Open new trading account"
                  onClick={() => {
                    if (onCreateAccount) {
                      onCreateAccount();
                    } else {
                      onOpenModal('open-account');
                    }
                  }}
                  className={`w-[36px] h-[36px] rounded-full flex items-center justify-center text-white shrink-0 transition-colors cursor-pointer ${
                    isReal
                      ? 'bg-[#94a3b8]/[0.24] hover:bg-[#94a3b8]/[0.14]'
                      : 'bg-[#616c7f] hover:bg-[#6d798d]'
                  }`}
                >
                  <Plus24Icon className="w-[20px] h-[20px]" />
                </button>
              </div>

              {/* Row 2: Badges + Hero Equity + PnL Pill */}
              <div className="relative z-10 mt-[28px] mb-auto">
                <div className="flex items-center gap-[8px] mb-[6px]">
                  <span className="h-[20px] px-[6px] py-[2px] rounded-[6px] border border-[#cbd5e1] text-[12px] leading-[16px] font-medium text-[#cbd5e1] inline-flex items-center justify-center">
                    {selectedAccount.accountType}
                  </span>
                  <span className="h-[20px] px-[6px] py-[2px] rounded-[6px] border border-[#cbd5e1] text-[12px] leading-[16px] font-medium text-[#cbd5e1] inline-flex items-center justify-center">
                    {selectedAccount.platform}
                  </span>
                </div>

                {/* Hero Equity + Eye Toggle */}
                <div className="flex items-center gap-[10px] min-h-[46px]">
                  {isSwitchingAccount ? (
                    <div className="h-[44px] w-[204px] rounded-full bg-white/15 animate-pulse" />
                  ) : masked ? (
                    <div className="text-[36px] font-bold tracking-[0.08em] leading-none text-white">
                      ••••••
                    </div>
                  ) : (
                    <div className="flex items-baseline tabular-nums text-white leading-none">
                      <span className="text-[40px] font-semibold tracking-[-0.02em]">
                        {selectedAccount.equityInt}
                      </span>
                      <span className="text-[24px] font-semibold tracking-[-0.01em] ml-[1px]">
                        {selectedAccount.equityDec}
                      </span>
                    </div>
                  )}
                  <button
                    type="button"
                    aria-label={masked ? 'Show account info' : 'Hide account info'}
                    onClick={onToggleMasked}
                    className="w-[24px] h-[24px] flex items-center justify-center text-white/90 hover:text-white transition-colors cursor-pointer"
                  >
                    <EyeIcon hidden={masked} />
                  </button>
                </div>

                {/* PnL Pill Badge */}
                <div className="mt-[6px]">
                  {isSwitchingAccount ? (
                    <div className="h-[20px] w-[52px] rounded-full bg-white/15 animate-pulse" />
                  ) : (
                    <span
                      className={`inline-flex items-center h-[20px] px-[8px] py-[2px] rounded-full text-[12px] leading-[16px] font-medium text-white tabular-nums ${pnlPillBg}`}
                    >
                      {masked ? '••••' : selectedAccount.pnlDisplay}
                    </span>
                  )}
                </div>
              </div>

              {/* Row 3: Two Equal White Pill CTAs (Manage + Deposit on Real / Set Balance on Demo) */}
              <div className="relative z-10 flex items-center gap-[8px] pt-[8px]">
                <button
                  type="button"
                  onClick={() => onOpenModal('manage')}
                  className="flex-1 h-[40px] px-[10px] rounded-full bg-white hover:bg-[#f1f5f9] text-black text-[14px] leading-[20px] font-semibold flex items-center justify-center gap-[6px] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <SlidersIcon />
                  <span>Manage</span>
                </button>
                {isReal ? (
                  <button
                    type="button"
                    onClick={() => onOpenModal('deposit')}
                    className="flex-1 h-[40px] px-[10px] rounded-full bg-white hover:bg-[#f1f5f9] text-black text-[14px] leading-[20px] font-semibold flex items-center justify-center gap-[6px] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <DepositArrowIcon />
                    <span>Deposit</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenModal('set-balance')}
                    className="flex-1 h-[40px] px-[10px] rounded-full bg-white hover:bg-[#f1f5f9] text-black text-[14px] leading-[20px] font-semibold flex items-center justify-center gap-[6px] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <SetBalanceIcon />
                    <span>Set Balance</span>
                  </button>
                )}
              </div>
            </div>

            {/* BACK FACE (3D Flip reveals Account Details on mobile/touch) */}
            <div className="account-card-face account-card-face--back bg-[#1a2134] p-[24px] flex flex-col justify-between cursor-pointer border border-white/10">
              <div className="flex items-center justify-between mb-[10px]">
                <h3 className="text-[16px] font-semibold leading-[24px] text-white m-0">
                  Account details
                </h3>
                <span className="text-[11px] text-[#94a3b8]">Tap to flip</span>
              </div>
              <div className="flex flex-col gap-[7px]">
                {detailRows.map((row, idx) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between text-[13px] leading-[18px]"
                  >
                    <span className="text-[#8e9bb0]">{row.label}</span>
                    {masked ? (
                      <span className="xm-masked-blur" style={{ width: `${MASK_WIDTHS[idx]}px` }} />
                    ) : (
                      <span className={`font-medium tabular-nums ${row.valueClass ?? 'text-white'}`}>
                        {row.value}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Card (Desktop >=1025px): Account Details (320x272) */}
        <div className="hidden desktop:flex w-[320px] h-[272px] shrink-0 rounded-[32px] bg-[#182135] p-[24px] flex-col">
          <h3 className="text-[16px] font-semibold leading-[24px] text-white m-0 mb-[12px]">
            Account details
          </h3>
          <div className="flex flex-col gap-[8px]">
            {detailRows.map((row, idx) => (
              <div
                key={row.label}
                className="flex items-center justify-between text-[13px] leading-[20px]"
              >
                <span className="text-[#8e9bb0] font-normal">{row.label}</span>
                {isSwitchingAccount ? (
                  <span
                    className="h-[14px] rounded bg-[#253048] animate-pulse"
                    style={{ width: `${MASK_WIDTHS[idx]}px` }}
                  />
                ) : masked ? (
                  <span className="xm-masked-blur" style={{ width: `${MASK_WIDTHS[idx]}px` }} />
                ) : (
                  <span className={`font-medium tabular-nums ${row.valueClass ?? 'text-white'}`}>
                    {row.value}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Centered Select Account Modal (matches live step_8_shot_2.png: 480px, #20293d, vertically centered outline badges) */}
      {selectModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Select Account"
          onClick={() => setSelectModalOpen(false)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4"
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
                      onSelectAccount(acc);
                      setSelectModalOpen(false);
                    }}
                    className={`w-full rounded-[14px] p-[16px] flex items-center justify-between text-left transition-colors cursor-pointer ${
                      active ? 'bg-[#2c364c]' : 'bg-transparent hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="min-w-0 pr-3">
                      <div className="text-[14px] font-medium leading-[20px] text-white">
                        {acc.fullLabel}
                      </div>
                      <div className="text-[18px] font-bold leading-[24px] text-white tabular-nums mt-[4px]">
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
                setSelectModalOpen(false);
                if (onCreateAccount) {
                  onCreateAccount();
                } else {
                  onOpenModal('open-account');
                }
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
