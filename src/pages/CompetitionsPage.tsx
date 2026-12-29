import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CompetitionDetailView,
  CompClockIcon,
  CompEndedCheckIcon,
  CompEntryBanknoteIcon,
  CompPrizeSparklesIcon,
  formatCardCountdown,
  HallOfFameView,
  ParticipantsMascotCluster,
} from '../components/CompetitionsSubViews';
import { useAppState } from '../context/AppStateContext';
import {
  COMPETITION_HISTORY_ROWS,
  ENDED_COMPETITIONS,
  IN_PROGRESS_COMPETITIONS,
  UPCOMING_COMPETITIONS,
  type CompetitionArtTheme,
  type CompetitionItem,
  type CompetitionStatusFilter,
  type JoinedCompetition,
} from '../data/socialCompData';

type MainCompetitionsTab = 'competitions' | 'hall-of-fame' | 'history';

const STATUS_PILLS: readonly CompetitionStatusFilter[] = [
  'Participating',
  'In Progress',
  'Upcoming',
  'Ended',
] as const;

const STATUS_HASH_BY_FILTER: Record<CompetitionStatusFilter, string> = {
  Participating:
    '#/competitions/list/participating?status=inProgress,upcoming&isParticipating=true&orderBy=startsAt%7Casc',
  'In Progress':
    '#/competitions/list/in-progress?status=inProgress&orderBy=startsAt%7Casc',
  Upcoming: '#/competitions/list/upcoming?status=upcoming&orderBy=startsAt%7Casc',
  Ended: '#/competitions/list/ended?status=ended&orderBy=endsAt%7Cdesc',
};

interface ParsedCompetitionsRoute {
  mainTab: MainCompetitionsTab;
  statusFilter: CompetitionStatusFilter;
  detailId: string | null;
}

