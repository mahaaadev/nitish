import React, { useId, useMemo, useState } from 'react';
import { useAppState } from '../context/AppStateContext';
import {
  ChevronDown16Icon,
  TierMedalArtwork,
  XClose24Icon,
  XmcCoinArtwork,
} from '../components/Icons';
import { ConcentricRingsEmptySvg } from '../components/CopyTradingSubViews';
import {
  LOYALTY_TIERS,
  XMC_REWARDS,
  type LoyaltyTier,
  type LoyaltyTierId,
  type XmcRewardItem,
} from '../data/accountHubData';

type TradersClubTab = 'home' | 'dashboard' | 'how-it-works';
type HowItWorksSubTab = 'faq' | 'calculator';
type HistoryRangeOption = 'Last 7 days' | 'Last 30 days' | 'Last 90 days' | 'All History';
type TxFilterPill = 'All' | 'Earned' | 'Expired' | 'Redeemed';

const HISTORY_RANGES: readonly HistoryRangeOption[] = [
  'Last 7 days',
  'Last 30 days',
  'Last 90 days',
  'All History',
] as const;

/* Crisp 14px circular ? tooltip icon matching step_99_shot_1.png & step_103_shot_2.png */
const QuestionCircleIcon: React.FC<{ className?: string }> = ({
  className = 'w-[14px] h-[14px]',
}) => (
  <svg viewBox="0 0 16 16" className={className} fill="none" aria-hidden="true">
    <circle cx="8" cy="8" r="6.6" stroke="currentColor" strokeWidth="1.25" />
    <path
      d="M6.2 6.35C6.35 5.45 7.05 4.9 8.05 4.9C9.05 4.9 9.75 5.5 9.75 6.35C9.75 7.05 9.3 7.5 8.55 7.95C8.1 8.2 7.95 8.45 7.95 9"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
    />
    <circle cx="8" cy="11.15" r="0.75" fill="currentColor" />
  </svg>
);

/* Crisp 15px circular (i) info icon shown on Platinum & Elite journey cards & calculator inputs */
const InfoDotIcon: React.FC<{ className?: string }> = ({ className = 'w-[15px] h-[15px]' }) => (
  <svg viewBox="0 0 16 16" className={className} fill="none" aria-hidden="true">
    <circle cx="8" cy="8" r="6.6" stroke="currentColor" strokeWidth="1.15" />
    <path d="M8 7.3V11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    <circle cx="8" cy="5.1" r="0.75" fill="currentColor" />
  </svg>
);

/* Vivid Multi-Faceted 3D Colored / Monochrome Diamond SVGs for Journey, Statuses Table & Marketplace */
const ColoredTierDiamondSvg: React.FC<{
  tier: 'platinum' | 'elite';
  monochrome?: boolean;
  className?: string;
}> = ({ tier, monochrome = false, className = 'w-[34px] h-[30px]' }) => {
  const isPlatinum = tier === 'platinum';
  const c = monochrome
    ? isPlatinum
      ? ['#cbd5e1', '#e2e8f0', '#f1f5f9', '#94a3b8', '#64748b', '#94a3b8', '#475569']
      : ['#94a3b8', '#cbd5e1', '#e2e8f0', '#64748b', '#475569', '#64748b', '#334155']
    : isPlatinum
      ? ['#60a5fa', '#93c5fd', '#bfdbfe', '#3b82f6', '#2563eb', '#3b82f6', '#1d4ed8']
      : ['#d946ef', '#f0abfc', '#f5d0fe', '#a855f7', '#c026d3', '#9333ea', '#701a75'];

  return (
    <svg viewBox="0 0 44 38" className={`${className} shrink-0 block`} fill="none" aria-hidden="true">
      <polygon points="11,4 33,4 42,14 2,14" fill={c[0]} />
      <polygon points="11,4 15,14 2,14" fill={c[1]} />
      <polygon points="11,4 33,4 29,14 15,14" fill={c[2]} />
      <polygon points="33,4 42,14 29,14" fill={c[3]} />
      <polygon points="2,14 15,14 22,35" fill={c[4]} />
      <polygon points="15,14 29,14 22,35" fill={c[5]} />
      <polygon points="29,14 42,14 22,35" fill={c[6]} />
    </svg>
  );
};

