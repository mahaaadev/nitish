import React, { useRef, useState } from 'react';
import { useAppState } from '../../context/AppStateContext';
import { XClose24Icon } from '../Icons';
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
          onClick: () => showToast('XM Virtual Private Server (VPS) — ultra-low latency execution'),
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
          onClick: () => showToast('XM Webinars — multilingual daily sessions with market instructors'),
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
      className="w-full desktop:w-[320px] h-full shrink-0 bg-[#101729] border-r border-[#1d263a] flex flex-col overflow-hidden"
    >
      {/* Header (h-[56px]) */}
      <div className="h-[56px] px-[16px] flex items-center justify-between shrink-0">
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
          <h2 className="text-[18px] font-bold text-white tracking-[-0.01em] m-0">More</h2>
        )}

        <button
          type="button"
          aria-label="Close More drawer"
          onClick={() => setLeftDrawer(null)}
          className="w-[32px] h-[32px] rounded-full flex items-center justify-center text-[#cbd5e1] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <XClose24Icon className="w-[24px] h-[24px]" />
        </button>
      </div>

      {/* Inline Tool Sub-View (Pip & Margin Calculator OR Quick Start) */}
      {inlineTool === 'calculator' && (
        <div className="flex-1 overflow-y-auto xm-scroll-container px-[16px] pb-[24px] flex flex-col gap-[14px]">
          <div className="rounded-[14px] bg-[#171f33] border border-[#232d45] p-[14px] flex flex-col gap-[12px]">
            <div>
              <label className="block text-[11.5px] text-[#94a3b8] mb-[6px]">Instrument</label>
              <select
                value={calcSymbol}
                onChange={(e) => setCalcSymbol(e.target.value)}
                className="w-full h-[38px] rounded-[10px] bg-[#101729] border border-[#28344d] px-[10px] text-[13px] text-white focus:outline-none focus:border-[#2e90fa]"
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
                  className="w-full h-[38px] rounded-[10px] bg-[#101729] border border-[#28344d] px-[10px] text-[13px] text-white tabular-nums focus:outline-none focus:border-[#2e90fa]"
                />
              </div>
              <div>
                <label className="block text-[11.5px] text-[#94a3b8] mb-[6px]">Leverage</label>
                <select
                  value={leverage}
                  onChange={(e) => setLeverage(Number(e.target.value))}
                  className="w-full h-[38px] rounded-[10px] bg-[#101729] border border-[#28344d] px-[10px] text-[13px] text-white tabular-nums focus:outline-none focus:border-[#2e90fa]"
                >
                  {LEVERAGE_OPTIONS.map((lev) => (
                    <option key={lev} value={lev}>
                      1:{lev}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="rounded-[12px] bg-[#101729] border border-[#1d263a] p-[12px] grid grid-cols-2 gap-[10px] tabular-nums">
              <div>
                <div className="text-[11px] text-[#8e9bb0]">Pip Value ({calcInstrument.pipLabel})</div>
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
              className="w-full h-[38px] rounded-[10px] bg-[#1570ef] hover:bg-[#2e90fa] text-white text-[13px] font-semibold cursor-pointer"
            >
              Trade {calcSymbol}
            </button>
          </div>
        </div>
      )}

      {inlineTool === 'quick-start' && (
        <div className="flex-1 overflow-y-auto xm-scroll-container px-[16px] pb-[24px] flex flex-col gap-[10px]">
          <div className="text-[12px] text-[#94a3b8] mb-[2px]">
            {completedSteps.length} of {QUICK_START_STEPS.length} onboarding milestones complete
          </div>
          {QUICK_START_STEPS.map((step) => {
            const done = completedSteps.includes(step.id);
            return (
              <div
                key={step.id}
                className="rounded-[14px] bg-[#171f33] border border-[#232d45] p-[12px] flex flex-col gap-[8px]"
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

      {/* Main More Drawer Feed (matches step_126_shot_2_more.png pixel-for-pixel) */}
      {!inlineTool && (
        <>
          {/* Mini Horizontal Promo Cards (Exact live XM .small 258x88 full-bleed 3D WebP cards) */}
          <div className="px-[16px] pb-[14px] shrink-0">
            <div className="flex items-center gap-[12px] overflow-x-auto no-scrollbar">
              {[
                {
                  id: 'more-eoy',
                  title: 'End-of-Year Deposit Bonus',
                  desc: 'Claim your 100% Deposit Bonus up to $500 before 4 January',
                  img: 'https://apigw.tp-serv.com/pubapi/trading/v1/xm-bonus/assets/landing-page-images/pwa/brand/seasonal-promos/nrc-db-dec2026-v1.webp',
                  bg: 'linear-gradient(102deg, #11151d 0%, #1f2631 58%, #2e3644 100%)',
                  onClick: () => {
                    openFundingDrawer('methods');
                  },
                },
                {
                  id: 'more-comp',
                  title: 'XM Competitions',
                  desc: '100 winners each week. $25,000 guaranteed prize pool.',
                  img: 'https://apigw.tp-serv.com/pubapi/trading/v1/xm-bonus/assets/landing-page-images/pwa/global/ongoing-promos/xm_competitions_v5.webp',
                  bg: 'linear-gradient(68deg, #110247 0%, #240c68 48%, #481c96 100%)',
                  onClick: () => {
                    navigate('competitions');
                    setLeftDrawer(null);
                  },
                },
                {
                  id: 'more-copy',
                  title: 'Copy Proven Trading Strategies',
                  desc: 'Earn when they do.',
                  img: 'https://apigw.tp-serv.com/pubapi/trading/v1/xm-bonus/assets/landing-page-images/pwa/brand/ongoing-promos/global-promo-copy-trading-v5.webp',
                  bg: 'linear-gradient(102deg, #0b1320 0%, #142238 60%, #1d3557 100%)',
                  onClick: () => {
                    navigate('copy-trading');
                    setLeftDrawer(null);
                  },
                },
                {
                  id: 'more-raf',
                  title: 'Refer a Friend',
                  desc: 'Earn $80 for every successful referral',
                  img: 'https://apigw.tp-serv.com/pubapi/trading/v1/xm-bonus/assets/landing-page-images/pwa/global/ongoing-promos/global-promo-raf-v1.webp',
                  bg: 'linear-gradient(102deg, #0b3c9c 0%, #155eef 58%, #2e90fa 100%)',
                  onClick: () => {
                    setLeftDrawer(null);
                    showToast('Refer a Friend — Earn $80 for every successful referral');
                  },
                },
              ].map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={card.onClick}
                  className="w-[258px] h-[88px] shrink-0 rounded-[20px] overflow-hidden p-[12px] inline-flex items-start text-left relative group cursor-pointer"
                  style={{ background: card.bg }}
                >
                  <img
                    src={card.img}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none z-0 group-hover:scale-[1.02] transition-transform duration-300"
                  />
                  <div className="relative z-10 w-[158px] shrink-0 flex flex-col gap-[4px]">
                    <div className="text-[12.5px] font-semibold leading-[16px] text-white line-clamp-2">
                      {card.title}
                    </div>
                    <div className="text-[11px] leading-[14px] text-white font-normal line-clamp-2">
                      {card.desc}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Horizontal Category Filter Pills */}
          <div className="px-[16px] pb-[10px] shrink-0">
            <div className="flex items-center gap-[8px] overflow-x-auto no-scrollbar">
              {sections.map((sec) => {
                const active = activeCategory === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => scrollToSection(sec.id)}
                    className={`shrink-0 h-[32px] px-[14px] rounded-full text-[12.5px] transition-colors cursor-pointer ${
                      active
                        ? 'bg-white text-[#0f172a] font-semibold'
                        : 'bg-[#1a2236] hover:bg-[#232e47] text-[#cbd5e1] font-medium'
                    }`}
                  >
                    {sec.title}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Subtle horizontal scroll-track bar matching step_126_shot_2_more.png */}
          <div className="h-[4px] w-full bg-[#1a2338] shrink-0 relative overflow-hidden">
            <div className="h-full w-[112px] bg-[#52607a] rounded-full" />
          </div>

          {/* Scrollable Grouped 2-Column Square Tile Cards */}
          <div className="flex-1 overflow-y-auto xm-scroll-container px-[16px] pt-[14px] pb-[28px] space-y-[20px]">
            {sections.map((section) => (
              <section
                key={section.id}
                ref={(el) => {
                  sectionRefs.current[section.id] = el;
                }}
                aria-label={section.title}
              >
                <h3 className="text-[14px] font-semibold text-white mb-[10px] mt-0">
                  {section.title}
                </h3>
                <div className="grid grid-cols-2 gap-[10px]">
                  {section.tiles.map((tile) => (
                    <button
                      key={tile.id}
                      type="button"
                      onClick={tile.onClick}
                      className="rounded-[14px] bg-[#171f33] hover:bg-[#1f2942] border border-white/[0.03] px-[10px] py-[14px] h-[106px] flex flex-col items-center justify-center gap-[10px] transition-colors cursor-pointer group"
                    >
                      <div className="w-[40px] h-[40px] rounded-[10px] bg-[#0f1626] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <VerbatimMoreTileIcon iconKey={tile.iconKey} />
                      </div>
                      <span className="text-[11.5px] font-medium text-[#e2e8f0] text-center leading-[15px]">
                        {tile.label}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </aside>
  );
};