function parseCompetitionsRouteFromHash(): ParsedCompetitionsRoute {
  if (typeof window === 'undefined') {
    return { mainTab: 'competitions', statusFilter: 'In Progress', detailId: null };
  }
  const rawHash = window.location.hash.replace(/^#\/?/, '').trim();
  const [pathPart, queryPart = ''] = rawHash.split('?');
  const lowerPath = pathPart.toLowerCase();
  const params = new URLSearchParams(queryPart);

  if (lowerPath === 'competitions/hall-of-fame') {
    return { mainTab: 'hall-of-fame', statusFilter: 'In Progress', detailId: null };
  }
  if (lowerPath === 'competitions/history') {
    return { mainTab: 'history', statusFilter: 'In Progress', detailId: null };
  }
  if (lowerPath === 'competitions/list/participating') {
    return { mainTab: 'competitions', statusFilter: 'Participating', detailId: null };
  }
  if (lowerPath === 'competitions/list/upcoming') {
    return { mainTab: 'competitions', statusFilter: 'Upcoming', detailId: null };
  }
  if (lowerPath === 'competitions/list/ended') {
    return { mainTab: 'competitions', statusFilter: 'Ended', detailId: null };
  }
  if (
    lowerPath === 'competitions' ||
    lowerPath === 'competitions/list' ||
    lowerPath === 'competitions/list/in-progress'
  ) {
    return { mainTab: 'competitions', statusFilter: 'In Progress', detailId: null };
  }

  const detailMatch = pathPart.match(/^competitions\/([^/?#]+)$/i);
  if (detailMatch && detailMatch[1] && detailMatch[1].toLowerCase() !== 'list') {
    const q = (params.get('q') ?? '').toLowerCase();
    const backFilter: CompetitionStatusFilter =
      q === 'upcoming'
        ? 'Upcoming'
        : q === 'participating'
          ? 'Participating'
          : 'In Progress';
    return {
      mainTab: 'competitions',
      statusFilter: backFilter,
      detailId: decodeURIComponent(detailMatch[1]),
    };
  }

  return { mainTab: 'competitions', statusFilter: 'In Progress', detailId: null };
}

/* ==========================================================================
   HERO ARENA ARTWORK — Official XM Hero WebP with exact 3840x2268 crop math
   (--hero-crop-top: 718, --hero-banner-height: 300px -> h=439px, w=743px)
   + inline 3D Golden XM Trophy Cup SVG fallback
   ========================================================================== */
const HeroArenaTrophyFallbackSvg: React.FC = () => (
  <svg
    viewBox="0 0 560 260"
    className="w-full h-full object-cover select-none pointer-events-none"
    preserveAspectRatio="xMaxYMid slice"
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="arena-spot-main" cx="82%" cy="18%" r="72%">
        <stop offset="0%" stopColor="#6ea0ea" stopOpacity="0.68" />
        <stop offset="32%" stopColor="#26457d" stopOpacity="0.52" />
        <stop offset="68%" stopColor="#0a1630" stopOpacity="0.35" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="trophy-gold-cup" x1="0%" y1="0%" x2="100%" y2="12%">
        <stop offset="0%" stopColor="#854d0e" />
        <stop offset="22%" stopColor="#eab308" />
        <stop offset="46%" stopColor="#fef08a" />
        <stop offset="68%" stopColor="#d97706" />
        <stop offset="88%" stopColor="#92400e" />
        <stop offset="100%" stopColor="#fde047" />
      </linearGradient>
      <linearGradient id="podium-navy" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#0f172a" />
        <stop offset="45%" stopColor="#3b5079" />
        <stop offset="100%" stopColor="#0b1222" />
      </linearGradient>
    </defs>
    <rect x="0" y="0" width="560" height="260" fill="url(#arena-spot-main)" />
    <g transform="translate(316, 18)">
      <rect x="14" y="196" width="132" height="36" rx="3" fill="url(#podium-navy)" />
      <rect x="42" y="179" width="76" height="15" rx="3" fill="url(#trophy-gold-cup)" />
      <path d="M62 178 C66 164 68 152 68 140 L92 140 C92 152 94 164 98 178 Z" fill="url(#trophy-gold-cup)" />
      <path d="M32 42 L128 42 C126 98 114 136 80 142 C46 136 34 98 32 42 Z" fill="url(#trophy-gold-cup)" />
    </g>
  </svg>
);

const HeroArenaTrophyVisual: React.FC = () => {
  const [failed, setFailed] = useState(false);
  if (failed) return <HeroArenaTrophyFallbackSvg />;
  return (
    <img
      src="https://apigw.tp-serv.com/pubapi/social-competitions/v1/public/images/competitions/heroes/vKZTkjKNH7l27TY2GSjnXs0KP15g4Hzf8AsYEHIk.webp"
      alt=""
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover md:w-[743px] md:h-[439px] md:max-w-none md:object-fill md:absolute md:bottom-0 md:-right-[52px] select-none pointer-events-none"
    />
  );
};

/* ==========================================================================
   3D CARD ARTWORK FALLBACKS (only used if official CDN PNG fails offline)
   ========================================================================== */
const CardBannerFallbackSvg: React.FC<{ theme: CompetitionArtTheme }> = ({ theme }) => {
  if (theme === 'demo-weekly') {
    return (
      <svg viewBox="0 0 380 280" className="w-full h-auto block select-none pointer-events-none">
        <defs>
          <radialGradient id="fb-dw-glow" cx="52%" cy="46%" r="55%">
            <stop offset="0%" stopColor="#9333ea" stopOpacity="0.9" />
            <stop offset="55%" stopColor="#4c1d95" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#260864" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="fb-dw-gold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#92400e" />
          </linearGradient>
        </defs>
        <rect width="380" height="280" fill="url(#fb-dw-glow)" />
        <g transform="translate(130, 44)">
          <path d="M24 20 L100 20 C98 70 88 102 62 108 C36 102 26 70 24 20 Z" fill="url(#fb-dw-gold)" />
          <rect x="38" y="130" width="48" height="12" rx="3" fill="url(#fb-dw-gold)" />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 380 280" className="w-full h-auto block select-none pointer-events-none">
      <defs>
        <radialGradient id="fb-da-glow" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.82" />
          <stop offset="60%" stopColor="#0f2557" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="380" height="280" fill="url(#fb-da-glow)" />
      <g transform="translate(188, 142) rotate(-14)">
        <ellipse cx="0" cy="0" rx="76" ry="62" fill="#2563eb" stroke="#93c5fd" strokeWidth="2" />
        <ellipse cx="0" cy="0" rx="58" ry="46" fill="#eff6ff" />
        <text x="0" y="28" textAnchor="middle" fill="#0f2557" fontSize="22" fontWeight="900">
          24h
        </text>
      </g>
    </svg>
  );
};

/* ==========================================================================
   FULL-BLEED 356.66 x 442 COMPETITION POSTER CARD (final_step_67, step_19, step_23)
   ========================================================================== */
const CompetitionPosterCard: React.FC<{
  comp: CompetitionItem;
  elapsedSec: number;
  isJoined: boolean;
  onOpenDetail?: (comp: CompetitionItem) => void;
}> = ({ comp, elapsedSec, isJoined, onOpenDetail }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const isEnded = comp.status === 'ended';
  const clickable = !isEnded && Boolean(onOpenDetail);

  const remainingSec = Math.max(0, comp.initialSecondsLeft - elapsedSec);
  const timerPrefix = comp.countdownPrefix === 'STARTS IN' ? 'Starts In' : 'Ends In';
  const activeParticipants = comp.participants + (isJoined ? 1 : 0);
  const maxParticipants = comp.maxParticipants;
  const fillPct =
    typeof maxParticipants === 'number' && maxParticipants > 0
      ? Math.min(100, (activeParticipants / maxParticipants) * 100)
      : 0;

  return (
    <article
      onClick={clickable ? () => onOpenDetail?.(comp) : undefined}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      onKeyDown={
        clickable
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenDetail?.(comp);
              }
            }
          : undefined
      }
      style={{ backgroundColor: comp.gradientColor }}
      className={`h-[442px] rounded-[20px] p-[20px] relative overflow-hidden flex flex-col justify-between select-none text-left ${
        clickable
          ? 'cursor-pointer transition-transform duration-200 hover:-translate-y-[1px]'
          : 'cursor-default'
      }`}
    >
      {/* Full-bleed Background Image + Smooth Gradient Overlay (.competition-card-bg-container) */}
      <div className="absolute inset-0 pointer-events-none">
        {!imgFailed ? (
          <img
            src={comp.bannerUrl}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`w-full h-auto object-contain object-top transition-opacity ${
              isEnded ? 'opacity-65' : 'opacity-100'
            }`}
          />
        ) : (
          <CardBannerFallbackSvg theme={comp.theme} />
        )}

        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0) 38%, ${comp.gradientColor}d9 64%, ${comp.gradientColor} 78%, ${comp.gradientColor} 100%)`,
          }}
        />
      </div>

      {/* Top Row: Empty on In Progress / Upcoming; ENDED Checkmark Pill on Ended */}
      <div className="relative z-10 flex items-center justify-between">
        {isEnded ? (
          <div className="inline-flex items-center gap-[5px] h-[24px] px-[10px] rounded-full bg-white/[0.18] backdrop-blur-md text-white text-[11px] leading-none font-semibold uppercase tracking-[0.02em]">
            <CompEndedCheckIcon className="w-[11px] h-[11px]" />
            <span>ENDED</span>
          </div>
        ) : isJoined ? (
          <div className="inline-flex items-center gap-[5px] h-[24px] px-[10px] rounded-full bg-[#17b26a]/85 backdrop-blur-md text-white text-[11px] leading-none font-semibold uppercase tracking-[0.02em]">
            <span>PARTICIPATING</span>
          </div>
        ) : (
          <span />
        )}
      </div>

      {/* Bottom Info Content */}
      <div className="relative z-10">
        {/* Entry Fee + Countdown Frosted Pills (only on In Progress & Upcoming) */}
        {!isEnded && (
          <div className="flex items-center gap-[6px] mb-[12px] flex-wrap">
            <div className="inline-flex items-center gap-[5px] h-[24px] px-[10px] rounded-full bg-white/[0.20] backdrop-blur-md text-white text-[11px] leading-none font-semibold uppercase">
              <CompEntryBanknoteIcon className="w-[11px] h-[9px]" />
              <span>{comp.entryBadge}</span>
            </div>

            <div className="inline-flex items-center gap-[5px] h-[24px] px-[10px] rounded-full bg-white/[0.20] backdrop-blur-md text-white text-[11px] leading-none font-semibold uppercase tabular-nums">
              <CompClockIcon className="w-[12px] h-[12px]" />
              <span>
                {timerPrefix} {formatCardCountdown(remainingSec)}
              </span>
            </div>
          </div>
        )}

        {/* Competition Title */}
        <p className="font-extrabold text-[20px] leading-[26px] text-white mt-0 mb-[8px]">
          {comp.title}
        </p>

        {/* PRIZE POOL Label with Verbatim 12x12 Gold Gradient Sparkle Stars */}
        <p className="flex items-center gap-[4px] text-[12px] leading-[16px] font-medium uppercase m-0">
          <CompPrizeSparklesIcon className="w-[12px] h-[12px]" />
          <span className="text-white opacity-65">Prize Pool</span>
        </p>

        {/* Large Gold Prize Pool Value */}
        <p className="text-[34px] leading-[40px] font-extrabold text-[#f7c948] tracking-[-0.02em] tabular-nums mt-[2px] mb-[14px]">
          {comp.prizePool}
        </p>

        {/* Participants Filling Indicator (Progress Bar on capped Daily Arena; Avatars + Count on all) */}
        {typeof maxParticipants === 'number' ? (
          <div>
            <div
              data-testid="progress-bar"
              className="w-full h-[4px] rounded-full bg-white/[0.18] overflow-hidden"
            >
              <div
                className="h-full rounded-full bg-[#17b26a]"
                style={{ width: `${Math.max(0.5, fillPct)}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-[5px] mt-[10px] text-[13px] leading-[18px]">
              <ParticipantsMascotCluster />
              <span className="tabular-nums">
                <span className="font-semibold text-white">{activeParticipants}</span>
                <span className="text-[#94a3b8]">
                  /{maxParticipants.toLocaleString('en-US')}
                </span>
              </span>
              <span className="text-white font-semibold">participants</span>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-[5px] text-[13px] leading-[18px]">
            <ParticipantsMascotCluster />
            <span className="text-white font-semibold tabular-nums">
              {activeParticipants}+ Participants
            </span>
          </div>
        )}
      </div>
    </article>
  );
};

