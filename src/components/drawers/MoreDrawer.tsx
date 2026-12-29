import React, { useRef, useState } from 'react';
import { useAppState } from '../../context/AppStateContext';
import { DepositBonusArtwork, XClose24Icon } from '../Icons';
import { VerbatimMoreTileIcon, type MoreTileIconKey } from './MoreDrawerIcons';
import {
  CALCULATOR_INSTRUMENTS,
  LEVERAGE_OPTIONS,
  QUICK_START_STEPS,
} from '../../data/accountHubData';

type MoreSectionId =
  | 'popular'
  | 'rewards'
  | 'tools'
  | 'education'
  | 'funding'
  | 'platforms'
  | 'support';

type InlineToolView = null | 'calculator' | 'quick-start';

interface MoreTileItem {
  id: string;
  label: string;
  iconKey: MoreTileIconKey;
  onClick: () => void;
}

interface MoreSectionConfig {
  id: MoreSectionId;
  title: string;
  tiles: MoreTileItem[];
}

export const MoreDrawer: React.FC = () => {
  const { navigate, setLeftDrawer, setRightDrawer, openFundingDrawer, openSupport, showToast } =
    useAppState();
  const [activeCategory, setActiveCategory] = useState<MoreSectionId>('popular');
  const [inlineTool, setInlineTool] = useState<InlineToolView>(null);

  // Mini Pip & Margin Calculator state
  const [calcSymbol, setCalcSymbol] = useState<string>(CALCULATOR_INSTRUMENTS[0].symbol);
  const [lotSize, setLotSize] = useState<string>('1.00');
  const [leverage, setLeverage] = useState<number>(1000);
  const [completedSteps, setCompletedSteps] = useState<string[]>(
    QUICK_START_STEPS.filter((s) => s.defaultCompleted).map((s) => s.id)
  );

  const sectionRefs = useRef<Partial<Record<MoreSectionId, HTMLElement | null>>>({});
  const pillsRef = useRef<HTMLDivElement | null>(null);
  const [pillThumb, setPillThumb] = useState({ leftPct: 0, widthPct: 38 });

  const handlePillsScroll = () => {
    const el = pillsRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    if (scrollWidth <= clientWidth) {
      setPillThumb({ leftPct: 0, widthPct: 100 });
      return;
    }
    const widthPct = Math.max(24, (clientWidth / scrollWidth) * 100);
    const maxScroll = scrollWidth - clientWidth;
    const leftPct = (scrollLeft / maxScroll) * (100 - widthPct);
    setPillThumb({ leftPct, widthPct });
  };

  const scrollToSection = (id: MoreSectionId) => {
    setActiveCategory(id);
    const target = sectionRefs.current[id];
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const sections: MoreSectionConfig[] = [
    {
      id: 'popular',
      title: 'Popular',
      tiles: [
        {
          id: 'copy-trading',
          label: 'Copy Trading',
          iconKey: 'popular_copy_trading',
          onClick: () => {
            navigate('copy-trading');
            setLeftDrawer(null);
          },
        },
        {
          id: 'competitions',
          label: 'Competitions',
          iconKey: 'popular_competitions',
          onClick: () => {
            navigate('competitions');
            setLeftDrawer(null);
          },
        },
      ],
    },
    {
      id: 'rewards',
      title: 'Rewards',
      tiles: [
        {
          id: 'bonuses',
          label: 'Bonuses',
          iconKey: 'rewards_bonuses',
          onClick: () => {
            openFundingDrawer('methods');
            showToast('100% Deposit Bonus up to $100 active on eligible Real deposits');
          },
        },
        {
          id: 'refer-friend',
          label: 'Refer a Friend',
          iconKey: 'rewards_refer_a_friend',
          onClick: () => {
            setLeftDrawer(null);
            showToast('Refer a Friend — Earn up to $80 per qualified referral');
          },
        },
        {
          id: 'traders-club',
          label: 'XM Traders Club',
          iconKey: 'rewards_xm_traders_club',
          onClick: () => {
            navigate('traders-club');
            setLeftDrawer(null);
          },
        },
        {
          id: 'marketplace',
          label: 'Marketplace',
          iconKey: 'rewards_marketplace',
          onClick: () => {
            navigate('traders-club');
            setLeftDrawer(null);
            showToast('XM Marketplace — redeem XMC coins in XM Traders Club');
          },
        },
      ],
    },
    {
      id: 'tools',
      title: 'Tools',
      tiles: [
        {
          id: 'news',
          label: 'News',
          iconKey: 'tools_news',
          onClick: () => setLeftDrawer('news'),
        },
        {
          id: 'analysis',
          label: 'Analysis',
          iconKey: 'tools_analysis',
          onClick: () => {
            setLeftDrawer('news');
            showToast('Market Analysis & Reuters AI Briefings opened');
          },
        },
        {
          id: 'economic-calendar',
          label: 'Economic Calendar',
          iconKey: 'tools_economic_calendar',
          onClick: () => {
            setLeftDrawer('news');
            showToast('Economic Calendar events synced with Reuters feed');
          },
        },
        {
          id: 'trading-central',
          label: 'Trading Central',
          iconKey: 'tools_trading_central',
          onClick: () => {
            navigate('markets');
            setLeftDrawer(null);
            showToast('Trading Central technical insights active on Markets');
          },
        },
        {
          id: 'calculators',
          label: 'Forex Calculators',
          iconKey: 'tools_forex_calculators',
          onClick: () => setInlineTool('calculator'),
        },
        {
          id: 'vps',
          label: 'VPS',
          iconKey: 'tools_vps',
          onClick: () =>
            showToast('XM Virtual Private Server (VPS) — ultra-low latency execution'),
        },
        {
          id: 'corporate-events',
          label: 'Corporate Events',
          iconKey: 'tools_corporate_events',
          onClick: () => showToast('Corporate Events & earnings schedule synced'),
        },
        {
          id: 'index-dividends',
          label: 'Index Dividends',
          iconKey: 'tools_index_dividends',
          onClick: () => showToast('Cash & Future Index Dividend adjustments table'),
        },
        {
          id: 'bank-holidays',
          label: 'Bank Holidays',
          iconKey: 'tools_bank_holidays',
          onClick: () => showToast('Upcoming market & bank holiday trading hours'),
        },
      ],
    },
    {
      id: 'education',
      title: 'Education',
      tiles: [
        {
          id: 'videos',
          label: 'Educational Videos',
          iconKey: 'education_educational_videos',
          onClick: () => showToast('XM Video Academy — 85+ platform & strategy tutorials'),
        },
        {
          id: 'quick-start',
          label: 'Quick Start',
          iconKey: 'education_quick_start',
          onClick: () => setInlineTool('quick-start'),
        },
        {
          id: 'webinars',
          label: 'Webinars',
          iconKey: 'education_webinars',
          onClick: () =>
            showToast('XM Webinars — multilingual daily sessions with market instructors'),
        },
        {
          id: 'live-education',
          label: 'Live Education',
          iconKey: 'education_live_education',
          onClick: () => showToast('XM Live Education rooms — next session today at 16:00 GMT'),
        },
        {
          id: 'event-schedule',
          label: 'Event Schedule',
          iconKey: 'education_event_schedule',
          onClick: () => showToast('XM Live Education & Webinar Event Schedule'),
        },
        {
          id: 'interactive-tutorials',
          label: 'Interactive Tutorials',
          iconKey: 'education_interactive_tutorials',
          onClick: () => showToast('Interactive trading tutorials ready'),
        },
        {
          id: 'platform-tutorials',
          label: 'Platform Tutorials',
          iconKey: 'education_platform_tutorials',
          onClick: () => showToast('Platform video walkthroughs opened'),
        },
      ],
    },
    {
      id: 'funding',
      title: 'Funding',
      tiles: [
        {
          id: 'deposit',
          label: 'Deposit',
          iconKey: 'funding_deposit',
          onClick: () => {
            openFundingDrawer('methods');
          },
        },
        {
          id: 'withdraw',
          label: 'Withdraw',
          iconKey: 'funding_withdraw',
          onClick: () => {
            openFundingDrawer('withdraw');
          },
        },
        {
          id: 'mywallet',
          label: 'MyWallet',
          iconKey: 'funding_mywallet',
          onClick: () => {
            openFundingDrawer('hub');
          },
        },
      ],
    },
    {
      id: 'platforms',
      title: 'Platforms',
      tiles: [
        {
          id: 'mt5',
          label: 'MT5 Platform',
          iconKey: 'platforms_mt5_platform',
          onClick: () => showToast('MetaTrader 5 installer ready for macOS / Windows'),
        },
        {
          id: 'mt4',
          label: 'MT4 Platform',
          iconKey: 'platforms_mt4_platform',
          onClick: () => showToast('MetaTrader 4 installer ready for macOS / Windows'),
        },
        {
          id: 'xm-app',
          label: 'XM App',
          iconKey: 'platforms_xm_app',
          onClick: () => showToast('XM App available on iOS App Store & Google Play'),
        },
      ],
    },
    {
      id: 'support',
      title: 'Support',
      tiles: [
        {
          id: 'help-center',
          label: 'Help Center',
          iconKey: 'support_help_center',
          onClick: () => {
            setLeftDrawer(null);
            openSupport();
          },
        },
        {
          id: 'live-chat',
          label: 'Live Chat',
          iconKey: 'support_live_chat',
          onClick: () => {
            setLeftDrawer(null);
            openSupport();
          },
        },
        {
          id: 'submit-question',
          label: 'Submit a Question',
          iconKey: 'support_submit_a_question',
          onClick: () => {
            setLeftDrawer(null);
            openSupport();
          },
        },
      ],
    },
  ];

  const calcInstrument =
    CALCULATOR_INSTRUMENTS.find((c) => c.symbol === calcSymbol) ?? CALCULATOR_INSTRUMENTS[0];
  const parsedLots = Math.max(0.01, Number(lotSize) || 0.01);
  const pipValue = (
    calcInstrument.contractSize *
    calcInstrument.pipSize *
    parsedLots *
    calcInstrument.usdQuoteFactor
  ).toFixed(2);
  const reqMargin = ((calcInstrument.notionalUsdPerLot * parsedLots) / leverage).toFixed(2);

  return (
    <aside
      aria-label="More navigation drawer"
      className="w-full desktop:w-[312px] h-full shrink-0 bg-[#0f172a] border-r border-[#253048] flex flex-col overflow-hidden"
    >
      {/* Header (h-[58px]) */}
      <div className="h-[58px] pl-[22px] pr-[18px] flex items-center justify-between shrink-0">
        {inlineTool ? (
          <button
            type="button"
            onClick={() => setInlineTool(null)}
            className="flex items-center gap-[8px] text-[15px] font-bold text-white hover:text-[#53b1fd] cursor-pointer"
          >
            <svg viewBox="0 0 16 16" className="w-[16px] h-[16px]" fill="none">
              <path
                d="M10 3.5L5.5 8L10 12.5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>{inlineTool === 'calculator' ? 'Pip & Margin Calculator' : 'Quick Start'}</span>
          </button>
        ) : (
          <h2 className="text-[18px] leading-[26px] font-bold text-white tracking-[-0.01em] m-0">
            More
          </h2>
        )}

        <button
          type="button"
          aria-label="Close More drawer"
          onClick={() => setLeftDrawer(null)}
          className="w-[28px] h-[28px] rounded-full flex items-center justify-center text-[#cbd5e1] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <XClose24Icon className="w-[22px] h-[22px]" />
        </button>
      </div>

      {/* Inline Tool Sub-View (Pip & Margin Calculator OR Quick Start) */}
      {inlineTool === 'calculator' && (
        <div className="flex-1 overflow-y-auto xm-scroll-container px-[22px] pb-[24px] flex flex-col gap-[14px]">
          <div className="rounded-[12px] bg-[#182135] border border-[#253048] p-[14px] flex flex-col gap-[12px]">
            <div>
              <label className="block text-[11.5px] text-[#94a3b8] mb-[6px]">Instrument</label>
              <select
                value={calcSymbol}
                onChange={(e) => setCalcSymbol(e.target.value)}
                className="w-full h-[38px] rounded-[10px] bg-[#0f172a] border border-[#28344d] px-[10px] text-[13px] text-white focus:outline-none focus:border-[#2e90fa]"
              >
                {CALCULATOR_INSTRUMENTS.map((inst) => (
                  <option key={inst.symbol} value={inst.symbol}>
                    {inst.symbol} — {inst.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-[10px]">
              <div>
                <label className="block text-[11.5px] text-[#94a3b8] mb-[6px]">Volume (Lots)</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={lotSize}
                  onChange={(e) => setLotSize(e.target.value)}
                  className="w-full h-[38px] rounded-[10px] bg-[#0f172a] border border-[#28344d] px-[10px] text-[13px] text-white tabular-nums focus:outline-none focus:border-[#2e90fa]"
                />
              </div>
              <div>
                <label className="block text-[11.5px] text-[#94a3b8] mb-[6px]">Leverage</label>
                <select
                  value={leverage}
                  onChange={(e) => setLeverage(Number(e.target.value))}
                  className="w-full h-[38px] rounded-[10px] bg-[#0f172a] border border-[#28344d] px-[10px] text-[13px] text-white tabular-nums focus:outline-none focus:border-[#2e90fa]"
                >
                  {LEVERAGE_OPTIONS.map((lev) => (
                    <option key={lev} value={lev}>
                      1:{lev}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="rounded-[10px] bg-[#0f172a] border border-[#253048] p-[12px] grid grid-cols-2 gap-[10px] tabular-nums">
              <div>
                <div className="text-[11px] text-[#8e9bb0]">
                  Pip Value ({calcInstrument.pipLabel})
                </div>
                <div className="text-[16px] font-bold text-[#47cd89] mt-[2px]">${pipValue}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#8e9bb0]">Required Margin</div>
                <div className="text-[16px] font-bold text-white mt-[2px]">${reqMargin}</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                navigate('markets', { symbol: calcSymbol });
                setLeftDrawer(null);
              }}
              className="w-full h-[40px] rounded-[10px] bg-[#0b7eff] hover:bg-[#1f8bff] text-white text-[13.5px] font-semibold cursor-pointer"
            >
              Trade {calcSymbol}
            </button>
          </div>
        </div>
      )}

      {inlineTool === 'quick-start' && (
        <div className="flex-1 overflow-y-auto xm-scroll-container px-[22px] pb-[24px] flex flex-col gap-[10px]">
          <div className="text-[12px] text-[#94a3b8] mb-[2px]">
            {completedSteps.length} of {QUICK_START_STEPS.length} onboarding milestones complete
          </div>
          {QUICK_START_STEPS.map((step) => {
            const done = completedSteps.includes(step.id);
            return (
              <div
                key={step.id}
                className="rounded-[12px] bg-[#182135] border border-[#253048] p-[12px] flex flex-col gap-[8px]"
              >
                <div className="flex items-start justify-between gap-[8px]">
                  <button
                    type="button"
                    onClick={() =>
                      setCompletedSteps((prev) =>
                        prev.includes(step.id)
                          ? prev.filter((id) => id !== step.id)
                          : [...prev, step.id]
                      )
                    }
                    className="flex items-start gap-[8px] text-left cursor-pointer"
                  >
                    <span
                      className={`mt-[2px] w-[16px] h-[16px] rounded-full flex items-center justify-center shrink-0 border ${
                        done
                          ? 'bg-[#17b26a] border-[#17b26a] text-white'
                          : 'border-[#475569] text-transparent'
                      }`}
                    >
                      <svg viewBox="0 0 12 12" className="w-[10px] h-[10px]" fill="none">
                        <path
                          d="M2.5 6.2L4.9 8.5L9.5 3.6"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    <div>
                      <div className="text-[13px] font-semibold text-white">{step.title}</div>
                      <div className="text-[11.5px] text-[#94a3b8] mt-[2px]">
                        {step.description}
                      </div>
                    </div>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (step.id === 'verify-profile') {
                      setLeftDrawer(null);
                      setRightDrawer('profile');
                    } else {
                      navigate(step.route);
                      setLeftDrawer(null);
                    }
                  }}
                  className="self-end text-[11.5px] font-semibold text-[#53b1fd] hover:text-white cursor-pointer"
                >
                  {step.actionLabel} →
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Main 312px More Drawer Feed (1:1 match to step_77_shot_1.png & step_77_shot_2.png) */}
      {!inlineTool && (
        <div className="flex-1 overflow-y-auto xm-scroll-container pb-[28px]">
          {/* Horizontal Promo Cards (scrolls away when scrolling down, matching step_77_shot_2.png) */}
          <div className="px-[22px] pb-[16px]">
            <div className="flex items-center gap-[12px] overflow-x-auto no-scrollbar">
              {/* Card 1: XM Competitions */}
              <button
                type="button"
                onClick={() => {
                  navigate('competitions');
                  setLeftDrawer(null);
                }}
                style={{
                  background: 'linear-gradient(68deg, #160452 0%, #2c107a 48%, #4c1d95 100%)',
                }}
                className="w-[248px] h-[94px] shrink-0 rounded-[16px] overflow-hidden p-[14px] inline-flex items-start text-left relative group cursor-pointer"
              >
                <img
                  src="https://apigw.tp-serv.com/pubapi/trading/v1/xm-bonus/assets/landing-page-images/pwa/global/ongoing-promos/xm_competitions_v5.webp"
                  alt=""
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none z-0 group-hover:scale-[1.02] transition-transform duration-300"
                />
                <div className="relative z-10 w-[156px] shrink-0 flex flex-col gap-[6px]">
                  <div className="text-[13px] font-bold leading-[17px] text-white">
                    XM Competitions
                  </div>
                  <div className="text-[11px] leading-[15px] text-white/90 font-normal line-clamp-2">
                    100 winners each week. $25,000 guaranteed prize pool.
                  </div>
                </div>
              </button>

              {/* Card 2: Get a 100% Deposit Bonus (Vibrant coral-red + 3D Gift Box matching step_77_shot_1.png) */}
              <button
                type="button"
                onClick={() => openFundingDrawer('methods')}
                style={{
                  background: 'linear-gradient(108deg, #f04438 0%, #d92d20 55%, #7a1c18 100%)',
                }}
                className="w-[248px] h-[94px] shrink-0 rounded-[16px] overflow-hidden p-[14px] inline-flex items-center justify-between text-left relative group cursor-pointer"
              >
                <div className="relative z-10 w-[152px] shrink-0 flex flex-col gap-[6px]">
                  <div className="text-[13px] font-bold leading-[17px] text-white">
                    Get a 100% Deposit Bonus
                  </div>
                  <div className="text-[11px] leading-[15px] text-white/90 font-normal line-clamp-2">
                    Claim up to $100 in extra trading capital
                  </div>
                </div>
                <div className="relative z-10 -mr-[10px] scale-[0.82] origin-right">
                  <DepositBonusArtwork />
                </div>
              </button>

              {/* Card 3: Copy Proven Trading Strategies */}
              <button
                type="button"
                onClick={() => {
                  navigate('copy-trading');
                  setLeftDrawer(null);
                }}
                style={{
                  background: 'linear-gradient(102deg, #0b1320 0%, #142238 60%, #1d3557 100%)',
                }}
                className="w-[248px] h-[94px] shrink-0 rounded-[16px] overflow-hidden p-[14px] inline-flex items-start text-left relative group cursor-pointer"
              >
                <img
                  src="https://apigw.tp-serv.com/pubapi/trading/v1/xm-bonus/assets/landing-page-images/pwa/brand/ongoing-promos/global-promo-copy-trading-v5.webp"
                  alt=""
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none z-0 group-hover:scale-[1.02] transition-transform duration-300"
                />
                <div className="relative z-10 w-[156px] shrink-0 flex flex-col gap-[6px]">
                  <div className="text-[13px] font-bold leading-[17px] text-white">
                    Copy Proven Trading Strategies
                  </div>
                  <div className="text-[11px] leading-[15px] text-white/90 font-normal">
                    Earn when they do.
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Sticky Category Filter Pills + 4px Horizontal Scrollbar (matches step_77_shot_1 & step_77_shot_2) */}
          <div className="sticky top-0 z-20 bg-[#0f172a] pt-[2px]">
            <div className="px-[22px] pb-[10px]">
              <div
                ref={pillsRef}
                onScroll={handlePillsScroll}
                className="flex items-center gap-[8px] overflow-x-auto no-scrollbar"
              >
                {sections.map((sec) => {
                  const active = activeCategory === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => scrollToSection(sec.id)}
                      className={`shrink-0 h-[32px] px-[14px] rounded-full text-[13px] transition-colors cursor-pointer ${
                        active
                          ? 'bg-white text-[#0f172a] font-semibold'
                          : 'bg-[#182135] hover:bg-[#222e47] text-[#94a3b8] font-medium'
                      }`}
                    >
                      {sec.title}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="h-[4px] w-full bg-[#1a2338] relative overflow-hidden">
              <div
                className="h-full bg-[#52607a] rounded-full transition-all duration-100"
                style={{
                  width: `${pillThumb.widthPct}%`,
                  marginLeft: `${pillThumb.leftPct}%`,
                }}
              />
            </div>
          </div>

          {/* Grouped 2-Column 125x106 Tile Cards with 16px Gap */}
          <div className="px-[22px] pt-[16px] space-y-[24px]">
            {sections.map((section) => (
              <section
                key={section.id}
                ref={(el) => {
                  sectionRefs.current[section.id] = el;
                }}
                aria-label={section.title}
              >
                <h3 className="text-[15px] leading-[22px] font-bold text-white mb-[12px] mt-0">
                  {section.title}
                </h3>
                <div className="grid grid-cols-2 gap-[16px]">
                  {section.tiles.map((tile) => (
                    <button
                      key={tile.id}
                      type="button"
                      onClick={tile.onClick}
                      className="w-full h-[106px] rounded-[12px] bg-[#182135] hover:bg-[#202c46] px-[8px] py-[14px] flex flex-col items-center justify-center gap-[10px] transition-colors cursor-pointer group"
                    >
                      <div className="w-[40px] h-[40px] rounded-[10px] bg-[#070b14] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <VerbatimMoreTileIcon iconKey={tile.iconKey} />
                      </div>
                      <span className="text-[12px] font-medium text-[#e2e8f0] text-center leading-[15px]">
                        {tile.label}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
};
