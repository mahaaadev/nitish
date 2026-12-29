import React, { useRef, useState, useEffect, useCallback } from 'react';
import type { PageId } from '../types/navigation';
import {
  QuickActionCopyTradingIcon,
  QuickActionCompetitionsIcon,
  ReferFriendIcon,
  DiamondIcon,
} from './Icons';

interface QuickActionsAndPromosProps {
  accountType?: 'Real' | 'Demo';
  onActionClick?: (label: string) => void;
  onNavigate?: (page: PageId) => void;
  onOpenMore?: () => void;
  onOpenFunding?: () => void;
}

const PROMO_CARDS_LIVE: {
  id: string;
  title: string;
  description: string;
  imgUrl: string;
  fallbackBg: string;
  target: PageId | 'more' | 'funding';
}[] = [
  {
    id: 'eoy-deposit-bonus',
    title: 'End-of-Year Deposit Bonus',
    description: 'Claim your 100% Deposit Bonus up to $500 before 4 January',
    imgUrl:
      'https://apigw.tp-serv.com/pubapi/trading/v1/xm-bonus/assets/landing-page-images/pwa/brand/seasonal-promos/nrc-db-dec2026-v1.webp',
    fallbackBg: 'linear-gradient(102deg, #11151d 0%, #1f2631 58%, #2e3644 100%)',
    target: 'funding',
  },
  {
    id: 'xm-competitions',
    title: 'XM Competitions',
    description: '100 winners each week. $25,000 guaranteed prize pool.',
    imgUrl:
      'https://apigw.tp-serv.com/pubapi/trading/v1/xm-bonus/assets/landing-page-images/pwa/global/ongoing-promos/xm_competitions_v5.webp',
    fallbackBg: 'linear-gradient(68deg, #110247 0%, #240c68 48%, #481c96 100%)',
    target: 'competitions',
  },
  {
    id: 'copy-trading-promo',
    title: 'Copy Proven Trading Strategies',
    description: 'Earn when they do.',
    imgUrl:
      'https://apigw.tp-serv.com/pubapi/trading/v1/xm-bonus/assets/landing-page-images/pwa/brand/ongoing-promos/global-promo-copy-trading-v5.webp',
    fallbackBg: 'linear-gradient(102deg, #0b1320 0%, #142238 60%, #1d3557 100%)',
    target: 'copy-trading',
  },
  {
    id: 'refer-a-friend-promo',
    title: 'Refer a Friend',
    description: 'Earn $80 for every successful referral',
    imgUrl:
      'https://apigw.tp-serv.com/pubapi/trading/v1/xm-bonus/assets/landing-page-images/pwa/global/ongoing-promos/global-promo-raf-v1.webp',
    fallbackBg: 'linear-gradient(102deg, #0b3c9c 0%, #155eef 58%, #2e90fa 100%)',
    target: 'more',
  },
];

export const QuickActionsAndPromos: React.FC<QuickActionsAndPromosProps> = ({
  accountType = 'Real',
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

  // Exact 4 Quick Actions matching live my.xm.com/member: Refer a Friend -> Copy Trading -> Competitions -> XM Traders Club
  const shortcuts: {
    id: string;
    targetPage: PageId | 'more' | 'funding';
    label: string;
    icon: React.ReactNode;
    hasBadgeDot?: boolean;
  }[] = [
    {
      id: 'refer-a-friend',
      targetPage: 'more',
      label: 'Refer a Friend',
      icon: <ReferFriendIcon />,
      hasBadgeDot: accountType === 'Real',
    },
    {
      id: 'copy-trading',
      targetPage: 'copy-trading',
      label: 'Copy Trading',
      icon: <QuickActionCopyTradingIcon />,
    },
    {
      id: 'competitions',
      targetPage: 'competitions',
      label: 'Competitions',
      icon: <QuickActionCompetitionsIcon />,
    },
    {
      id: 'traders-club',
      targetPage: 'traders-club',
      label: 'XM Traders Club',
      icon: <DiamondIcon />,
    },
  ];

  return (
    <>
      {/* Quick Actions Bar — 664x132 rounded-[32px] container on desktop */}
      <section
        aria-label="Quick Actions"
        className="w-full desktop:h-[132px] desktop:rounded-[32px] desktop:bg-[#1a2134] desktop:px-[24px] desktop:py-[24px] grid grid-cols-4 gap-[8px] desktop:gap-[24px]"
      >
        {shortcuts.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelect(item.label, item.targetPage)}
            className="group flex flex-col items-center justify-center gap-[8px] h-[78px] desktop:h-[84px] focus:outline-none cursor-pointer"
          >
            <div className="relative w-[56px] h-[56px] rounded-full bg-[#20283a] desktop:bg-[#293144] group-hover:bg-[#323d56] flex items-center justify-center transition-colors text-white shrink-0">
              {item.icon}
              {item.hasBadgeDot && (
                <span className="absolute top-[1px] right-[1px] w-[11px] h-[11px] rounded-full bg-[#2e90fa] ring-2 ring-[#101729] desktop:ring-[#1a2134]" />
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
          {PROMO_CARDS_LIVE.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => handleSelect(card.title, card.target)}
              className="w-[304px] h-[108px] shrink-0 rounded-[20px] overflow-hidden px-[16px] py-[12px] inline-flex items-start gap-[24px] text-left relative group transition-transform active:scale-[0.99] cursor-pointer"
              style={{ background: card.fallbackBg }}
            >
              <img
                src={card.imgUrl}
                alt=""
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none z-0 group-hover:scale-[1.02] transition-transform duration-300"
              />
              <div className="relative z-10 w-[187px] shrink-0 flex flex-col items-start">
                <div className="text-[14px] font-semibold leading-[20px] text-white mb-[12px] line-clamp-2">
                  {card.title}
                </div>
                <p className="m-0 text-[12px] font-normal leading-[16px] text-white line-clamp-2">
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