const COMP_RIPPLE_DELAYS_MS = [0, -375, -750, -1125] as const;

const AnimatedParticipatingEmptyRingsSvg: React.FC = () => (
  <svg
    viewBox="0 0 150 150"
    width={148}
    height={148}
    className="w-[148px] h-[148px] shrink-0 block text-[#475569] select-none"
    fill="none"
    aria-hidden="true"
  >
    <g transform="translate(75, 75)">
      {COMP_RIPPLE_DELAYS_MS.map((delayMs) => (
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

/* ==========================================================================
   MAIN COMPETITIONS PAGE — Exact 1:1 Match to https://my.xm.com/competitions/*
   ========================================================================== */
export const CompetitionsPage: React.FC = () => {
  const {
    navigate,
    selectedAccount,
    showToast,
    joinedCompetitions,
    setJoinedCompetitions,
  } = useAppState();

  const initialRoute = parseCompetitionsRouteFromHash();
  const [mainTab, setMainTab] = useState<MainCompetitionsTab>(initialRoute.mainTab);
  const [statusFilter, setStatusFilter] = useState<CompetitionStatusFilter>(
    initialRoute.statusFilter
  );
  const [detailCompId, setDetailCompId] = useState<string | null>(initialRoute.detailId);

  // Drift-free wall-clock 1000ms live countdown ticker so Ends In Xh Ym Zs ticks every second
  const mountTsRef = useRef<number>(Date.now());
  const [elapsedSec, setElapsedSec] = useState<number>(0);

  useEffect(() => {
    mountTsRef.current = Date.now();
    const id = window.setInterval(() => {
      const next = Math.floor((Date.now() - mountTsRef.current) / 1000);
      setElapsedSec((prev) => (prev === next ? prev : next));
    }, 250);
    return () => window.clearInterval(id);
  }, []);

  // Normalize bare #/competitions to live XM's default In Progress route & sync Back/Forward
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const raw = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
      if (raw === 'competitions' || raw === 'competitions/list') {
        window.history.replaceState(null, '', STATUS_HASH_BY_FILTER['In Progress']);
      }
    }
    const onHashChange = () => {
      const parsed = parseCompetitionsRouteFromHash();
      setMainTab(parsed.mainTab);
      setStatusFilter(parsed.statusFilter);
      setDetailCompId(parsed.detailId);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const updateRouteHash = useCallback((nextHash: string) => {
    if (typeof window !== 'undefined' && window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }, []);

  const joinedIdSet = useMemo(
    () => new Set(joinedCompetitions.map((j) => j.competitionId)),
    [joinedCompetitions]
  );

  const allCompById = useMemo(() => {
    const map = new Map<string, CompetitionItem>();
    [...IN_PROGRESS_COMPETITIONS, ...UPCOMING_COMPETITIONS, ...ENDED_COMPETITIONS].forEach(
      (c) => map.set(c.id, c)
    );
    // Support legacy localStorage ID 'demo-weekly' if present
    if (IN_PROGRESS_COMPETITIONS[0]) {
      map.set('demo-weekly', IN_PROGRESS_COMPETITIONS[0]);
    }
    return map;
  }, []);

  const activeDetailComp = useMemo(
    () => (detailCompId ? allCompById.get(detailCompId) ?? null : null),
    [allCompById, detailCompId]
  );

  const handleSelectMainTab = (tab: MainCompetitionsTab) => {
    setMainTab(tab);
    setDetailCompId(null);
    if (tab === 'hall-of-fame') {
      updateRouteHash('#/competitions/hall-of-fame');
    } else if (tab === 'history') {
      updateRouteHash('#/competitions/history');
    } else {
      updateRouteHash(STATUS_HASH_BY_FILTER[statusFilter]);
    }
  };

  const handleSelectStatusFilter = (pill: CompetitionStatusFilter) => {
    setStatusFilter(pill);
    setDetailCompId(null);
    updateRouteHash(STATUS_HASH_BY_FILTER[pill]);
  };

  const handleOpenCompetitionDetail = (comp: CompetitionItem) => {
    if (comp.status === 'ended') return;
    setDetailCompId(comp.id);
    const qParam =
      statusFilter === 'Participating'
        ? 'participating'
        : comp.status === 'upcoming'
          ? 'upcoming'
          : 'in-progress';
    updateRouteHash(`#/competitions/${encodeURIComponent(comp.id)}?q=${qParam}`);
    if (typeof document !== 'undefined') {
      const scroller = document.querySelector('.xm-scroll-container');
      if (scroller) scroller.scrollTop = 0;
    }
  };

  const handleBackFromDetail = () => {
    setDetailCompId(null);
    updateRouteHash(STATUS_HASH_BY_FILTER[statusFilter]);
  };

  const handleStartCompeting = (comp: CompetitionItem) => {
    if (joinedIdSet.has(comp.id)) {
      navigate('markets', { symbol: comp.featuredSymbol });
      return;
    }

    const entry: JoinedCompetition = {
      competitionId: comp.id,
      joinedAt: 'Just now',
      rank: Math.max(12, Math.floor(comp.participants * 0.25)),
      returnPercent: 0.0,
      trades: 0,
      prizeEstimate: `${comp.prizes.paidCountLabel} (${comp.prizePool})`,
    };

    setJoinedCompetitions((prev) => [entry, ...prev]);
    showToast(
      `Joined ${comp.title}! Competition Bonus account linked to Verified profile (#${selectedAccount.id}).`
    );
  };

  const participatingCards = useMemo(() => {
    const items: CompetitionItem[] = [];
    joinedCompetitions.forEach((j) => {
      const c = allCompById.get(j.competitionId);
      if (c && !items.some((existing) => existing.id === c.id)) {
        items.push(c);
      }
    });
    return items;
  }, [allCompById, joinedCompetitions]);

  return (
    <div className="w-full max-w-[1150px] mx-auto px-[16px] desktop:px-[24px] pb-[48px]">
      {/* Sticky Top Header & Underline Tabs (Matches step_95_shot_1..3.png) */}
      <div className="sticky top-0 z-20 bg-[#0f172a] pt-[12px]">
        {/* Page Title (h1Box: h=56, 24px bold white) */}
        <h1 className="min-h-[56px] py-[12px] flex items-center text-[24px] leading-[32px] font-bold text-white m-0">
          Competitions
        </h1>

        {/* Top Underline Navigation Bar: Competitions | Hall of Fame | History (h=32, gap=16px) */}
        <div>
          <div
            role="tablist"
            aria-label="Competitions Navigation"
            className="inline-flex items-center gap-[16px] border-b border-white/[0.12]"
          >
            {(
              [
                { id: 'competitions', label: 'Competitions' },
                { id: 'hall-of-fame', label: 'Hall of Fame' },
                { id: 'history', label: 'History' },
              ] as const
            ).map((tab) => {
              const active = mainTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectMainTab(tab.id)}
                  className={`h-[32px] -mb-[1px] text-[14px] leading-[20px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'text-white border-b-[2px] border-[#2e90fa]'
                      : 'text-[#94a3b8] hover:text-white border-b-[2px] border-transparent'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ====================================================================
          MAIN TAB 1: COMPETITIONS (List View or In-Page 2-Column Detail View)
          ==================================================================== */}
      {mainTab === 'competitions' && (
        <>
          {activeDetailComp ? (
            <CompetitionDetailView
              competition={activeDetailComp}
              elapsedSec={elapsedSec}
              isJoined={joinedIdSet.has(activeDetailComp.id)}
              onBack={handleBackFromDetail}
              onStartCompeting={handleStartCompeting}
            />
          ) : (
            <div className="pt-[16px]">
              {/* 1102 x 300 Black Hero Banner Card (final_step_67.png & step_15.json) */}
              <section
                aria-label="Enter the Competitions arena"
                className="w-full rounded-[24px] bg-black overflow-hidden relative flex flex-col md:flex-row items-center md:h-[300px]"
              >
                {/* Left Black Fade Overlay matching common-hero ::before */}
                <div
                  className="hidden md:block absolute inset-0 z-[1] pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(90deg, #000000 0%, #000000 50%, rgba(0, 0, 0, 0) 78%)',
                  }}
                />

                {/* Left Text Column (md:flex-[0_1_571px] md:ps-10) */}
                <div className="relative z-[2] flex flex-col pt-[24px] px-[16px] md:z-10 md:flex-[0_1_571px] md:min-w-0 md:ps-[40px] md:pe-0 md:pt-0 text-center md:text-left">
                  <h5 className="my-[4px] text-[14px] leading-[20px] font-medium uppercase text-[#fec84b] m-0">
                    DAILY BATTLES. REAL MARKETS. BIG REWARDS
                  </h5>
                  <h2 className="my-[4px] text-[28px] leading-[36px] desktop:text-[36px] desktop:leading-[48px] desktop:tracking-[-0.72px] font-bold bg-gradient-to-r from-[#ffffff] via-[#e2e8f0] to-[#94a3b8] bg-clip-text text-transparent m-0">
                    Enter the Competitions arena
                  </h2>
                  <p className="my-[4px] text-[14px] desktop:text-[16px] desktop:leading-[24px] font-medium text-[#94a3b8] max-w-[495px] mx-auto md:mx-0">
                    Battle traders worldwide to secure your place at the top of the leaderboard
                    and win cash prizes.
                  </p>
                </div>

                {/* Right 3D Golden Trophy Arena Visual */}
                <div className="relative w-full h-[220px] md:h-full md:flex-1 md:min-w-[180px] overflow-hidden md:overflow-visible">
                  <HeroArenaTrophyVisual />
                </div>
              </section>

              {/* 4 Status Filter Pills: Participating | In Progress | Upcoming | Ended (py-4, gap-1, h-7 / 28px) */}
              <div className="py-[16px]">
                <div
                  role="tablist"
                  aria-label="Competition Status Filter"
                  className="flex items-center gap-[4px] overflow-x-auto"
                >
                  {STATUS_PILLS.map((pill) => {
                    const isActive = statusFilter === pill;
                    return (
                      <button
                        key={pill}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => handleSelectStatusFilter(pill)}
                        className={`h-[32px] desktop:h-[28px] px-[16px] desktop:px-[12px] rounded-full text-[12px] leading-[16px] font-semibold inline-flex items-center justify-center whitespace-nowrap transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#f8f9fd] text-[#0c111d]'
                            : 'bg-[#94a3b8]/[0.14] hover:bg-[#94a3b8]/[0.22] text-[#94a3b8] hover:text-white'
                        }`}
                      >
                        {pill}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* STATUS 1: PARTICIPATING (step_15.png & step_17.json) */}
              {statusFilter === 'Participating' && (
                <section aria-label="Participating Competitions">
                  {participatingCards.length === 0 ? (
                    <div className="pt-[40px] pb-[24px] flex flex-col items-center justify-center text-center">
                      <AnimatedParticipatingEmptyRingsSvg />
                      <p className="mt-[22px] mb-[20px] text-[14px] leading-[20px] text-[#94a3b8]">
                        You are not currently participating in any competitions — join one to
                        get started.
                      </p>
                      <button
                        type="button"
                        onClick={() => handleSelectStatusFilter('In Progress')}
                        className="h-[40px] px-[16px] rounded-[8px] bg-[#2e7cf6] hover:bg-[#1570ef] text-white text-[14px] font-semibold inline-flex items-center justify-center transition-colors cursor-pointer"
                      >
                        Find Competitions
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 min-[1366px]:grid-cols-3 gap-[16px]">
                      {participatingCards.map((comp) => (
                        <CompetitionPosterCard
                          key={comp.id}
                          comp={comp}
                          elapsedSec={elapsedSec}
                          isJoined={true}
                          onOpenDetail={handleOpenCompetitionDetail}
                        />
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* STATUS 2: IN PROGRESS (2 cards at 1280x800: DEMO WEEKLY & $5,000 Daily Arena — step_95_shot_1.png) */}
              {statusFilter === 'In Progress' && (
                <section
                  aria-label="In Progress Competitions"
                  className="grid grid-cols-1 sm:grid-cols-2 min-[1366px]:grid-cols-3 gap-[16px]"
                >
                  {IN_PROGRESS_COMPETITIONS.map((comp) => (
                    <CompetitionPosterCard
                      key={comp.id}
                      comp={comp}
                      elapsedSec={elapsedSec}
                      isJoined={joinedIdSet.has(comp.id)}
                      onOpenDetail={handleOpenCompetitionDetail}
                    />
                  ))}
                </section>
              )}

              {/* STATUS 3: UPCOMING (2 cards: DEMO WEEKLY & $5,000 Daily Arena — step_95_shot_2.png) */}
              {statusFilter === 'Upcoming' && (
                <section
                  aria-label="Upcoming Competitions"
                  className="grid grid-cols-1 sm:grid-cols-2 min-[1366px]:grid-cols-3 gap-[16px]"
                >
                  {UPCOMING_COMPETITIONS.map((comp) => (
                    <CompetitionPosterCard
                      key={comp.id}
                      comp={comp}
                      elapsedSec={elapsedSec}
                      isJoined={joinedIdSet.has(comp.id)}
                      onOpenDetail={handleOpenCompetitionDetail}
                    />
                  ))}
                </section>
              )}

              {/* STATUS 4: ENDED (19 real historical cards, non-clickable — step_95_shot_3.png) */}
              {statusFilter === 'Ended' && (
                <section
                  aria-label="Ended Competitions"
                  className="grid grid-cols-1 sm:grid-cols-2 min-[1366px]:grid-cols-3 gap-[16px]"
                >
                  {ENDED_COMPETITIONS.map((comp) => (
                    <CompetitionPosterCard
                      key={comp.id}
                      comp={comp}
                      elapsedSec={elapsedSec}
                      isJoined={false}
                    />
                  ))}
                </section>
              )}
            </div>
          )}
        </>
      )}

      {/* ====================================================================
          MAIN TAB 2: HALL OF FAME (step_26.png & step_30.png)
          ==================================================================== */}
      {mainTab === 'hall-of-fame' && <HallOfFameView />}

      {/* ====================================================================
          MAIN TAB 3: HISTORY (6-Column Table — Matches step_97_shot_3.png & step_97.json)
          ==================================================================== */}
      {mainTab === 'history' && (
        <section aria-label="Competitions History" className="w-full pt-[16px]">
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse">
              <thead>
                <tr className="h-[40px] bg-[#242e42] text-[#94a3b8] text-[12px] font-medium select-none">
                  <th className="text-left pl-[16px] font-medium w-[240px]">Competition</th>
                  <th className="text-center font-medium">Start Date</th>
                  <th className="text-center font-medium">End Date</th>
                  <th className="text-center font-medium">Account Type</th>
                  <th className="text-center font-medium">Rank</th>
                  <th className="text-center font-medium">Prize</th>
                </tr>
              </thead>
              <tbody>
                {COMPETITION_HISTORY_ROWS.map((row) => (
                  <tr
                    key={row.id}
                    className="h-[72px] hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="pl-[16px] text-[13px] font-semibold text-white">
                      {row.competition}
                    </td>
                    <td className="text-center text-[13px] text-[#94a3b8] tabular-nums">
                      {row.startDate}
                    </td>
                    <td className="text-center text-[13px] text-[#94a3b8] tabular-nums">
                      {row.endDate}
                    </td>
                    <td className="text-center text-[13px] text-[#94a3b8]">
                      {row.accountType}
                    </td>
                    <td className="text-center text-[13px] text-[#94a3b8] tabular-nums">
                      {row.rank}
                    </td>
                    <td className="text-center text-[13px] text-[#94a3b8] tabular-nums">
                      {row.prize}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
