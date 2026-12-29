import React, { useRef, useState, useEffect, useCallback } from 'react';
import type { PageId } from '../types/navigation';
import {
  QuickActionCopyTradingIcon,
  QuickActionCompetitionsIcon,
  ReferFriendIcon,
  DiamondIcon,
} from './Icons';

export type HomeShortcutId =
  | 'refer-a-friend'
  | 'bonuses'
  | 'copy-trading'
  | 'competitions'
  | 'traders-club'
  | 'marketplace'
  | 'trading-central'
  | 'forex-calculators';

/* Verbatim 24x24 Quick Action Icons from live https://my.xm.com/member & Home Customisation drawer */
const QuickActionBonusesIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block" fill="none">
    <rect
      x="3.5"
      y="8.5"
      width="17"
      height="3.5"
      rx="1"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinejoin="round"
    />
    <path
      d="M5 12V19C5 20.1046 5.89543 21 7 21H17C18.1046 21 19 20.1046 19 19V12"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinejoin="round"
    />
    <path d="M12 8.5V21" stroke="currentColor" strokeWidth="1.85" />
    <path
      d="M12 8.5H8.5C7.11929 8.5 6 7.38071 6 6C6 4.61929 7.11929 3.5 8.5 3.5C10.5 3.5 12 6 12 8.5Z"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinejoin="round"
    />
    <path
      d="M12 8.5H15.5C16.8807 8.5 18 7.38071 18 6C18 4.61929 16.8807 3.5 15.5 3.5C13.5 3.5 12 6 12 8.5Z"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinejoin="round"
    />
  </svg>
);

const QuickActionMarketplaceIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block" fill="none">
    <path
      d="M4 9.5V19C4 20.1046 4.89543 21 6 21H18C19.1046 21 20 20.1046 20 19V9.5"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M10 21V15C10 14.4477 10.4477 14 11 14H13C13.5523 14 14 14.4477 14 15V21"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinejoin="round"
    />
    <path
      d="M3 7.5L4.6 3.9C4.85 3.35 5.4 3 6 3H18C18.6 3 19.15 3.35 19.4 3.9L21 7.5C21 9.15 19.65 10.5 18 10.5C16.65 10.5 15.5 9.6 15.1 8.35C14.7 9.6 13.45 10.5 12 10.5C10.55 10.5 9.3 9.6 8.9 8.35C8.5 9.6 7.35 10.5 6 10.5C4.35 10.5 3 9.15 3 7.5Z"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinejoin="round"
    />
  </svg>
);

const QuickActionTradingCentralIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block" fill="none">
    <path d="M5 19.5V14.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M10 19.5V11.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M15 19.5V13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M19.5 19.5V9.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path
      d="M4.5 10.5L10 6L14 8.5L19.5 4M19.5 4H15.5M19.5 4V8"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const QuickActionCalculatorsIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-[24px] h-[24px] block" fill="none">
    <rect
      x="3.5"
      y="3.5"
      width="17"
      height="17"
      rx="3.5"
      stroke="currentColor"
      strokeWidth="1.85"
    />
    <path
      d="M8.5 15.5L15.5 8.5"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
    />
    <circle cx="9" cy="9" r="1.25" fill="currentColor" />
    <circle cx="15" cy="15" r="1.25" fill="currentColor" />
  </svg>
);

export interface HomeShortcutMeta {
  id: HomeShortcutId;
  label: string;
  target: PageId | 'more' | 'funding';
  hasBadgeDot?: boolean;
  renderIcon: () => React.ReactNode;
}

export const HOME_SHORTCUT_CATALOG: Record<HomeShortcutId, HomeShortcutMeta> = {
  'refer-a-friend': {
    id: 'refer-a-friend',
    label: 'Refer a Friend',
    target: 'more',
    hasBadgeDot: true,
    renderIcon: () => <ReferFriendIcon />,
  },
  bonuses: {
    id: 'bonuses',
    label: 'Bonuses',
    target: 'funding',
    renderIcon: () => <QuickActionBonusesIcon />,
  },
  'copy-trading': {
    id: 'copy-trading',
    label: 'Copy Trading',
    target: 'copy-trading',
    renderIcon: () => <QuickActionCopyTradingIcon />,
  },
  competitions: {
    id: 'competitions',
    label: 'Competitions',
    target: 'competitions',
    renderIcon: () => <QuickActionCompetitionsIcon />,
  },
  'traders-club': {
    id: 'traders-club',
    label: 'XM Traders Club',
    target: 'traders-club',
    renderIcon: () => <DiamondIcon />,
  },
  marketplace: {
    id: 'marketplace',
    label: 'Marketplace',
    target: 'more',
    renderIcon: () => <QuickActionMarketplaceIcon />,
  },
  'trading-central': {
    id: 'trading-central',
    label: 'Trading Central',
    target: 'markets',
    renderIcon: () => <QuickActionTradingCentralIcon />,
  },
  'forex-calculators': {
    id: 'forex-calculators',
    label: 'Forex Calculators',
    target: 'more',
    renderIcon: () => <QuickActionCalculatorsIcon />,
  },
};

