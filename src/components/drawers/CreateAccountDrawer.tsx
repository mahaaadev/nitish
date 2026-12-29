import React, { useEffect, useId, useState } from 'react';
import { useAppState } from '../../context/AppStateContext';
import type { CreateAccountInput } from '../../types/navigation';
import { ChevronDown16Icon, XClose24Icon } from '../Icons';

type TierId = CreateAccountInput['tier'];

/* 1:1 73x59 3D Frosted Isometric Glass Stack Artwork matching step_66_shot_1.png */
const StackedCubeIcon: React.FC<{ color: 'blue' | 'green' | 'red' }> = ({ color }) => {
  const uid = useId();
  const palette =
    color === 'blue'
      ? {
          topA: '#ffffff',
          topB: '#cbd5e1',
          midA: '#60a5fa',
          midB: '#2563eb',
          botA: '#2563eb',
          botB: '#1e40af',
          shadow: '#090f1d',
        }
      : color === 'green'
        ? {
            topA: '#ffffff',
            topB: '#d1fae5',
            midA: '#4ade80',
            midB: '#16a34a',
            botA: '#16a34a',
            botB: '#14532d',
            shadow: '#090f1d',
          }
        : {
            topA: '#94a3b8',
            topB: '#475569',
            midA: '#334155',
            midB: '#1e293b',
            botA: '#ef4444',
            botB: '#991b1b',
            shadow: '#090f1d',
          };

  return (
    <svg viewBox="0 0 74 60" className="w-[73px] h-[59px] shrink-0 block select-none" fill="none">
      <defs>
        <linearGradient id={`${uid}-top`} x1="10" y1="6" x2="62" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.topA} />
          <stop offset="100%" stopColor={palette.topB} />
        </linearGradient>
        <linearGradient id={`${uid}-mid`} x1="8" y1="18" x2="64" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.midA} />
          <stop offset="100%" stopColor={palette.midB} />
        </linearGradient>
        <linearGradient id={`${uid}-bot`} x1="8" y1="28" x2="64" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.botA} />
          <stop offset="100%" stopColor={palette.botB} />
        </linearGradient>
      </defs>

      {/* Soft ground drop shadow */}
      <polygon points="37,58 7,44 37,31 67,44" fill={palette.shadow} opacity="0.55" />

      {/* Bottom translucent blue slab + thickness rim */}
      <polygon points="37,53 7,39 37,25 67,39" fill={`url(#${uid}-bot)`} opacity="0.92" />
      <polygon points="7,39 37,53 37,55.2 7,41.2" fill={palette.botB} opacity="0.85" />
      <polygon points="67,39 37,53 37,55.2 67,41.2" fill={palette.botB} opacity="0.65" />

      {/* Middle translucent blue glass slab + thickness rim */}
      <polygon points="37,42 7,28 37,14 67,28" fill={`url(#${uid}-mid)`} opacity="0.94" />
      <polygon points="7,28 37,42 37,44.2 7,30.2" fill={palette.midB} opacity="0.8" />
      <polygon points="67,28 37,42 37,44.2 67,30.2" fill={palette.botA} opacity="0.65" />

      {/* Top bright frosted white/silver slab + subtle specular diagonal */}
      <polygon points="37,31 8,17.5 37,4 66,17.5" fill={`url(#${uid}-top)`} />
      <polygon points="8,17.5 37,31 37,33 8,19.5" fill="#94a3b8" opacity="0.7" />
      <polygon points="66,17.5 37,31 37,33 66,19.5" fill="#64748b" opacity="0.6" />
      <polygon points="37,7 22,14 37,21 52,14" fill="#ffffff" opacity="0.45" />
    </svg>
  );
};