/* Warm 24k Gold Rosette Medal SVG matching live XM Gold Status Icon (step_103_shot_2.png) */
const GoldTierRosetteSvg: React.FC<{ className?: string }> = ({
  className = 'h-[38px] w-auto',
}) => {
  const uid = useId();
  const rosettePath =
    'M40 5.5C44.5 5.5 47.5 9.2 51.5 10.6C55.5 12 60.4 10.8 63.6 14.1C66.8 17.4 66 22.3 68 26.2C70 30.1 74.2 32.8 74.2 37.5C74.2 42.2 70 44.9 68 48.8C66 52.7 66.8 57.6 63.6 60.9C60.4 64.2 55.5 63 51.5 64.4C47.5 65.8 44.5 69.5 40 69.5C35.5 69.5 32.5 65.8 28.5 64.4C24.5 63 19.6 64.2 16.4 60.9C13.2 57.6 14 52.7 12 48.8C10 44.9 5.8 42.2 5.8 37.5C5.8 32.8 10 30.1 12 26.2C14 22.3 13.2 17.4 16.4 14.1C19.6 10.8 24.5 12 28.5 10.6C32.5 9.2 35.5 5.5 40 5.5Z';

  return (
    <svg
      viewBox="0 0 80 100"
      className={`${className} shrink-0 drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]`}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-g-crest`} x1="12" y1="8" x2="68" y2="68" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="24%" stopColor="#fde047" />
          <stop offset="54%" stopColor="#eab308" />
          <stop offset="80%" stopColor="#a16207" />
          <stop offset="100%" stopColor="#facc15" />
        </linearGradient>
        <radialGradient id={`${uid}-g-dish`} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#ca8a04" />
          <stop offset="100%" stopColor="#713f12" />
        </radialGradient>
        <linearGradient id={`${uid}-g-rib`} x1="20" y1="62" x2="58" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a16207" />
          <stop offset="48%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#713f12" />
        </linearGradient>
        <linearGradient id={`${uid}-g-star`} x1="24" y1="20" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="42%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#090d16" />
        </linearGradient>
      </defs>
      <path d="M25 60L18.5 94.5L30.5 87.5L38 94L39.5 64Z" fill={`url(#${uid}-g-rib)`} stroke="#fef08a" strokeWidth="0.6" strokeOpacity="0.65" />
      <path d="M55 60L61.5 94.5L49.5 87.5L42 94L40.5 64Z" fill={`url(#${uid}-g-rib)`} stroke="#fef08a" strokeWidth="0.6" strokeOpacity="0.65" />
      <ellipse cx="40" cy="65" rx="18" ry="6" fill="#000000" opacity="0.35" />
      <path d={rosettePath} fill={`url(#${uid}-g-crest)`} stroke="#fef9c3" strokeOpacity="0.8" strokeWidth="1.2" />
      <circle cx="40" cy="37.5" r="22.5" fill={`url(#${uid}-g-dish)`} stroke="#fef08a" strokeOpacity="0.75" strokeWidth="1.5" />
      <polygon
        points="40,18.5 45.4,30.2 58.2,31.6 48.6,40.3 51.3,53 40,46.4 28.7,53 31.4,40.3 21.8,31.6 34.6,30.2"
        fill={`url(#${uid}-g-star)`}
        stroke="#fef08a"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
    </svg>
  );
};

/* Green Checkmark SVG for Statuses Perks Comparison Table (step_103_shot_2.png) */
const TableGreenCheckSvg: React.FC = () => (
  <svg
    viewBox="0 0 16 16"
    className="w-[15px] h-[15px] text-[#28c77a] mx-auto block"
    fill="none"
    aria-label="Included"
  >
    <path
      d="M13.3 4.3L6.3 11.3L2.7 7.7"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const JourneyTierArtwork: React.FC<{
  tierId: LoyaltyTierId;
  size?: 'sm' | 'md';
  locked?: boolean;
}> = ({ tierId, size = 'md', locked = false }) => {
  if (tierId === 'platinum' || tierId === 'elite') {
    const dimClass = size === 'sm' ? 'w-[38px] h-[34px]' : 'w-[46px] h-[40px]';
    return (
      <ColoredTierDiamondSvg
        tier={tierId}
        monochrome={locked}
        className={`${dimClass} drop-shadow-[0_6px_12px_rgba(0,0,0,0.4)]`}
      />
    );
  }
  const sizeClass = size === 'sm' ? 'h-[40px] w-auto' : 'h-[48px] w-auto';
  if (tierId === 'gold' && !locked) {
    return <GoldTierRosetteSvg className={sizeClass} />;
  }
  return (
    <TierMedalArtwork
      tier={tierId}
      className={`${sizeClass} ${locked ? 'grayscale opacity-90' : ''}`}
    />
  );
};

interface StatusBenefitRow {
  label: string;
  tooltip: string;
  tiers: readonly [boolean, boolean, boolean, boolean, boolean]; // Bronze, Silver, Gold, Platinum, Elite
}

const PRIMARY_BENEFIT_ROWS: readonly StatusBenefitRow[] = [
  {
    label: 'Bonus rewards',
    tooltip: 'Redeem your XM Coins (XMC) directly for trading credit bonuses.',
    tiers: [true, true, true, true, true],
  },
  {
    label: 'Cash rewards',
    tooltip: 'Exchange XM Coins (XMC) for real withdrawable USD cash.',
    tiers: [false, false, true, true, true],
  },
  {
    label: 'Contact Your VIP Account Manager',
    tooltip: 'Direct access to a dedicated personal VIP Relationship Manager.',
    tiers: [false, false, false, true, true],
  },
  {
    label: 'Join Exclusive Promotions',
    tooltip: 'Priority invitations to VIP-only cashback and trading promotions.',
    tiers: [false, false, false, true, true],
  },
  {
    label: 'Earn Up to 3 times More XMC',
    tooltip: 'Accelerated XMC accumulation multiplier on every closed lot.',
    tiers: [false, false, false, false, true],
  },
] as const;

const EXPANDED_BENEFIT_ROWS: readonly StatusBenefitRow[] = [
  {
    label: '24/7 Priority Support',
    tooltip: 'Skip the queue with round-the-clock VIP desk routing.',
    tiers: [false, false, false, false, true],
  },
  {
    label: 'Get Early Access to New Products',
    tooltip: 'Preview new XM platforms, tools, and instruments before public launch.',
    tiers: [false, false, false, false, true],
  },
  {
    label: 'Access Premium VPS',
    tooltip: 'Complimentary ultra-low latency Equinix VPS hosting.',
    tiers: [false, false, false, true, true],
  },
  {
    label: 'Attend Exclusive Events',
    tooltip: 'Invitations to private XM hospitality experiences and global galas.',
    tiers: [false, false, false, true, true],
  },
] as const;

const REWARD_TABLE_ROWS: readonly StatusBenefitRow[] = [
  {
    label: 'Access Premium Market Analysis From Bloomberg Experts',
    tooltip: 'Redeem XMC for institutional market briefings and research.',
    tiers: [false, false, true, true, true],
  },
  {
    label: 'Access Advanced Tradepedia Indicators',
    tooltip: 'Unlock proprietary Avramis & Tradepedia technical indicator suites.',
    tiers: [false, true, true, true, true],
  },
] as const;

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const FAQ_TRADERS_CLUB: readonly FaqItem[] = [
  {
    id: 'tc-join',
    question: 'How do I join the XM Traders Club?',
    answer:
      'All verified XM clients with a funded Real trading account are automatically enrolled at Bronze status and start earning XM Coins (XMC) from their very first qualifying closed trade.',
  },
  {
    id: 'tc-upgrade',
    question: 'How do I upgrade my XM Traders Club status?',
    answer:
      'Status upgrades occur automatically once you meet the rolling trading volume requirement (and deposit requirement for Platinum $50,000 / Elite $100,000) across your Real trading accounts.',
  },
  {
    id: 'tc-differ',
    question: 'How do XM Traders Club statuses differ?',
    answer:
      'Higher statuses (Bronze, Silver, Gold, Platinum, and Elite) multiply the XMC you earn per standard lot up to 3× and unlock withdrawable cash rewards, free VPS, VIP account managers, and exclusive Marketplace perks.',
  },
  {
    id: 'tc-lose',
    question: 'Can I lose my XM Traders Club status?',
    answer:
      'Each status is maintained by meeting its qualifying trading volume within the evaluation period. If volume falls below the threshold, your status adjusts by one tier at the end of the cycle.',
  },
  {
    id: 'tc-gold-plat',
    question:
      'How can I know how many lots I need to trade to be promoted from Gold to Platinum status?',
    answer:
      'Platinum requires $50,000,000 in qualifying trading volume and $50,000 net deposits. You can track your exact remaining USD volume in real time on the XM Traders Club Home status card.',
  },
] as const;

const FAQ_REWARDS: readonly FaqItem[] = [
  {
    id: 'rw-worth',
    question: 'What is XMC worth?',
    answer:
      'XM Coins (XMC) can be redeemed in the Marketplace for trading bonuses, withdrawable cash (from Gold status and above), or premium trading tools and analysis.',
  },
  {
    id: 'rw-earn',
    question: 'How do I earn XM Coins (XMC)?',
    answer:
      'You earn XMC automatically on closed Real account positions held for more than 5 minutes, scaled by instrument contract value, cash-to-bonus equity ratio, and your XM Traders Club status.',
  },
  {
    id: 'rw-redeem',
    question: 'How do I redeem XMC for bonus or cash?',
    answer:
      'Click Redeem Now on your XM Traders Club Balance card or open the Marketplace to exchange available XMC instantly into your chosen Real trading account or XM Wallet.',
  },
] as const;

const CALC_SYMBOLS = [
  { symbol: 'EURUSD#', baseXmcPerLot: 10 },
  { symbol: 'GOLD.i#', baseXmcPerLot: 16 },
  { symbol: 'GBPUSD#', baseXmcPerLot: 11 },
  { symbol: 'BTCUSD#', baseXmcPerLot: 12 },
  { symbol: 'US100Cash#', baseXmcPerLot: 9 },
] as const;

const CALC_ACCOUNT_TYPES = ['Ultra Low Standard', 'Standard', 'Ultra Low Micro', 'Shares'] as const;

export const TradersClubPage: React.FC = () => {
  const {
    selectedAccount,
    accounts,
    realTradingVolumeUsd,
    addAccountCredit,
    addTransaction,
    showToast,
  } = useAppState();

  const [activeTab, setActiveTab] = useState<TradersClubTab>('home');
  const [howItWorksTab, setHowItWorksTab] = useState<HowItWorksSubTab>('faq');
  const [inspectedTierId, setInspectedTierId] = useState<LoyaltyTierId | null>(null);
  const [activeTooltip, setActiveTooltip] = useState<'balance' | 'current' | 'target' | null>(null);
  const [tableExpanded, setTableExpanded] = useState<boolean>(false);
  const [spentXmc, setSpentXmc] = useState<number>(0);

  // Dashboard Tab Dropdowns & Filter Pills (Matches step_101_shot_1.png)
  const [xmcHistRange, setXmcHistRange] = useState<HistoryRangeOption>('Last 7 days');
  const [txHistRange, setTxHistRange] = useState<HistoryRangeOption>('Last 7 days');
  const [openRangeMenu, setOpenRangeMenu] = useState<'xmc' | 'tx' | null>(null);
  const [txFilter, setTxFilter] = useState<TxFilterPill>('All');
  const [redemptionLog, setRedemptionLog] = useState<
    { id: string; title: string; xmc: number; date: string }[]
  >([]);

  // FAQ Accordions (Matches step_101_shot_2.png & step_101_shot_3.png)
  const [clubGroupOpen, setClubGroupOpen] = useState<boolean>(true);
  const [rewardsGroupOpen, setRewardsGroupOpen] = useState<boolean>(true);
  const [openFaqIds, setOpenFaqIds] = useState<string[]>([]);

  // XMC Calculator State (Matches step_103_shot_1.png)
  const [calcStatusId, setCalcStatusId] = useState<LoyaltyTierId>('bronze');
  const [calcAccountType, setCalcAccountType] =
    useState<(typeof CALC_ACCOUNT_TYPES)[number]>('Ultra Low Standard');
  const [calcSymbol, setCalcSymbol] = useState<string>('');
  const [calcLotsInput, setCalcLotsInput] = useState<string>('');
  const [calcBalanceInput, setCalcBalanceInput] = useState<string>('$10,227.23');
  const [calcBonusInput, setCalcBonusInput] = useState<string>('$0');

  // Marketplace 312px Left Push-Drawer (Matches step_103_shot_3.png & step_105_shot_1.png)
  const [marketplaceOpen, setMarketplaceOpen] = useState<boolean>(false);

  const currentVolume = realTradingVolumeUsd;
  const earnedXmc = Math.floor((currentVolume / 100_000) * 10);
  const xmcBalance = Math.max(0, earnedXmc - spentXmc);
  const targetVolume = 1_000_000;
  const progressPct = Math.min(100, (currentVolume / targetVolume) * 100);

  const inspectedTier: LoyaltyTier | null = useMemo(
    () => (inspectedTierId ? LOYALTY_TIERS.find((t) => t.id === inspectedTierId) ?? null : null),
    [inspectedTierId]
  );

  // Compute XMC* You'll Earn on XMC Calculator (0 when empty matching step_103_shot_1.png)
  const calculatedXmc = useMemo(() => {
    const lots = parseFloat(calcLotsInput);
    if (!Number.isFinite(lots) || lots <= 0) return 0;
    const tierObj = LOYALTY_TIERS.find((t) => t.id === calcStatusId) ?? LOYALTY_TIERS[0];
    const tierMult = tierObj.xmcPerLot / 10;
    const symMeta =
      CALC_SYMBOLS.find((s) => s.symbol === calcSymbol) ?? CALC_SYMBOLS[0];
    const acctMult = calcAccountType.includes('Ultra Low') ? 0.5 : 1;
    const bal = parseFloat(calcBalanceInput.replace(/[^0-9.]/g, '')) || 0;
    const bon = parseFloat(calcBonusInput.replace(/[^0-9.]/g, '')) || 0;
    const cashRatio = bal + bon > 0 ? bal / (bal + bon) : 1;
    return Number((lots * symMeta.baseXmcPerLot * tierMult * acctMult * cashRatio).toFixed(2));
  }, [calcAccountType, calcBalanceInput, calcBonusInput, calcLotsInput, calcStatusId, calcSymbol]);

  const toggleFaqItem = (id: string) => {
    setOpenFaqIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleRedeem = (reward: XmcRewardItem) => {
    if (xmcBalance < reward.xmcCost) {
      showToast(
        `You need ${reward.xmcCost} XMC to redeem ${reward.title}. Trade on a Real account to earn XMC.`
      );
      return;
    }
    const targetRealAcc =
      selectedAccount.accountType === 'Real'
        ? selectedAccount
        : accounts.find((a) => a.accountType === 'Real') ?? selectedAccount;

    setSpentXmc((prev) => prev + reward.xmcCost);
    setRedemptionLog((prev) => [
      {
        id: `rdm-${Date.now()}`,
        title: reward.title,
        xmc: reward.xmcCost,
        date: 'Just now',
      },
      ...prev,
    ]);

    if (reward.id === 'credit-bonus') {
      addAccountCredit(targetRealAcc.id, 100, 'XM Traders Club Credit Bonus');
      showToast(`+$100.00 Trading Credit Bonus added to #${targetRealAcc.id}!`);
      return;
    }
    if (reward.id === 'cash-bonus') {
      addTransaction({
        type: 'Deposit',
        method: 'XM Traders Club Cash Redemption',
        amount: '+$100.00',
        status: 'Completed',
        accountId: targetRealAcc.id,
      });
      showToast(`+$100.00 Withdrawable Cash credited to #${targetRealAcc.id}!`);
      return;
    }
    showToast(`${reward.title} redeemed for ${reward.xmcCost} XMC!`);
  };

  const tabs: { id: TradersClubTab; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'how-it-works', label: 'How It Works' },
  ];

  return (
    <div className="w-full max-w-[960px] mx-auto px-[16px] desktop:px-0 pb-[56px] relative">
      {/* Sticky Page Heading & 3 Underline Tabs (Matches step_99_shot_1.png & step_101.json: x=156, y=129, h=30) */}
      <div className="sticky top-0 z-20 bg-[#101729] pt-[16px]">
        <h1 className="text-[22px] font-bold leading-[30px] tracking-[-0.015em] text-white m-0">
          XM Traders Club
        </h1>

        <div
          role="tablist"
          aria-label="XM Traders Club navigation"
          className="mt-[12px] inline-flex items-center gap-[16px] border-b border-[#1d263a] overflow-x-auto no-scrollbar max-w-full"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(tab.id);
                  setOpenRangeMenu(null);
                }}
                className={`h-[30px] shrink-0 pb-[8px] text-[13.5px] transition-colors cursor-pointer border-b-[2px] -mb-[1px] ${
                  active
                    ? 'text-white font-semibold border-[#2e90fa]'
                    : 'text-[#8e9bb0] hover:text-white font-medium border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ===================================================================
          TAB 1: HOME (1:1 Pixel Match to step_99_shot_1.png, step_99_shot_2.png & step_103_shot_2.png)
         =================================================================== */}
      {activeTab === 'home' && (
        <div className="mt-[20px]">
          {/* Intro Copy */}
          <h2 className="text-[15px] font-semibold leading-[22px] text-white m-0">
            The more you trade, the more you earn
          </h2>
          <p className="mt-[10px] mb-0 text-[13px] leading-[20px] text-[#cbd5e1] max-w-[790px]">
            Welcome to XM Traders Club! Earn XM Coins (XMC) with every trade and redeem them for
            withdrawable cash, trading bonuses, or exclusive{' '}
            <button
              type="button"
              onClick={() => setMarketplaceOpen(true)}
              className="text-inherit hover:text-white underline-offset-2 hover:underline bg-transparent border-0 p-0 font-normal cursor-pointer"
            >
              Marketplace
            </button>{' '}
            rewards.
          </p>

          {/* 2-Column Hero Row */}
          <div className="mt-[20px] grid grid-cols-1 desktop:grid-cols-12 gap-[16px]">
            {/* Left Balance Card (desktop:col-span-4, #364154) */}
            <div className="desktop:col-span-4 rounded-[24px] bg-[#364154] p-[22px] flex flex-col justify-between min-h-[252px] relative">
              <div>
                <XmcCoinArtwork />

                <div className="mt-[14px]">
                  <div className="flex items-center gap-[5px] relative">
                    <span className="text-[12.5px] font-normal text-[#cbd5e1] leading-[18px]">
                      Balance
                    </span>
                    <button
                      type="button"
                      aria-label="About XMC Balance"
                      onClick={() =>
                        setActiveTooltip((prev) => (prev === 'balance' ? null : 'balance'))
                      }
                      className="text-[#cbd5e1]/80 hover:text-white transition-colors cursor-pointer"
                    >
                      <QuestionCircleIcon />
                    </button>
                    {activeTooltip === 'balance' && (
                      <div className="absolute left-0 top-[22px] z-30 w-[220px] rounded-[10px] bg-[#101729] border border-[#2a3650] px-[10px] py-[8px] text-[11px] leading-[16px] text-[#cbd5e1] shadow-xl">
                        XM Coins (XMC) accumulate automatically on closed qualifying Real account
                        trades.
                      </div>
                    )}
                  </div>

                  <div className="mt-[4px] flex items-baseline gap-[6px]">
                    <span className="text-[28px] font-bold text-white leading-none tabular-nums">
                      {xmcBalance}
                    </span>
                    <span className="text-[12.5px] font-medium text-[#cbd5e1]">XMC</span>
                  </div>
                </div>
              </div>

              <div className="mt-[16px]">
                <div className="text-[11.5px] text-[#94a3b8] mb-[12px]">
                  Redeem for cash or bonus
                </div>
                {xmcBalance > 0 ? (
                  <button
                    type="button"
                    onClick={() => setMarketplaceOpen(true)}
                    className="w-full h-[48px] rounded-[10px] bg-[#0b7eff] hover:bg-[#2e90fa] text-white text-[14px] font-semibold transition-colors cursor-pointer"
                  >
                    Redeem Now
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled
                    onClick={() => setMarketplaceOpen(true)}
                    className="w-full h-[48px] rounded-[10px] border border-[#556277] bg-transparent text-[#6f7d94] text-[14px] font-semibold cursor-not-allowed"
                  >
                    Redeem Now
                  </button>
                )}
              </div>
            </div>

            {/* Right Warm Metallic Bronze Hero Card (desktop:col-span-8) */}
            <div
              className="desktop:col-span-8 rounded-[24px] p-[24px] desktop:px-[28px] desktop:py-[24px] relative overflow-hidden flex items-center justify-between gap-[16px] min-h-[252px]"
              style={{
                background:
                  'radial-gradient(circle at 82% 50%, rgba(212, 152, 114, 0.24) 0%, rgba(153, 101, 71, 0) 54%), linear-gradient(125deg, #3c2b21 0%, #6d4732 45%, #996547 100%)',
              }}
            >
              {/* Left Status + Bronze->Silver Progress Column */}
              <div className="flex-1 min-w-0 max-w-[385px] flex flex-col justify-between self-stretch z-10">
                <div>
                  <div className="text-[12.5px] text-[#e5d5cb] leading-[18px]">Your Status in</div>
                  <div className="text-[13.5px] font-semibold text-white leading-[20px] mt-[1px]">
                    XM Traders Club
                  </div>
                  <div className="text-[30px] font-bold text-white leading-[36px] mt-[8px] tracking-[-0.015em]">
                    Bronze
                  </div>
                </div>

                {/* Progress Bar with Bronze -> Silver Medallions */}
                <div className="my-[16px] flex items-center">
                  <div className="relative z-10 shrink-0">
                    <TierMedalArtwork tier="bronze" className="h-[32px] w-auto" />
                  </div>
                  <div className="flex-1 h-[8px] rounded-full bg-[#2a1d17]/55 -mx-[14px] overflow-hidden relative">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${progressPct}%`,
                        background: 'linear-gradient(90deg, #dea485 0%, #a6b6ca 100%)',
                      }}
                    />
                  </div>
                  <div className="relative z-10 shrink-0">
                    <TierMedalArtwork tier="silver" className="h-[32px] w-auto grayscale" />
                  </div>
                </div>

                {/* Current vs Target Trading Volume */}
                <div className="flex items-end justify-between gap-[12px]">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveTooltip((prev) => (prev === 'current' ? null : 'current'))
                      }
                      className="flex items-center gap-[5px] text-[11px] text-[#e5d5cb]/85 hover:text-white transition-colors cursor-pointer"
                    >
                      <QuestionCircleIcon className="w-[13px] h-[13px] shrink-0" />
                      <span>Current Trading Volume</span>
                    </button>
                    {activeTooltip === 'current' && (
                      <div className="absolute left-0 bottom-[46px] z-30 w-[210px] rounded-[10px] bg-[#101729] border border-[#2a3650] px-[10px] py-[8px] text-[11px] leading-[15px] text-[#cbd5e1] shadow-xl">
                        Rolling qualifying USD notional volume across your Real accounts.
                      </div>
                    )}
                    <div className="text-[16px] font-bold text-white leading-[22px] mt-[4px] tabular-nums">
                      ${currentVolume.toLocaleString('en-US')}
                    </div>
                  </div>

                  <div className="text-right relative">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveTooltip((prev) => (prev === 'target' ? null : 'target'))
                      }
                      className="flex items-center justify-end gap-[5px] text-[11px] text-[#e5d5cb]/85 hover:text-white transition-colors cursor-pointer ml-auto"
                    >
                      <span>Target Trading Volume</span>
                      <QuestionCircleIcon className="w-[13px] h-[13px] shrink-0" />
                    </button>
                    {activeTooltip === 'target' && (
                      <div className="absolute right-0 bottom-[46px] z-30 w-[210px] rounded-[10px] bg-[#101729] border border-[#2a3650] px-[10px] py-[8px] text-[11px] leading-[15px] text-[#cbd5e1] shadow-xl text-left">
                        Reach $1,000,000 in notional volume to unlock Silver status.
                      </div>
                    )}
                    <div className="text-[16px] font-bold text-white leading-[22px] mt-[4px] tabular-nums">
                      ${targetVolume.toLocaleString('en-US')}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Huge 3D Bronze Medal (official 160.59x202 bronze-status.webp) */}
              <div className="shrink-0 z-10 hidden sm:flex items-center justify-center pr-[4px]">
                <TierMedalArtwork
                  tier="bronze"
                  variant="status"
                  className="h-[192px] w-auto drop-shadow-[0_14px_24px_rgba(0,0,0,0.45)]"
                />
              </div>
            </div>
          </div>

          {/* Your XM Traders Club Journey Card (Matches step_99_shot_1.png) */}
          <section
            aria-label="Your XM Traders Club Journey"
            className="mt-[18px] rounded-[24px] bg-[#161e31] p-[22px] desktop:p-[24px]"
          >
            <div className="flex items-center justify-between gap-[12px]">
              <h3 className="text-[14.5px] font-semibold text-white m-0">
                Your XM Traders Club Journey
              </h3>
              <button
                type="button"
                onClick={() => setActiveTab('how-it-works')}
                className="w-[121.5px] h-[40px] rounded-[8px] bg-[#2c374f] hover:bg-[#364461] text-white text-[13px] font-semibold transition-colors cursor-pointer shrink-0 inline-flex items-center justify-center"
              >
                How It Works
              </button>
            </div>

            {/* Desktop 5 Connected Tier Cards with Horizontal Connector Bars */}
            <div className="hidden sm:flex items-center mt-[20px]">
              {LOYALTY_TIERS.map((tier, idx) => {
                const isBronzeActive = tier.id === 'bronze';
                const isInspected = inspectedTierId === tier.id;
                const isDiamond = tier.iconStyle === 'diamond';

                return (
                  <React.Fragment key={tier.id}>
                    <button
                      type="button"
                      onClick={() =>
                        setInspectedTierId((prev) => (prev === tier.id ? null : tier.id))
                      }
                      className={`relative flex-1 min-w-0 h-[152px] rounded-[18px] px-[10px] py-[16px] flex flex-col items-center justify-center transition-all cursor-pointer ${
                        isBronzeActive
                          ? 'bg-[#1d2538] border-2 border-[#dea485]'
                          : isInspected
                            ? 'bg-[#222c44] border-2 border-[#2e90fa]'
                            : 'bg-[#1d2538] border border-transparent hover:bg-[#232d45] hover:border-[#344260]'
                      }`}
                    >
                      {tier.hasInfoDot && (
                        <span
                          className="absolute top-[11px] right-[11px] text-[#64758b]"
                          title={`${tier.name} Tier Requirements`}
                        >
                          <InfoDotIcon />
                        </span>
                      )}

                      <div className="h-[56px] flex items-center justify-center">
                        <JourneyTierArtwork tierId={tier.id} locked={!isBronzeActive} />
                      </div>

                      <span
                        className={`mt-[8px] text-[14px] font-semibold leading-[20px] ${
                          isBronzeActive ? 'text-white' : 'text-[#8e9bb0]'
                        } ${
                          isDiamond
                            ? 'underline decoration-[#64758b]/60 underline-offset-[4px]'
                            : ''
                        }`}
                      >
                        {tier.name}
                      </span>

                      {tier.shortVolumeLabel ? (
                        <span className="mt-[3px] text-[11px] font-medium text-[#64758b] tabular-nums">
                          {tier.shortVolumeLabel}
                        </span>
                      ) : (
                        <span className="mt-[3px] h-[16px]" aria-hidden="true" />
                      )}
                    </button>

                    {idx < LOYALTY_TIERS.length - 1 && (
                      <div
                        className="w-[24px] desktop:w-[44px] h-[5px] rounded-full bg-[#36435a] shrink-0 mx-[4px]"
                        aria-hidden="true"
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            {/* Mobile 2-Col Fallback Grid */}
            <div className="sm:hidden grid grid-cols-2 gap-[10px] mt-[16px]">
              {LOYALTY_TIERS.map((tier) => {
                const isBronzeActive = tier.id === 'bronze';
                const isInspected = inspectedTierId === tier.id;
                return (
                  <button
                    key={`mob-${tier.id}`}
                    type="button"
                    onClick={() =>
                      setInspectedTierId((prev) => (prev === tier.id ? null : tier.id))
                    }
                    className={`relative h-[132px] rounded-[16px] p-[12px] flex flex-col items-center justify-center transition-all cursor-pointer ${
                      isBronzeActive
                        ? 'bg-[#1d2538] border-2 border-[#dea485]'
                        : isInspected
                          ? 'bg-[#222c44] border-2 border-[#2e90fa]'
                          : 'bg-[#1d2538] border border-white/[0.04]'
                    }`}
                  >
                    {tier.hasInfoDot && (
                      <span className="absolute top-[9px] right-[9px] text-[#64758b]">
                        <InfoDotIcon className="w-[14px] h-[14px]" />
                      </span>
                    )}
                    <JourneyTierArtwork tierId={tier.id} size="sm" locked={!isBronzeActive} />
                    <span
                      className={`mt-[6px] text-[13.5px] font-semibold ${
                        isBronzeActive ? 'text-white' : 'text-[#8e9bb0]'
                      }`}
                    >
                      {tier.name}
                    </span>
                    {tier.shortVolumeLabel && (
                      <span className="text-[11px] text-[#64758b] tabular-nums">
                        {tier.shortVolumeLabel}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* On-demand Tier Details Strip */}
            {inspectedTier && (
              <div className="mt-[16px] rounded-[16px] bg-[#101729] border border-[#26324d] p-[16px] flex flex-col gap-[10px]">
                <div className="flex flex-wrap items-center justify-between gap-[10px]">
                  <div className="flex items-center gap-[10px]">
                    <span className="text-[15px] font-bold text-white">
                      {inspectedTier.name} Status
                    </span>
                    <span
                      className="px-[9px] py-[2px] rounded-full text-[11px] font-semibold"
                      style={{
                        backgroundColor: inspectedTier.badgeBg,
                        color: inspectedTier.badgeText,
                      }}
                    >
                      {inspectedTier.volumeLabel} Volume
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectedTierId(null)}
                    className="text-[12px] text-[#94a3b8] hover:text-white cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                <p className="text-[12.5px] text-[#94a3b8] m-0">{inspectedTier.summary}</p>
              </div>
            )}
          </section>

          {/* 2-Column History Cards (Matches step_99_shot_2.png: Concentric Rings + "There's nothing here yet." + "View All") */}
          <div className="mt-[18px] grid grid-cols-1 desktop:grid-cols-2 gap-[16px]">
            {/* XMC History */}
            <div className="rounded-[20px] bg-[#161e31] p-[24px] flex flex-col justify-between min-h-[410px]">
              <div className="flex items-center justify-between gap-[12px]">
                <h3 className="text-[15px] font-semibold text-white m-0">XMC History</h3>
                <span className="text-[13px] text-[#94a3b8]">Last 7 days</span>
              </div>
              <div className="flex-1 flex flex-col items-center justify-center py-[32px] text-center">
                <ConcentricRingsEmptySvg size={148} />
                <p className="mt-[22px] text-[13.5px] text-[#94a3b8] m-0">
                  There&apos;s nothing here yet.
                </p>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveTab('dashboard')}
                  className="text-[13px] font-semibold text-[#2e90fa] hover:text-[#53b1fd] transition-colors cursor-pointer"
                >
                  View All
                </button>
              </div>
            </div>

            {/* Transaction History */}
            <div className="rounded-[20px] bg-[#161e31] p-[24px] flex flex-col justify-between min-h-[410px]">
              <div className="flex items-center justify-between gap-[12px]">
                <h3 className="text-[15px] font-semibold text-white m-0">Transaction History</h3>
                <span className="text-[13px] text-[#94a3b8]">Last 7 days</span>
              </div>
              <div className="flex-1 flex flex-col items-center justify-center py-[32px] text-center">
                <ConcentricRingsEmptySvg size={148} />
                <p className="mt-[22px] text-[13.5px] text-[#94a3b8] m-0">
                  There&apos;s nothing here yet.
                </p>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveTab('dashboard')}
                  className="text-[13px] font-semibold text-[#2e90fa] hover:text-[#53b1fd] transition-colors cursor-pointer"
                >
                  View All
                </button>
              </div>
            </div>
          </div>

          {/* XM Traders Club Statuses 5-Tier Perks Comparison Table (Matches step_99_shot_2.png & step_103_shot_2.png) */}
          <section
            aria-label="XM Traders Club Statuses"
            className="mt-[18px] rounded-[20px] bg-[#161e31] overflow-hidden"
          >
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse">
                <thead>
                  <tr className="h-[76px] border-b border-[#232d45]">
                    <th className="w-[34%] pl-[24px] pr-[12px] text-left text-[15px] font-semibold text-white">
                      XM Traders Club Statuses
                    </th>
                    <th className="w-[13.2%] text-center">
                      <div className="inline-flex items-center justify-center">
                        <TierMedalArtwork tier="bronze" className="h-[38px] w-auto" />
                      </div>
                    </th>
                    <th className="w-[13.2%] text-center">
                      <div className="inline-flex items-center justify-center">
                        <TierMedalArtwork tier="silver" className="h-[38px] w-auto" />
                      </div>
                    </th>
                    <th className="w-[13.2%] text-center">
                      <div className="inline-flex items-center justify-center">
                        <GoldTierRosetteSvg className="h-[38px] w-auto" />
                      </div>
                    </th>
                    <th className="w-[13.2%] text-center">
                      <div className="inline-flex items-center justify-center">
                        <ColoredTierDiamondSvg tier="platinum" className="w-[36px] h-[32px]" />
                      </div>
                    </th>
                    <th className="w-[13.2%] text-center pr-[12px]">
                      <div className="inline-flex items-center justify-center">
                        <ColoredTierDiamondSvg tier="elite" className="w-[36px] h-[32px]" />
                      </div>
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {/* Row 1: Trading volume required */}
                  <tr className="h-[68px] border-b border-[#232d45]">
                    <td className="pl-[24px] pr-[12px] text-[13.5px] leading-[19px] text-[#e2e8f0]">
                      <span>Trading volume required to enter and keep the status</span>{' '}
                      <span
                        title="Rolling notional trading volume in USD across Real accounts"
                        className="inline-flex align-middle text-[#94a3b8] ml-[2px]"
                      >
                        <QuestionCircleIcon className="w-[13.5px] h-[13.5px]" />
                      </span>
                    </td>
                    <td className="text-center text-[13.5px] font-semibold text-white" />
                    <td className="text-center text-[13.5px] font-semibold text-white tabular-nums">
                      $1,000,000
                    </td>
                    <td className="text-center text-[13.5px] font-semibold text-white tabular-nums">
                      $10,000,000
                    </td>
                    <td className="text-center text-[13.5px] font-semibold text-white tabular-nums">
                      $50,000,000
                    </td>
                    <td className="text-center pr-[12px] text-[13.5px] font-semibold text-white tabular-nums">
                      $200,000,000
                    </td>
                  </tr>

                  {/* Row 2: Deposit requirement */}
                  <tr className="h-[56px] border-b border-[#232d45]">
                    <td className="pl-[24px] pr-[12px] text-[13.5px] text-[#e2e8f0]">
                      <span className="inline-flex items-center gap-[5px]">
                        <span>Deposit requirement</span>
                        <span
                          title="Minimum net deposit requirement for VIP diamond tiers"
                          className="text-[#94a3b8] inline-flex"
                        >
                          <QuestionCircleIcon className="w-[13.5px] h-[13.5px]" />
                        </span>
                      </span>
                    </td>
                    <td />
                    <td />
                    <td />
                    <td className="text-center text-[13.5px] font-semibold text-white tabular-nums">
                      $50,000
                    </td>
                    <td className="text-center pr-[12px] text-[13.5px] font-semibold text-white tabular-nums">
                      $100,000
                    </td>
                  </tr>

                  {/* Section Subheader Band: Benefits */}
                  <tr className="h-[38px] bg-[#242e42] text-[12px] font-medium text-[#94a3b8]">
                    <td className="pl-[24px]">Benefits</td>
                    <td className="text-center">Bronze</td>
                    <td className="text-center">Silver</td>
                    <td className="text-center">Gold</td>
                    <td className="text-center">Platinum</td>
                    <td className="text-center pr-[12px]">Elite</td>
                  </tr>

                  {/* Primary Benefits Rows */}
                  {PRIMARY_BENEFIT_ROWS.map((row) => (
                    <tr key={row.label} className="h-[54px] border-b border-[#232d45]">
                      <td className="pl-[24px] pr-[12px] text-[13.5px] text-[#e2e8f0]">
                        <span className="inline-flex items-center gap-[5px]">
                          <span>{row.label}</span>
                          <span title={row.tooltip} className="text-[#94a3b8] inline-flex">
                            <QuestionCircleIcon className="w-[13.5px] h-[13.5px]" />
                          </span>
                        </span>
                      </td>
                      {row.tiers.map((included, idx) => (
                        <td
                          key={idx}
                          className={`text-center ${idx === 4 ? 'pr-[12px]' : ''}`}
                        >
                          {included ? <TableGreenCheckSvg /> : null}
                        </td>
                      ))}
                    </tr>
                  ))}

                  {/* Expanded Benefits + Rewards Section when Show More is clicked */}
                  {tableExpanded && (
                    <>
                      {EXPANDED_BENEFIT_ROWS.map((row) => (
                        <tr key={row.label} className="h-[54px] border-b border-[#232d45]">
                          <td className="pl-[24px] pr-[12px] text-[13.5px] text-[#e2e8f0]">
                            <span className="inline-flex items-center gap-[5px]">
                              <span>{row.label}</span>
                              <span title={row.tooltip} className="text-[#94a3b8] inline-flex">
                                <QuestionCircleIcon className="w-[13.5px] h-[13.5px]" />
                              </span>
                            </span>
                          </td>
                          {row.tiers.map((included, idx) => (
                            <td
                              key={idx}
                              className={`text-center ${idx === 4 ? 'pr-[12px]' : ''}`}
                            >
                              {included ? <TableGreenCheckSvg /> : null}
                            </td>
                          ))}
                        </tr>
                      ))}

                      <tr className="h-[38px] bg-[#242e42] text-[12px] font-medium text-[#94a3b8]">
                        <td className="pl-[24px]">Rewards</td>
                        <td className="text-center">Bronze</td>
                        <td className="text-center">Silver</td>
                        <td className="text-center">Gold</td>
                        <td className="text-center">Platinum</td>
                        <td className="text-center pr-[12px]">Elite</td>
                      </tr>

                      {REWARD_TABLE_ROWS.map((row) => (
                        <tr key={row.label} className="h-[56px] border-b border-[#232d45]">
                          <td className="pl-[24px] pr-[12px] text-[13.5px] text-[#e2e8f0]">
                            <span>{row.label}</span>{' '}
                            <span
                              title={row.tooltip}
                              className="text-[#94a3b8] inline-flex align-middle ml-[2px]"
                            >
                              <QuestionCircleIcon className="w-[13.5px] h-[13.5px]" />
                            </span>
                          </td>
                          {row.tiers.map((included, idx) => (
                            <td
                              key={idx}
                              className={`text-center ${idx === 4 ? 'pr-[12px]' : ''}`}
                            >
                              {included ? <TableGreenCheckSvg /> : null}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </>
                  )}
                </tbody>
              </table>
            </div>

            {/* Centered Show More / Show Less Footer (103.7x24 matching step_101.json) */}
            <div className="py-[18px] flex justify-center">
              <button
                type="button"
                onClick={() => setTableExpanded((prev) => !prev)}
                className="h-[24px] inline-flex items-center gap-[6px] text-[13.5px] font-semibold text-[#2e90fa] hover:text-[#53b1fd] transition-colors cursor-pointer"
              >
                <span>{tableExpanded ? 'Show Less' : 'Show More'}</span>
                <ChevronDown16Icon
                  className={`w-[16px] h-[16px] transition-transform ${
                    tableExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>
          </section>
        </div>
      )}

      {/* ===================================================================
          TAB 2: DASHBOARD (1:1 Match to step_101_shot_1.png & step_101.json)
         =================================================================== */}
      {activeTab === 'dashboard' && (
        <div className="mt-[20px] flex flex-col gap-[16px]">
          <div className="grid grid-cols-1 desktop:grid-cols-12 gap-[16px]">
            {/* Left 5-col XMC Balance Card */}
            <div className="desktop:col-span-5 rounded-[20px] bg-[#161e31] p-[24px] min-h-[430px] flex flex-col">
              <div className="flex items-center justify-between gap-[12px]">
                <h2 className="text-[15px] font-semibold text-white m-0">XMC Balance</h2>
                <span className="text-[13.5px] text-[#94a3b8]">All History</span>
              </div>

              <div className="flex-1 flex flex-col items-center justify-center py-[32px] text-center">
                <ConcentricRingsEmptySvg size={148} />
                <p className="mt-[22px] text-[13.5px] text-[#94a3b8] m-0">
                  There&apos;s nothing here yet.
                </p>
              </div>
            </div>

            {/* Right 7-col XMC History Card */}
            <div className="desktop:col-span-7 rounded-[20px] bg-[#161e31] p-[24px] min-h-[430px] flex flex-col">
              <div className="flex items-center justify-between gap-[12px]">
                <h2 className="text-[15px] font-semibold text-white m-0">XMC History</h2>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenRangeMenu((prev) => (prev === 'xmc' ? null : 'xmc'))
                    }
                    className="h-[36px] px-[14px] rounded-[8px] border border-[#334155] bg-[#101729] text-white text-[13px] font-medium inline-flex items-center gap-[8px] cursor-pointer"
                  >
                    <span>{xmcHistRange}</span>
                    <ChevronDown16Icon
                      className={`w-[15px] h-[15px] text-[#cbd5e1] transition-transform ${
                        openRangeMenu === 'xmc' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {openRangeMenu === 'xmc' && (
                    <div className="absolute right-0 top-[42px] z-30 w-[164px] rounded-[12px] bg-[#243046] border border-white/[0.08] shadow-2xl py-[4px]">
                      {HISTORY_RANGES.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setXmcHistRange(opt);
                            setOpenRangeMenu(null);
                          }}
                          className="w-full h-[38px] px-[14px] text-left text-[13px] text-white hover:bg-white/[0.06] flex items-center justify-between cursor-pointer"
                        >
                          <span>{opt}</span>
                          {xmcHistRange === opt && (
                            <span className="text-[#47cd89] font-bold">✓</span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex-1 flex flex-col items-center justify-center py-[32px] text-center">
                <ConcentricRingsEmptySvg size={148} />
                <p className="mt-[22px] text-[13.5px] text-[#94a3b8] m-0">
                  There&apos;s nothing here yet.
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Full-Width Transaction History Card */}
          <div className="rounded-[20px] bg-[#161e31] p-[24px] min-h-[380px] flex flex-col">
            <div className="flex items-center justify-between gap-[12px]">
              <h2 className="text-[15px] font-semibold text-white m-0">Transaction History</h2>

              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenRangeMenu((prev) => (prev === 'tx' ? null : 'tx'))
                  }
                  className="h-[36px] px-[14px] rounded-[8px] border border-[#334155] bg-[#101729] text-white text-[13px] font-medium inline-flex items-center gap-[8px] cursor-pointer"
                >
                  <span>{txHistRange}</span>
                  <ChevronDown16Icon
                    className={`w-[15px] h-[15px] text-[#cbd5e1] transition-transform ${
                      openRangeMenu === 'tx' ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {openRangeMenu === 'tx' && (
                  <div className="absolute right-0 top-[42px] z-30 w-[164px] rounded-[12px] bg-[#243046] border border-white/[0.08] shadow-2xl py-[4px]">
                    {HISTORY_RANGES.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setTxHistRange(opt);
                          setOpenRangeMenu(null);
                        }}
                        className="w-full h-[38px] px-[14px] text-left text-[13px] text-white hover:bg-white/[0.06] flex items-center justify-between cursor-pointer"
                      >
                        <span>{opt}</span>
                        {txHistRange === opt && (
                          <span className="text-[#47cd89] font-bold">✓</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Filter Pills: All | Earned | Expired | Redeemed */}
            <div className="mt-[14px] flex items-center gap-[6px] flex-wrap">
              {(['All', 'Earned', 'Expired', 'Redeemed'] as const).map((pill) => {
                const active = txFilter === pill;
                return (
                  <button
                    key={pill}
                    type="button"
                    onClick={() => setTxFilter(pill)}
                    className={`h-[28px] px-[14px] rounded-full text-[12px] font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#f8f9fd] text-[#0c111d]'
                        : 'bg-[#222c42] text-[#94a3b8] hover:text-white'
                    }`}
                  >
                    {pill}
                  </button>
                );
              })}
            </div>

            {(txFilter === 'All' || txFilter === 'Redeemed') && redemptionLog.length > 0 ? (
              <div className="mt-[20px] flex flex-col gap-[10px]">
                {redemptionLog.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-[12px] bg-[#1d263b] px-[16px] py-[12px] flex items-center justify-between"
                  >
                    <div>
                      <div className="text-[13.5px] font-semibold text-white">{item.title}</div>
                      <div className="text-[12px] text-[#94a3b8]">{item.date}</div>
                    </div>
                    <span className="text-[13.5px] font-bold text-[#f97066] tabular-nums">
                      -{item.xmc} XMC
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center py-[36px] text-center">
                <ConcentricRingsEmptySvg size={148} />
                <p className="mt-[22px] text-[13.5px] text-[#94a3b8] m-0">
                  There&apos;s nothing here yet.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================
          TAB 3: HOW IT WORKS (1:1 Match to step_101_shot_2..3.png & step_103_shot_1.png)
         =================================================================== */}
      {activeTab === 'how-it-works' && (
        <div className="mt-[20px]">
          <h2 className="text-[15.5px] font-semibold leading-[22px] text-white m-0">
            Get rewarded for every trade with XM Traders Club
          </h2>
          <p className="mt-[10px] mb-0 text-[13px] leading-[20px] text-[#cbd5e1]">
            Access higher rewards and earn more XM Coins as you trade your way up the 5 statuses,
            from Bronze to Elite.
          </p>

          {/* Pill Sub-Tabs: FAQ | XMC Calculator */}
          <div className="mt-[18px] flex items-center gap-[8px]">
            {(
              [
                { id: 'faq', label: 'FAQ' },
                { id: 'calculator', label: 'XMC Calculator' },
              ] as const
            ).map((sub) => {
              const active = howItWorksTab === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setHowItWorksTab(sub.id)}
                  className={`h-[34px] px-[18px] rounded-full text-[13px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#f8f9fd] text-[#0c111d]'
                      : 'bg-[#222c42] text-[#94a3b8] hover:text-white'
                  }`}
                >
                  {sub.label}
                </button>
              );
            })}
          </div>

          {/* SUB-VIEW A: FAQ */}
          {howItWorksTab === 'faq' && (
            <div className="mt-[18px] flex flex-col gap-[16px]">
              {/* Group 1: XM Traders Club */}
              <div className="rounded-[20px] bg-[#161e31] p-[24px]">
                <button
                  type="button"
                  onClick={() => setClubGroupOpen((o) => !o)}
                  className="w-full flex items-center justify-between gap-[12px] text-left cursor-pointer"
                >
                  <div className="flex items-center gap-[12px]">
                    <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] text-white shrink-0" fill="none">
                      <path
                        d="M6.5 4.5H17.5L21.5 10L12 20.5L2.5 10L6.5 4.5Z"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M2.5 10H21.5M12 20.5L8.5 10L10.5 4.5M12 20.5L15.5 10L13.5 4.5"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span className="text-[17px] font-semibold text-white">XM Traders Club</span>
                  </div>
                  <ChevronDown16Icon
                    className={`w-[18px] h-[18px] text-white transition-transform ${
                      clubGroupOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {clubGroupOpen && (
                  <div className="mt-[16px] flex flex-col">
                    {FAQ_TRADERS_CLUB.map((item) => {
                      const expanded = openFaqIds.includes(item.id);
                      return (
                        <div key={item.id} className="py-[14px]">
                          <button
                            type="button"
                            onClick={() => toggleFaqItem(item.id)}
                            className="w-full pl-[14px] flex items-center justify-between gap-[16px] text-left cursor-pointer"
                          >
                            <span className="text-[14px] font-semibold text-white leading-[20px]">
                              {item.question}
                            </span>
                            <span className="w-[20px] h-[20px] rounded-full border-[1.5px] border-white text-white inline-flex items-center justify-center shrink-0 text-[13px] font-semibold leading-none">
                              {expanded ? '−' : '+'}
                            </span>
                          </button>
                          {expanded && (
                            <p className="mt-[10px] mb-0 pl-[14px] pr-[36px] text-[13px] leading-[20px] text-[#94a3b8]">
                              {item.answer}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Group 2: Rewards */}
              <div className="rounded-[20px] bg-[#161e31] p-[24px]">
                <button
                  type="button"
                  onClick={() => setRewardsGroupOpen((o) => !o)}
                  className="w-full flex items-center justify-between gap-[12px] text-left cursor-pointer"
                >
                  <div className="flex items-center gap-[12px]">
                    <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] text-white shrink-0" fill="none">
                      <rect x="3.5" y="9" width="17" height="3.8" rx="1" stroke="currentColor" strokeWidth="1.75" />
                      <path d="M5 12.8V19.2C5 20 5.7 20.5 6.5 20.5H17.5C18.3 20.5 19 20 19 19.2V12.8" stroke="currentColor" strokeWidth="1.75" />
                      <path d="M12 9V20.5" stroke="currentColor" strokeWidth="1.75" />
                      <path
                        d="M12 9H9.1C7.7 9 6.8 8 6.8 6.8C6.8 5.6 7.7 4.7 8.9 4.7C10.8 4.7 12 6.8 12 9ZM12 9H14.9C16.3 9 17.2 8 17.2 6.8C17.2 5.6 16.3 4.7 15.1 4.7C13.2 4.7 12 6.8 12 9Z"
                        stroke="currentColor"
                        strokeWidth="1.65"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span className="text-[17px] font-semibold text-white">Rewards</span>
                  </div>
                  <ChevronDown16Icon
                    className={`w-[18px] h-[18px] text-white transition-transform ${
                      rewardsGroupOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {rewardsGroupOpen && (
                  <div className="mt-[16px] flex flex-col">
                    {FAQ_REWARDS.map((item) => {
                      const expanded = openFaqIds.includes(item.id);
                      return (
                        <div key={item.id} className="py-[14px]">
                          <button
                            type="button"
                            onClick={() => toggleFaqItem(item.id)}
                            className="w-full pl-[14px] flex items-center justify-between gap-[16px] text-left cursor-pointer"
                          >
                            <span className="text-[14px] font-semibold text-white leading-[20px]">
                              {item.question}
                            </span>
                            <span className="w-[20px] h-[20px] rounded-full border-[1.5px] border-white text-white inline-flex items-center justify-center shrink-0 text-[13px] font-semibold leading-none">
                              {expanded ? '−' : '+'}
                            </span>
                          </button>
                          {expanded && (
                            <p className="mt-[10px] mb-0 pl-[14px] pr-[36px] text-[13px] leading-[20px] text-[#94a3b8]">
                              {item.answer}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SUB-VIEW B: XMC CALCULATOR (1:1 Match to step_103_shot_1.png) */}
          {howItWorksTab === 'calculator' && (
            <div className="mt-[22px] max-w-[442px]">
              <div className="text-[13px] text-[#cbd5e1]">XMC* You&apos;ll Earn:</div>
              <div className="mt-[8px] flex items-center gap-[10px]">
                <XmcCoinArtwork className="w-[28px] h-[28px]" />
                <span className="text-[26px] font-bold text-white leading-none tabular-nums">
                  {calculatedXmc}
                </span>
              </div>

              <div className="mt-[18px] flex flex-col gap-[12px]">
                {/* 1. XM Traders Club Statuses */}
                <label className="relative h-[56px] rounded-[10px] border border-[#2c3852] bg-[#101729] px-[16px] flex flex-col justify-center cursor-pointer">
                  <span className="text-[11px] text-[#64758b] leading-[14px]">
                    XM Traders Club Statuses
                  </span>
                  <select
                    value={calcStatusId}
                    onChange={(e) => setCalcStatusId(e.target.value as LoyaltyTierId)}
                    aria-label="XM Traders Club Statuses"
                    className="w-full bg-transparent text-[14px] font-semibold text-white focus:outline-none appearance-none pr-[24px] cursor-pointer"
                  >
                    {LOYALTY_TIERS.map((t) => (
                      <option key={t.id} value={t.id} className="bg-[#161e31] text-white">
                        {t.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown16Icon className="w-[16px] h-[16px] text-white absolute right-[16px] top-1/2 -translate-y-1/2 pointer-events-none" />
                </label>

                {/* 2. Account Type */}
                <label className="relative h-[56px] rounded-[10px] border border-[#2c3852] bg-[#101729] px-[16px] flex flex-col justify-center cursor-pointer">
                  <span className="text-[11px] text-[#64758b] leading-[14px]">Account Type</span>
                  <select
                    value={calcAccountType}
                    onChange={(e) =>
                      setCalcAccountType(
                        e.target.value as (typeof CALC_ACCOUNT_TYPES)[number]
                      )
                    }
                    aria-label="Account Type"
                    className="w-full bg-transparent text-[14px] font-semibold text-white focus:outline-none appearance-none pr-[24px] cursor-pointer"
                  >
                    {CALC_ACCOUNT_TYPES.map((ac) => (
                      <option key={ac} value={ac} className="bg-[#161e31] text-white">
                        {ac}
                      </option>
                    ))}
                  </select>
                  <ChevronDown16Icon className="w-[16px] h-[16px] text-white absolute right-[16px] top-1/2 -translate-y-1/2 pointer-events-none" />
                </label>

                {/* 3. Symbol */}
                <label className="relative h-[56px] rounded-[10px] border border-[#2c3852] bg-[#101729] px-[16px] flex flex-col justify-center cursor-pointer">
                  {calcSymbol && (
                    <span className="text-[11px] text-[#64758b] leading-[14px]">Symbol</span>
                  )}
                  <select
                    value={calcSymbol}
                    onChange={(e) => setCalcSymbol(e.target.value)}
                    aria-label="Symbol"
                    className={`w-full bg-transparent text-[14px] focus:outline-none appearance-none pr-[24px] cursor-pointer ${
                      calcSymbol ? 'font-semibold text-white' : 'font-normal text-[#8e9bb0]'
                    }`}
                  >
                    <option value="" className="bg-[#161e31] text-[#8e9bb0]">
                      Symbol
                    </option>
                    {CALC_SYMBOLS.map((s) => (
                      <option key={s.symbol} value={s.symbol} className="bg-[#161e31] text-white">
                        {s.symbol}
                      </option>
                    ))}
                  </select>
                  <ChevronDown16Icon className="w-[16px] h-[16px] text-white absolute right-[16px] top-1/2 -translate-y-1/2 pointer-events-none" />
                </label>

                {/* 4. Trade Size in Lots * */}
                <label className="relative h-[56px] rounded-[10px] border border-[#2c3852] bg-[#101729] px-[16px] flex flex-col justify-center">
                  {calcLotsInput && (
                    <span className="text-[11px] text-[#64758b] leading-[14px]">
                      Trade Size in Lots *
                    </span>
                  )}
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={calcLotsInput}
                    onChange={(e) => setCalcLotsInput(e.target.value)}
                    placeholder="Trade Size in Lots *"
                    aria-label="Trade Size in Lots"
                    className="w-full bg-transparent text-[14px] font-semibold text-white placeholder-[#8e9bb0] placeholder:font-normal focus:outline-none tabular-nums"
                  />
                </label>

                {/* 5. Balance (USD) */}
                <label className="relative h-[56px] rounded-[10px] border border-[#2c3852] bg-[#101729] px-[16px] pr-[44px] flex flex-col justify-center">
                  <span className="text-[11px] text-[#64758b] leading-[14px]">Balance (USD)</span>
                  <input
                    type="text"
                    value={calcBalanceInput}
                    onChange={(e) => setCalcBalanceInput(e.target.value)}
                    aria-label="Balance (USD)"
                    className="w-full bg-transparent text-[14px] font-semibold text-white focus:outline-none tabular-nums"
                  />
                  <span
                    title="Your current account balance in USD"
                    className="absolute right-[16px] top-1/2 -translate-y-1/2 text-[#8e9bb0]"
                  >
                    <InfoDotIcon className="w-[18px] h-[18px]" />
                  </span>
                </label>

                {/* 6. Bonus Amount (USD) */}
                <label className="relative h-[56px] rounded-[10px] border border-[#2c3852] bg-[#101729] px-[16px] pr-[44px] flex flex-col justify-center">
                  <span className="text-[11px] text-[#64758b] leading-[14px]">
                    Bonus Amount (USD)
                  </span>
                  <input
                    type="text"
                    value={calcBonusInput}
                    onChange={(e) => setCalcBonusInput(e.target.value)}
                    aria-label="Bonus Amount (USD)"
                    className="w-full bg-transparent text-[14px] font-semibold text-white focus:outline-none tabular-nums"
                  />
                  <span
                    title="Trading credit bonus currently active on the account"
                    className="absolute right-[16px] top-1/2 -translate-y-1/2 text-[#8e9bb0]"
                  >
                    <InfoDotIcon className="w-[18px] h-[18px]" />
                  </span>
                </label>

                <p className="mt-[4px] mb-0 text-[11.5px] leading-[17px] text-[#8e9bb0]">
                  *XMC calculations are estimates for closed qualifying round-turn trades held over
                  5 minutes.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================
          MARKETPLACE 312px LEFT DRAWER (1:1 Match to step_103_shot_3.png & step_105_shot_1.png)
         =================================================================== */}
      {marketplaceOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/45 flex"
          onClick={() => setMarketplaceOpen(false)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Marketplace"
            onClick={(e) => e.stopPropagation()}
            className="ml-0 desktop:ml-[81px] w-[312px] h-full bg-[#101729] border-r border-[#1d263a] flex flex-col overflow-hidden shadow-2xl"
          >
            {/* Header */}
            <div className="h-[60px] px-[20px] flex items-center justify-between shrink-0">
              <h2 className="text-[20px] font-bold text-white m-0">Marketplace</h2>
              <button
                type="button"
                aria-label="Close Marketplace"
                onClick={() => setMarketplaceOpen(false)}
                className="w-[24px] h-[24px] text-white hover:text-[#cbd5e1] flex items-center justify-center cursor-pointer"
              >
                <XClose24Icon className="w-[22px] h-[22px]" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto xm-scroll-container px-[20px] pb-[28px] flex flex-col gap-[20px]">
              <p className="text-[13px] leading-[19px] text-[#cbd5e1] m-0">
                Turn the <strong className="text-white">XM Coins (XMC)</strong> you earned from
                trading into rewards, or claim benefits.
              </p>

              {/* Compact Bronze Status Card */}
              <div
                className="rounded-[20px] p-[18px] relative overflow-hidden"
                style={{
                  background:
                    'linear-gradient(125deg, #3c2b21 0%, #6d4732 50%, #996547 100%)',
                }}
              >
                <div className="flex items-start justify-between gap-[8px]">
                  <div>
                    <div className="text-[11.5px] text-[#e5d5cb]">Your Status in</div>
                    <div className="text-[12.5px] font-semibold text-white">XM Traders Club</div>
                    <div className="text-[24px] font-bold text-white mt-[4px]">Bronze</div>

                    <div className="mt-[10px] flex items-center gap-[4px] text-[11.5px] text-[#e5d5cb]">
                      <span>Balance</span>
                      <QuestionCircleIcon className="w-[12px] h-[12px]" />
                    </div>
                    <div className="mt-[2px] flex items-baseline gap-[4px]">
                      <span className="text-[24px] font-bold text-white tabular-nums">
                        {xmcBalance}
                      </span>
                      <span className="text-[11.5px] text-[#e5d5cb]">XMC</span>
                    </div>
                  </div>

                  <TierMedalArtwork
                    tier="bronze"
                    variant="status"
                    className="h-[112px] w-auto shrink-0"
                  />
                </div>

                <button
                  type="button"
                  disabled={xmcBalance === 0}
                  onClick={() => {
                    if (XMC_REWARDS[1]) handleRedeem(XMC_REWARDS[1]);
                  }}
                  className={`mt-[14px] w-full h-[40px] rounded-[10px] text-[13px] font-semibold transition-colors ${
                    xmcBalance > 0
                      ? 'bg-white text-[#0c111d] hover:bg-[#f1f5f9] cursor-pointer'
                      : 'bg-white/90 text-[#64758b] cursor-not-allowed'
                  }`}
                >
                  Redeem Now
                </button>
              </div>

              {/* Claim Benefits */}
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-[16px] font-semibold text-white m-0">Claim Benefits</h3>
                  <span className="text-[12px] font-semibold text-[#2e90fa]">View All</span>
                </div>
                <p className="mt-[6px] mb-[12px] text-[12px] leading-[17px] text-[#8e9bb0]">
                  Access your free benefits without redeeming XMC. Unlock more as you trade and
                  upgrade your XM Traders Club status.
                </p>

                <div className="rounded-[18px] bg-[#0a0f1c] border border-[#1d263a] p-[16px] relative overflow-hidden min-h-[210px] flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="w-[28px] h-[28px] rounded-full bg-white inline-flex items-center justify-center">
                      <ColoredTierDiamondSvg tier="platinum" className="w-[18px] h-[16px]" />
                    </span>
                    <span className="w-[28px] h-[28px] rounded-[8px] bg-white/15 text-white text-[12px] inline-flex items-center justify-center">
                      🔒
                    </span>
                  </div>
                  <div className="my-[12px] flex justify-center">
                    <div className="w-[82px] h-[82px] rounded-full bg-gradient-to-b from-[#94a3b8] to-[#334155] opacity-80" />
                  </div>
                  <div className="text-[15px] font-bold text-white leading-[20px]">
                    Contact Your VIP Account Manager
                  </div>
                </div>
              </div>

              {/* Redeem Rewards */}
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-[16px] font-semibold text-white m-0">Redeem Rewards</h3>
                  <span className="text-[12px] font-semibold text-[#2e90fa]">View All</span>
                </div>
                <p className="mt-[6px] mb-[12px] text-[12px] leading-[17px] text-[#8e9bb0]">
                  Exchange your XMC for cash, bonuses, or premium products empowering your trading.
                </p>

                <div className="flex flex-col gap-[12px]">
                  <div className="rounded-[18px] bg-[#161e31] border border-[#232d45] p-[14px] flex flex-col gap-[10px]">
                    <div className="h-[118px] rounded-[12px] bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#090d16] relative flex items-center justify-center">
                      <span className="absolute top-[10px] right-[10px] w-[28px] h-[28px] rounded-[8px] bg-white/15 text-white text-[12px] inline-flex items-center justify-center">
                        🔒
                      </span>
                      <span className="text-[12px] text-[#64758b] tracking-widest uppercase">
                        Bloomberg Analysis
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="w-[26px] h-[26px] rounded-full bg-white inline-flex items-center justify-center">
                        <ColoredTierDiamondSvg tier="platinum" className="w-[16px] h-[14px]" />
                      </span>
                      <span className="inline-flex items-center gap-[5px] text-[12.5px] font-bold text-white tabular-nums">
                        <XmcCoinArtwork className="w-[18px] h-[18px]" />
                        <span>900 XMC</span>
                      </span>
                    </div>
                    <div className="text-[14px] font-bold text-white leading-[19px]">
                      Access Premium Market Analysis From Bloomberg Experts
                    </div>
                  </div>

                  {XMC_REWARDS.map((reward) => (
                    <div
                      key={reward.id}
                      className="rounded-[16px] bg-[#161e31] border border-[#232d45] p-[14px] flex flex-col gap-[8px]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[13.5px] font-bold text-white">{reward.title}</span>
                        <span className="inline-flex items-center gap-[4px] text-[12px] font-bold text-white tabular-nums">
                          <XmcCoinArtwork className="w-[16px] h-[16px]" />
                          <span>{reward.xmcCost} XMC</span>
                        </span>
                      </div>
                      <div className="text-[12px] text-[#94a3b8]">{reward.valueLabel}</div>
                      <button
                        type="button"
                        onClick={() => handleRedeem(reward)}
                        className="mt-[4px] w-full h-[34px] rounded-[8px] bg-[#253048] hover:bg-[#313f5e] text-white text-[12px] font-semibold transition-colors cursor-pointer"
                      >
                        Redeem
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