/* Exact default 4 shortcuts on live https://my.xm.com/member:
   - Demo account (step_118_shot_1.png): Refer a Friend, Bonuses, Copy Trading, Competitions
   - Real account (step_116_shot_1.png): Refer a Friend, Copy Trading, Competitions, XM Traders Club */
export const DEFAULT_DEMO_SHORTCUTS: HomeShortcutId[] = [
  'refer-a-friend',
  'bonuses',
  'copy-trading',
  'competitions',
];

export const DEFAULT_REAL_SHORTCUTS: HomeShortcutId[] = [
  'refer-a-friend',
  'copy-trading',
  'competitions',
  'traders-club',
];

export const DEFAULT_HOME_SHORTCUTS: HomeShortcutId[] = DEFAULT_DEMO_SHORTCUTS;

/* Exact Available Shortcuts grid order in Home Customisation drawer (step_8_shot_3.png) */
export const AVAILABLE_SHORTCUTS_ORDER: HomeShortcutId[] = [
  'copy-trading',
  'competitions',
  'bonuses',
  'refer-a-friend',
  'traders-club',
  'marketplace',
  'trading-central',
  'forex-calculators',
];

/* Crisp 3D Metallic Silver Gift Box Illustration for Deposit Bonus Card (matches step_2_media_0.png) */
const SilverGiftArtwork: React.FC = () => (
  <svg
    viewBox="0 0 112 108"
    className="absolute right-[4px] top-1/2 -translate-y-1/2 w-[96px] h-[96px] pointer-events-none select-none z-0 group-hover:scale-[1.03] transition-transform duration-300"
    fill="none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="xm-gift-front" x1="18" y1="28" x2="72" y2="96" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#6b7a90" />
        <stop offset="52%" stopColor="#2c374b" />
        <stop offset="100%" stopColor="#141b29" />
      </linearGradient>
      <linearGradient id="xm-gift-side" x1="56" y1="22" x2="98" y2="82" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#cbd5e1" />
        <stop offset="60%" stopColor="#7c8ba1" />
        <stop offset="100%" stopColor="#475569" />
      </linearGradient>
      <linearGradient id="xm-gift-top" x1="20" y1="14" x2="92" y2="48" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#f8fafc" />
        <stop offset="55%" stopColor="#cbd5e1" />
        <stop offset="100%" stopColor="#94a3b8" />
      </linearGradient>
      <linearGradient id="xm-ribbon" x1="36" y1="8" x2="84" y2="94" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="48%" stopColor="#e2e8f0" />
        <stop offset="100%" stopColor="#94a3b8" />
      </linearGradient>
    </defs>
    <g transform="rotate(-14 56 56)">
      {/* Box Lower Body */}
      <polygon points="22,42 60,52 60,92 22,80" fill="url(#xm-gift-front)" />
      <polygon points="60,52 92,36 92,76 60,92" fill="url(#xm-gift-side)" />
      {/* Lid */}
      <polygon points="19,34 57,18 95,28 60,46" fill="url(#xm-gift-top)" />
      <polygon points="19,34 60,46 60,54 19,42" fill="#3b485e" />
      <polygon points="60,46 95,28 95,36 60,54" fill="#94a3b8" />
      {/* Metallic Silver Cross Ribbons */}
      <polygon points="36,46 45,48.5 45,87.5 36,84.5" fill="url(#xm-ribbon)" />
      <polygon points="73,45 81,41 81,81.5 73,85.5" fill="url(#xm-ribbon)" />
      <polygon points="35,27 73,40 81,35.5 43,23.5" fill="#ffffff" opacity="0.92" />
      <polygon points="73,22 36,39 44,41.5 81,24.5" fill="#e2e8f0" opacity="0.92" />
      {/* 3D Silver Bow Loops */}
      <path
        d="M57 31C47 22 37 19 36 25C35 30 46 33 57 31Z"
        fill="#ffffff"
        stroke="#cbd5e1"
        strokeWidth="1.2"
      />
      <path
        d="M57 31C67 19 77 17 78 23C79 28 68 32 57 31Z"
        fill="#f1f5f9"
        stroke="#94a3b8"
        strokeWidth="1.2"
      />
      <path
        d="M57 31C50 17 44 13 41 18C39 22 48 28 57 31Z"
        fill="#e2e8f0"
      />
      <path
        d="M57 31C64 16 71 13 73 18C75 22 66 28 57 31Z"
        fill="#cbd5e1"
      />
      <circle cx="57" cy="30.5" r="4.2" fill="#ffffff" />
    </g>
  </svg>
);