const ACCOUNT_TIERS: {
  id: TierId;
  demoDisplayTitle?: string;
  lotSize?: string;
  bullets: string[];
  color: 'blue' | 'green' | 'red';
  demoSupported: boolean;
}[] = [
  {
    id: 'Standard',
    demoDisplayTitle: 'Bonus',
    lotSize: '1 Lot = 100,000',
    bullets: [
      'Multiple base currency options',
      'Spreads as low as 1.6 Pips',
      'No commission',
      'Min. trade vol. 0.01 Lots',
    ],
    color: 'blue',
    demoSupported: true,
  },
  {
    id: 'Micro',
    lotSize: '1 Lot = 1,000',
    bullets: [
      'Multiple base currency options',
      'Spreads as low as 1.6 Pips',
      'No commission',
      'Min. trade vol. 0.1 Lots',
    ],
    color: 'green',
    demoSupported: false,
  },
  {
    id: 'Ultra Low Standard',
    lotSize: '1 Lot = 100,000',
    bullets: [
      'Multiple base currency options',
      'Spreads as low as 0.8 Pips',
      'No commission',
      'Min. trade vol. 0.01 Lots',
    ],
    color: 'blue',
    demoSupported: true,
  },
  {
    id: 'Ultra Low Micro',
    lotSize: '1 Lot = 1,000',
    bullets: [
      'Multiple base currency options',
      'Spreads as low as 0.8 Pips',
      'No commission',
      'Min. trade vol. 0.1 Lots',
    ],
    color: 'green',
    demoSupported: false,
  },
  {
    id: 'Shares',
    bullets: [
      'USD base currency',
      'Spread as per underlying exchange',
      'Commission',
      'Min. trade vol. 1 Lots',
    ],
    color: 'red',
    demoSupported: false,
  },
];