interface QuickActionsAndPromosProps {
  accountType?: 'Real' | 'Demo';
  selectedShortcuts?: HomeShortcutId[];
  onActionClick?: (label: string) => void;
  onNavigate?: (page: PageId) => void;
  onOpenMore?: () => void;
  onOpenFunding?: () => void;
}

interface PromoCardItem {
  id: string;
  title: string;
  description: string;
  imgUrl?: string;
  customArt?: 'silver-gift';
  fallbackBg: string;
  target: PageId | 'more' | 'funding';
}

const PROMO_COMPETITIONS: PromoCardItem = {
  id: 'xm-competitions',
  title: 'XM Competitions',
  description: '100 winners each week. $25,000 guaranteed prize pool.',
  imgUrl:
    'https://apigw.tp-serv.com/pubapi/trading/v1/xm-bonus/assets/landing-page-images/pwa/global/ongoing-promos/xm_competitions_v5.webp',
  fallbackBg: 'linear-gradient(68deg, #110247 0%, #240c68 48%, #481c96 100%)',
  target: 'competitions',
};

const PROMO_DEPOSIT_BONUS_100: PromoCardItem = {
  id: 'deposit-bonus-100',
  title: 'Get a 100% Deposit Bonus',
  description: 'Claim up to $100 in extra trading capital',
  customArt: 'silver-gift',
  fallbackBg: 'linear-gradient(105deg, #d1000a 0%, #ff1e1e 56%, #ff4e38 100%)',
  target: 'funding',
};

const PROMO_COPY_TRADING: PromoCardItem = {
  id: 'copy-trading-promo',
  title: 'Copy Proven Trading Strategies',
  description: 'Earn when they do.',
  imgUrl:
    'https://apigw.tp-serv.com/pubapi/trading/v1/xm-bonus/assets/landing-page-images/pwa/brand/ongoing-promos/global-promo-copy-trading-v5.webp',
  fallbackBg: 'linear-gradient(102deg, #070b12 0%, #101929 60%, #182740 100%)',
  target: 'copy-trading',
};

const PROMO_REFER_FRIEND: PromoCardItem = {
  id: 'refer-a-friend-promo',
  title: 'Refer a Friend',
  description: 'Earn $80 for every successful referral',
  imgUrl:
    'https://apigw.tp-serv.com/pubapi/trading/v1/xm-bonus/assets/landing-page-images/pwa/global/ongoing-promos/global-promo-raf-v1.webp',
  fallbackBg: 'linear-gradient(102deg, #0b3c9c 0%, #155eef 58%, #2e90fa 100%)',
  target: 'more',
};

/* Real account shows Competitions -> Copy Trading -> Refer a Friend -> Deposit Bonus (step_116_shot_1.png);
   Demo account shows Competitions -> Get a 100% Deposit Bonus -> Copy Trading -> Refer a Friend (step_118_shot_1.png) */
const REAL_PROMO_CARDS: PromoCardItem[] = [
  PROMO_COMPETITIONS,
  PROMO_COPY_TRADING,
  PROMO_REFER_FRIEND,
  PROMO_DEPOSIT_BONUS_100,
];

const DEMO_PROMO_CARDS: PromoCardItem[] = [
  PROMO_COMPETITIONS,
  PROMO_DEPOSIT_BONUS_100,
  PROMO_COPY_TRADING,
  PROMO_REFER_FRIEND,
];