export const CreateAccountDrawer: React.FC = () => {
  const { setRightDrawer, createTradingAccount } = useAppState();

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [accountType, setAccountType] = useState<'Real' | 'Demo'>('Real');
  const [platform, setPlatform] = useState<'MT5' | 'MT4'>('MT5');
  const [tier, setTier] = useState<TierId>('Standard');
  const [leverage, setLeverage] = useState<string>('1000:1');
  const [currency, setCurrency] = useState<'USD' | 'EUR'>('USD');
  const [investmentAmount, setInvestmentAmount] = useState<number>(10000);
  const [accountName, setAccountName] = useState<string>('Standard');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [passwordFocused, setPasswordFocused] = useState<boolean>(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setRightDrawer(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setRightDrawer]);

  const visibleTiers =
    accountType === 'Demo' ? ACCOUNT_TIERS.filter((t) => t.demoSupported) : ACCOUNT_TIERS;

  const getTierDisplayLabel = (t: (typeof ACCOUNT_TIERS)[number]) =>
    accountType === 'Demo' && t.demoDisplayTitle ? t.demoDisplayTitle : t.id;

  // Live Password Requirements matching step_73_shot_2.png
  const checks = {
    length: password.length >= 10 && password.length <= 15,
    number: /\d/.test(password),
    lower: /[a-z]/.test(password),
    upper: /[A-Z]/.test(password),
    special: /[#\[\]()@$&*?!|.,^/\\+_\-]/.test(password),
  };
  const passedCount = Object.values(checks).filter(Boolean).length;
  const allValid = passedCount === 5;
  const strengthSegments = Math.min(4, Math.ceil((passedCount / 5) * 4));

  const progressPct = step === 5 ? (allValid ? 100 : 90) : step * 20;

  const handleSelectAccountType = (nextType: 'Real' | 'Demo') => {
    setAccountType(nextType);
    if (nextType === 'Demo') {
      if (tier !== 'Standard' && tier !== 'Ultra Low Standard') {
        setTier('Standard');
        setAccountName('Bonus');
      } else if (tier === 'Standard') {
        setAccountName('Bonus');
      }
    } else if (tier === 'Standard' && accountName === 'Bonus') {
      setAccountName('Standard');
    }
  };

  const handleSelectTier = (t: (typeof ACCOUNT_TIERS)[number]) => {
    setTier(t.id);
    setAccountName(getTierDisplayLabel(t));
  };

  const handleComplete = () => {
    if (!allValid) return;
    createTradingAccount({
      accountType,
      platform,
      tier,
      leverage,
      currency,
      investmentAmount,
      accountName: accountName.trim() || tier,
    });
    setRightDrawer(null);
  };

  const selectedCardCls =
    'bg-[#182135] border-[1.5px] border-[#3b82f6] shadow-[0_0_0_3px_rgba(59,130,246,0.22)]';
  const unselectedCardCls = 'bg-[#182135] border border-transparent hover:bg-[#1e2940]';

  const passwordFloated = passwordFocused || password.length > 0;

  return (
    <>
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Create Trading Account"
        onClick={(e) => e.stopPropagation()}
        className="fixed top-0 right-0 bottom-0 w-full max-w-[375px] bg-[#0f172a] border-l border-[#253048] z-[80] flex flex-col shadow-2xl"
      >
        {/* Top 58px Progress Header (matches step_62_shot_1 .. step_73_shot_2) */}
        <div className="h-[58px] px-[23px] flex items-center gap-[14px] shrink-0">
          {step > 1 ? (
            <button
              type="button"
              aria-label="Back"
              onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4 | 5) : 1))}
              className="w-[24px] h-[24px] rounded-[6px] hover:bg-white/10 text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <svg viewBox="0 0 24 24" className="w-[20px] h-[20px] block" fill="none">
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M12.7071 4.29289C13.0976 4.68342 13.0976 5.31658 12.7071 5.70711L7.41421 11H19C19.5523 11 20 11.4477 20 12C20 12.5523 19.5523 13 19 13H7.41421L12.7071 18.2929C13.0976 18.6834 13.0976 19.3166 12.7071 19.7071C12.3166 20.0976 11.6834 20.0976 11.2929 19.7071L4.29289 12.7071C3.90237 12.3166 3.90237 11.6834 4.29289 11.2929L11.2929 4.29289C11.6834 3.90237 12.3166 3.90237 12.7071 4.29289Z"
                  fill="currentColor"
                />
              </svg>
            </button>
          ) : (
            <span className="w-[10px] shrink-0" />
          )}

          {/* Continuous Blue Progress Bar */}
          <div className="flex-1 h-[6px] rounded-full bg-[#1e293b] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#1d74f5] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <button
            type="button"
            aria-label="Close Create Trading Account"
            onClick={() => setRightDrawer(null)}
            className="w-[24px] h-[24px] rounded-[6px] text-[#cbd5e1] hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <XClose24Icon className="w-[22px] h-[22px]" />
          </button>
        </div>

        {/* Step Body (328px inner column: px-[23px]) */}
        <div className="flex-1 min-h-0 overflow-y-auto xm-scroll-container px-[23px] pb-[24px]">
          {step === 1 && (
            <div className="flex flex-col gap-[14px]">
              <h2 className="text-[18px] font-bold text-white leading-[26px] m-0 mt-[6px] mb-[4px]">
                Create Trading Account
              </h2>

              <button
                type="button"
                onClick={() => handleSelectAccountType('Real')}
                className={`w-full min-h-[112px] rounded-[12px] p-[16px] text-left transition-all cursor-pointer ${
                  accountType === 'Real' ? selectedCardCls : unselectedCardCls
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[16px] font-bold text-[#22c55e]">Real</span>
                  <span className="px-[10px] py-[2px] rounded-full border border-[#17b26a] text-[#47cd89] text-[11.5px] font-medium">
                    Live Trading
                  </span>
                </div>
                <p className="text-[13.5px] leading-[20px] text-[#cbd5e1] m-0 mt-[10px]">
                  Trade with real money and gain full access.
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleSelectAccountType('Demo')}
                className={`w-full min-h-[112px] rounded-[12px] p-[16px] text-left transition-all cursor-pointer ${
                  accountType === 'Demo' ? selectedCardCls : unselectedCardCls
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[16px] font-bold text-[#f59e0b]">Demo</span>
                  <span className="px-[10px] py-[2px] rounded-full border border-[#f59e0b] text-[#fdb022] text-[11.5px] font-medium">
                    Practice Mode
                  </span>
                </div>
                <p className="text-[13.5px] leading-[20px] text-[#cbd5e1] m-0 mt-[10px]">
                  Practice trading with virtual funds and test your trading strategies.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setStep(2)}
                className="mt-[6px] w-full h-[48px] rounded-[10px] bg-[#0b7eff] hover:bg-[#1f8bff] text-white text-[15px] font-semibold transition-colors cursor-pointer"
              >
                Continue
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-col gap-[14px]">
              <div>
                <h2 className="text-[18px] font-bold text-white leading-[26px] m-0 mt-[6px]">
                  Choose how you would like to trade
                </h2>
                <p className="text-[13px] leading-[19px] text-[#94a3b8] m-0 mt-[6px]">
                  XM &amp; MT5 offers a wider range of instruments.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setPlatform('MT5')}
                className={`w-full h-[60px] px-[16px] rounded-[12px] flex items-center justify-between text-left transition-all cursor-pointer ${
                  platform === 'MT5' ? selectedCardCls : unselectedCardCls
                }`}
              >
                <span className="text-[15px] font-bold text-white">XM and MetaTrader 5</span>
                <span className="px-[10px] py-[2px] rounded-full border border-[#3b82f6] text-[#60a5fa] text-[11.5px] font-medium">
                  Popular
                </span>
              </button>

              <button
                type="button"
                onClick={() => setPlatform('MT4')}
                className={`w-full h-[60px] px-[16px] rounded-[12px] flex items-center justify-between text-left transition-all cursor-pointer ${
                  platform === 'MT4' ? selectedCardCls : unselectedCardCls
                }`}
              >
                <span className="text-[15px] font-bold text-white">XM and MetaTrader 4</span>
              </button>

              <button
                type="button"
                onClick={() => setStep(3)}
                className="mt-[6px] w-full h-[48px] rounded-[10px] bg-[#0b7eff] hover:bg-[#1f8bff] text-white text-[15px] font-semibold transition-colors cursor-pointer"
              >
                Continue
              </button>
            </div>
          )}

          {step === 3 && (
            <div className="flex flex-col gap-[14px]">
              <h2 className="text-[18px] font-bold text-white leading-[26px] m-0 mt-[6px] mb-[2px]">
                Choose Your Account Type
              </h2>

              {visibleTiers.map((t) => {
                const selected = tier === t.id;
                const label = getTierDisplayLabel(t);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleSelectTier(t)}
                    className={`w-full min-h-[160px] rounded-[12px] p-[16px] text-left transition-all cursor-pointer ${
                      selected ? selectedCardCls : unselectedCardCls
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[15px] font-bold text-white leading-[20px]">
                          {label}
                        </div>
                        {t.lotSize && (
                          <div className="text-[12px] text-[#94a3b8] mt-[3px]">{t.lotSize}</div>
                        )}
                      </div>
                      <span
                        className={`w-[20px] h-[20px] rounded-full flex items-center justify-center shrink-0 border ${
                          selected
                            ? 'bg-[#2e90fa] border-[#2e90fa] text-white'
                            : 'border-[#475569] bg-transparent'
                        }`}
                      >
                        {selected && (
                          <svg viewBox="0 0 12 12" className="w-[11px] h-[11px]" fill="none">
                            <path
                              d="M2.5 6.2L5 8.5L9.5 3.5"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                      </span>
                    </div>

                    <div className="mt-[10px] flex items-end justify-between gap-[8px]">
                      <ul className="m-0 p-0 list-none space-y-[5px]">
                        {t.bullets.map((b) => (
                          <li
                            key={b}
                            className="flex items-center gap-[8px] text-[12px] leading-[17px] text-[#94a3b8]"
                          >
                            <svg
                              viewBox="0 0 14 14"
                              className="w-[13px] h-[13px] text-[#64758b] shrink-0"
                              fill="none"
                            >
                              <path
                                d="M2.5 7.2L5.5 10.2L11.5 3.8"
                                stroke="currentColor"
                                strokeWidth="1.6"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                      <StackedCubeIcon color={t.color} />
                    </div>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setStep(4)}
                className="mt-[4px] w-full h-[48px] rounded-[10px] bg-[#0b7eff] hover:bg-[#1f8bff] text-white text-[15px] font-semibold transition-colors cursor-pointer"
              >
                Continue
              </button>
            </div>
          )}

          {step === 4 && (
            <div className="flex flex-col gap-[12px]">
              <h2 className="text-[18px] font-bold text-white leading-[26px] m-0 mt-[6px] mb-[4px]">
                Customize Your Trading Account
              </h2>

              <label className="relative w-full h-[50px] rounded-[10px] border border-[#334155] focus-within:border-[#3b82f6] bg-[#0f172a] px-[14px] flex flex-col justify-center cursor-pointer">
                <span className="text-[11px] leading-[14px] text-[#64758b]">Leverage</span>
                <select
                  value={leverage}
                  onChange={(e) => setLeverage(e.target.value)}
                  className="appearance-none w-full pr-[22px] bg-transparent text-[14.5px] leading-[20px] font-medium text-white outline-none mt-[1px] cursor-pointer"
                >
                  <option value="1000:1" className="bg-[#182135]">1000:1</option>
                  <option value="500:1" className="bg-[#182135]">500:1</option>
                  <option value="200:1" className="bg-[#182135]">200:1</option>
                  <option value="100:1" className="bg-[#182135]">100:1</option>
                </select>
                <ChevronDown16Icon className="w-[16px] h-[16px] text-white absolute right-[14px] top-1/2 -translate-y-1/2 pointer-events-none" />
              </label>

              <label className="relative w-full h-[50px] rounded-[10px] border border-[#334155] focus-within:border-[#3b82f6] bg-[#0f172a] px-[14px] flex flex-col justify-center cursor-pointer">
                <span className="text-[11px] leading-[14px] text-[#64758b]">Base Currency</span>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as 'USD' | 'EUR')}
                  className="appearance-none w-full pr-[22px] bg-transparent text-[14.5px] leading-[20px] font-medium text-white outline-none mt-[1px] cursor-pointer"
                >
                  <option value="USD" className="bg-[#182135]">USD</option>
                  <option value="EUR" className="bg-[#182135]">EUR</option>
                </select>
                <ChevronDown16Icon className="w-[16px] h-[16px] text-white absolute right-[14px] top-1/2 -translate-y-1/2 pointer-events-none" />
              </label>

              {accountType === 'Demo' && (
                <label className="relative w-full h-[50px] rounded-[10px] border border-[#334155] focus-within:border-[#3b82f6] bg-[#0f172a] px-[14px] flex flex-col justify-center cursor-pointer">
                  <span className="text-[11px] leading-[14px] text-[#64758b]">
                    Investment Amount
                  </span>
                  <select
                    value={investmentAmount}
                    onChange={(e) => setInvestmentAmount(Number(e.target.value))}
                    className="appearance-none w-full pr-[22px] bg-transparent text-[14.5px] leading-[20px] font-medium text-white outline-none mt-[1px] cursor-pointer tabular-nums"
                  >
                    <option value={1000} className="bg-[#182135]">1,000</option>
                    <option value={10000} className="bg-[#182135]">10,000</option>
                    <option value={50000} className="bg-[#182135]">50,000</option>
                    <option value={100000} className="bg-[#182135]">100,000</option>
                  </select>
                  <ChevronDown16Icon className="w-[16px] h-[16px] text-white absolute right-[14px] top-1/2 -translate-y-1/2 pointer-events-none" />
                </label>
              )}

              <label className="w-full h-[50px] rounded-[10px] border border-[#334155] focus-within:border-[#3b82f6] bg-[#0f172a] px-[14px] flex flex-col justify-center">
                <span className="text-[11px] leading-[14px] text-[#64758b]">Account Name</span>
                <input
                  type="text"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  className="w-full bg-transparent text-[14.5px] leading-[20px] font-medium text-white outline-none mt-[1px]"
                />
              </label>

              <button
                type="button"
                onClick={() => setStep(5)}
                className="mt-[8px] w-full h-[48px] rounded-[10px] bg-[#0b7eff] hover:bg-[#1f8bff] text-white text-[15px] font-semibold transition-colors cursor-pointer"
              >
                Continue
              </button>
            </div>
          )}

          {step === 5 && (
            <div className="flex flex-col gap-[16px]">
              <div>
                <h2 className="text-[18px] font-bold text-white leading-[26px] m-0 mt-[6px]">
                  Set a Password for Your Trading Account
                </h2>
                <p className="text-[13px] leading-[19px] text-[#94a3b8] m-0 mt-[8px]">
                  Trading account password is only needed for trading via MetaTrader platforms.
                </p>
              </div>

              <label
                className={`relative w-full h-[50px] rounded-[10px] border px-[14px] bg-[#0f172a] flex items-center justify-between gap-[10px] cursor-text transition-all ${
                  password.length > 0 && !allValid && !passwordFocused
                    ? 'border-[#f04438]'
                    : allValid
                      ? 'border-[#17b26a]'
                      : passwordFocused
                        ? 'border-[#3b82f6] shadow-[0_0_0_3px_rgba(59,130,246,0.22)]'
                        : 'border-[#334155] hover:border-[#475569]'
                }`}
              >
                <div className="flex-1 min-w-0 flex flex-col justify-center">
                  <span
                    className={`pointer-events-none transition-all duration-150 ${
                      passwordFloated
                        ? 'text-[11px] leading-[14px] text-[#64758b]'
                        : 'text-[14px] leading-[20px] text-[#94a3b8]'
                    }`}
                  >
                    Trading Account Password
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onFocus={() => setPasswordFocused(true)}
                    onBlur={() => setPasswordFocused(false)}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`w-full bg-transparent border-0 outline-none text-[14.5px] leading-[20px] text-white ${
                      passwordFloated ? 'mt-[1px] opacity-100 h-[20px]' : 'opacity-0 h-0'
                    }`}
                  />
                </div>

                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setShowPassword((s) => !s)}
                  className="text-[#94a3b8] hover:text-white cursor-pointer shrink-0"
                >
                  <svg viewBox="0 0 20 20" className="w-[20px] h-[20px] block" fill="none">
                    <path
                      d="M2.5 10C4.2 6.8 6.8 5.2 10 5.2C13.2 5.2 15.8 6.8 17.5 10C15.8 13.2 13.2 14.8 10 14.8C6.8 14.8 4.2 13.2 2.5 10Z"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                    <circle cx="10" cy="10" r="2.2" stroke="currentColor" strokeWidth="1.5" />
                    {!showPassword && (
                      <path
                        d="M3.5 16.5L16.5 3.5"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    )}
                  </svg>
                </button>
              </label>

              {/* Mobile inline Password Requirements */}
              <div className="desktop:hidden rounded-[12px] bg-[#202a3e] p-[16px] space-y-[8px]">
                <div className="text-[14px] font-semibold text-white">Password Requirements:</div>
                <div className="grid grid-cols-4 gap-[6px]">
                  {[0, 1, 2, 3].map((i) => (
                    <span
                      key={i}
                      className={`h-[4px] rounded-full ${
                        i < strengthSegments
                          ? allValid
                            ? 'bg-[#17b26a]'
                            : 'bg-[#f79009]'
                          : 'bg-[#475569]'
                      }`}
                    />
                  ))}
                </div>
                <div className="text-[12.5px] font-semibold text-white">
                  It&apos;s best practice to include:
                </div>
                <ul className="m-0 p-0 list-none space-y-[5px] text-[12px]">
                  {[
                    { ok: checks.length, text: 'Use 10 - 15 characters' },
                    { ok: checks.number, text: 'Use 1 or more numbers' },
                    { ok: checks.lower, text: 'Use 1 or more English lower case letters' },
                    { ok: checks.upper, text: 'Use 1 or more English upper case letters' },
                    {
                      ok: checks.special,
                      text: 'Use 1 or more special characters (#[]()@$&*?!|.,^/\\+_-)',
                    },
                  ].map((rule) => (
                    <li
                      key={rule.text}
                      className={`flex items-start gap-[8px] ${
                        rule.ok ? 'text-[#e2e8f0]' : 'text-[#94a3b8]'
                      }`}
                    >
                      <span className={rule.ok ? 'text-[#17b26a] font-bold' : 'text-[#94a3b8]'}>
                        {rule.ok ? '✓' : '✕'}
                      </span>
                      <span>{rule.text}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={!allValid}
                onClick={handleComplete}
                className={`w-full h-[48px] rounded-[10px] text-[15px] font-semibold transition-colors ${
                  allValid
                    ? 'bg-[#0b7eff] hover:bg-[#1f8bff] text-white cursor-pointer'
                    : 'bg-[#141c2e] border border-[#2b364d] text-[#64758b] cursor-not-allowed'
                }`}
              >
                Complete
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Desktop Left-Attached Floating Password Requirements Popover + Caret (matches step_73_shot_2.png) */}
      {step === 5 && (passwordFocused || password.length > 0) && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="hidden desktop:block fixed top-[94px] right-[389px] w-[328px] rounded-[12px] bg-[#242e42] border border-white/[0.06] p-[20px] shadow-[0_20px_40px_rgba(0,0,0,0.55)] z-[82]"
        >
          {/* Right-pointing speech-bubble caret aligned to password input */}
          <span
            aria-hidden="true"
            className="absolute -right-[7px] top-[120px] w-[14px] h-[14px] rotate-45 bg-[#242e42] border-t border-r border-white/[0.06]"
          />

          <div className="text-[15px] font-semibold text-white mb-[12px]">
            Password Requirements:
          </div>
          <div className="grid grid-cols-4 gap-[8px] mb-[14px]">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={`h-[5px] rounded-full transition-colors ${
                  i < strengthSegments
                    ? allValid
                      ? 'bg-[#17b26a]'
                      : 'bg-[#f79009]'
                    : 'bg-[#475569]'
                }`}
              />
            ))}
          </div>
          <div className="text-[13px] font-semibold text-white mb-[10px]">
            It&apos;s best practice to include:
          </div>
          <ul className="m-0 p-0 list-none space-y-[7px] text-[12.5px] leading-[18px]">
            {[
              { ok: checks.length, text: 'Use 10 - 15 characters' },
              { ok: checks.number, text: 'Use 1 or more numbers' },
              { ok: checks.lower, text: 'Use 1 or more English lower case letters' },
              { ok: checks.upper, text: 'Use 1 or more English upper case letters' },
              {
                ok: checks.special,
                text: 'Use 1 or more special characters (#[]()@$&*?!|.,^/\\+_-)',
              },
            ].map((rule) => (
              <li
                key={rule.text}
                className={`flex items-start gap-[9px] ${
                  rule.ok ? 'text-white' : 'text-[#94a3b8]'
                }`}
              >
                <span
                  className={`shrink-0 text-[12px] ${
                    rule.ok ? 'text-[#17b26a] font-bold' : 'text-[#94a3b8]'
                  }`}
                >
                  {rule.ok ? '✓' : '✕'}
                </span>
                <span>{rule.text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
};