export const QuickActionsAndPromos: React.FC<QuickActionsAndPromosProps> = ({
  accountType = 'Real',
  selectedShortcuts,
  onActionClick,
  onNavigate,
  onOpenMore,
  onOpenFunding,
}) => {
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(true);

  const syncCarouselArrows = useCallback(() => {
    const el = carouselRef.current;
    if (!el) return;
    setCanScrollPrev(el.scrollLeft > 8);
    setCanScrollNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    syncCarouselArrows();
    window.addEventListener('resize', syncCarouselArrows);
    return () => window.removeEventListener('resize', syncCarouselArrows);
  }, [syncCarouselArrows, accountType]);

  const scrollCarousel = (dir: -1 | 1) => {
    const el = carouselRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  const handleSelect = (label: string, target: PageId | 'more' | 'funding') => {
    if (target === 'funding') {
      if (onOpenFunding) {
        onOpenFunding();
      } else if (onActionClick) {
        onActionClick(label);
      }
      return;
    }
    if (target === 'more') {
      if (onOpenMore) {
        onOpenMore();
      } else if (onActionClick) {
        onActionClick(label);
      }
      return;
    }
    if (onNavigate) {
      onNavigate(target);
    } else if (onActionClick) {
      onActionClick(label);
    }
  };

  const defaultForType =
    accountType === 'Real' ? DEFAULT_REAL_SHORTCUTS : DEFAULT_DEMO_SHORTCUTS;
  const resolvedIds =
    selectedShortcuts && selectedShortcuts.length > 0 ? selectedShortcuts : defaultForType;
  const activeShortcuts = resolvedIds
    .map((id) => HOME_SHORTCUT_CATALOG[id])
    .filter(Boolean);
  const promoCards = accountType === 'Real' ? REAL_PROMO_CARDS : DEMO_PROMO_CARDS;

  return (
    <>
      {/* Quick Actions Bar — 664x132 rounded-[32px] #182135 container on desktop (wraps to 2 rows if >4 shortcuts added) */}
      <section
        aria-label="Quick Actions"
        className="w-full desktop:min-h-[132px] desktop:rounded-[32px] desktop:bg-[#182135] desktop:px-[24px] desktop:py-[24px] grid grid-cols-4 gap-x-[8px] desktop:gap-x-[24px] gap-y-[16px]"
      >
        {activeShortcuts.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelect(item.label, item.target)}
            className="group flex flex-col items-center justify-center gap-[8px] h-[78px] desktop:h-[84px] focus:outline-none cursor-pointer"
          >
            <div className="relative w-[56px] h-[56px] rounded-full bg-[#20283a] desktop:bg-[#242e42] group-hover:bg-[#313e58] flex items-center justify-center transition-colors text-white shrink-0">
              {item.renderIcon()}
              {item.hasBadgeDot && (
                <span className="absolute -top-[2px] -right-[2px] w-[18px] h-[18px] rounded-full border-[1.75px] border-[#2563eb] bg-[#101729] desktop:bg-[#182135] flex items-center justify-center">
                  <span className="w-[10px] h-[10px] rounded-full bg-[#2563eb]" />
                </span>
              )}
            </div>
            <span className="text-[11px] leading-[14px] desktop:text-[14px] desktop:leading-[20px] font-medium text-white whitespace-nowrap truncate max-w-full px-[2px]">
              {item.label}
            </span>
          </button>
        ))}
      </section>

      {/* Featured Promo Carousel — Exact 4 live my.xm.com/member cards; nav arrows hidden at rest */}
      <section aria-label="Featured Promotions" className="w-full relative group/promo">
        {canScrollPrev && (
          <button
            type="button"
            aria-label="Previous promotion"
            onClick={() => scrollCarousel(-1)}
            className="hidden desktop:flex opacity-0 group-hover/promo:opacity-100 pointer-events-none group-hover/promo:pointer-events-auto absolute left-[10px] top-1/2 -translate-y-1/2 z-20 w-[32px] h-[32px] rounded-full bg-white/25 hover:bg-white/40 backdrop-blur-sm text-white items-center justify-center shadow-lg transition-all cursor-pointer"
          >
            <svg viewBox="0 0 16 16" className="w-[15px] h-[15px]" fill="none">
              <path
                d="M10 3.5L5.5 8L10 12.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}

        {canScrollNext && (
          <button
            type="button"
            aria-label="Next promotion"
            onClick={() => scrollCarousel(1)}
            className="hidden desktop:flex opacity-0 group-hover/promo:opacity-100 pointer-events-none group-hover/promo:pointer-events-auto absolute right-[10px] top-1/2 -translate-y-1/2 z-20 w-[32px] h-[32px] rounded-full bg-white/25 hover:bg-white/40 backdrop-blur-sm text-white items-center justify-center shadow-lg transition-all cursor-pointer"
          >
            <svg viewBox="0 0 16 16" className="w-[15px] h-[15px]" fill="none">
              <path
                d="M6 3.5L10.5 8L6 12.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}

        <div
          ref={carouselRef}
          onScroll={syncCarouselArrows}
          className="-mx-[16px] px-[16px] desktop:mx-0 desktop:px-0 flex items-center gap-[16px] overflow-x-auto no-scrollbar scroll-smooth"
        >
          {promoCards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => handleSelect(card.title, card.target)}
              className="w-[304px] h-[108px] shrink-0 rounded-[20px] overflow-hidden px-[16px] py-[12px] inline-flex items-start gap-[24px] text-left relative group transition-transform active:scale-[0.99] cursor-pointer"
              style={{ background: card.fallbackBg }}
            >
              {card.imgUrl && (
                <img
                  src={card.imgUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none z-0 group-hover:scale-[1.02] transition-transform duration-300"
                />
              )}
              {card.customArt === 'silver-gift' && <SilverGiftArtwork />}
              <div className="relative z-10 w-[192px] shrink-0 flex flex-col items-start">
                <div className="text-[14px] font-semibold leading-[20px] text-white mb-[10px] line-clamp-2">
                  {card.title}
                </div>
                <p className="m-0 text-[12px] font-normal leading-[16px] text-white/95 line-clamp-2">
                  {card.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </>
  );
};
