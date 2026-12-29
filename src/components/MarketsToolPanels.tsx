import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  MARKET_INSTRUMENTS,
  SEARCH_MODAL_CATEGORIES,
  formatDisplaySymbol,
  formatPrice,
  getInstrumentBadgeCategory,
  matchesSearchCategory,
  type MarketInstrument,
  type SearchModalCategory,
} from '../data/marketsData';
import type { InstrumentIconKey } from '../data/dashboardData';
import { useAppState } from '../context/AppStateContext';
import {
  AiSummaryIcon,
  InstrumentIcon,
  ReutersLogoIcon,
  UsFlagCircle,
  XClose24Icon,
  XmCdnInstrumentImg,
} from './Icons';
import type { ChartOverlayLine } from './TradingViewRealChart';

export type RightToolPanelId =
  | 'order'
  | 'ask-ai'
  | 'trade-ideas'
  | 'insights'
  | 'events'
  | 'news-analysis';

interface PanelHeaderProps {
  title: string;
  onClose: () => void;
}

const RightPanelHeader: React.FC<PanelHeaderProps> = ({ title, onClose }) => (
  <div className="h-[57px] shrink-0 px-[16px] flex items-center justify-between border-b border-[#253048]">
    <h3 className="text-[18px] font-semibold leading-[28px] text-white m-0">{title}</h3>
    <button
      type="button"
      aria-label={`Close ${title}`}
      onClick={onClose}
      className="w-[28px] h-[28px] rounded-lg hover:bg-white/[0.06] text-[#94a3b8] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
    >
      <XClose24Icon className="w-[20px] h-[20px]" />
    </button>
  </div>
);

const XmResearchIcon: React.FC = () => (
  <svg viewBox="0 0 20 20" className="w-[16px] h-[16px] shrink-0" fill="none">
    <rect width="20" height="20" rx="4" fill="#1570ef" />
    <path
      d="M5 13.5L8.2 9.2L10.8 11.4L14.8 6.5"
      stroke="#ffffff"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="14.8" cy="6.5" r="1.4" fill="#ffffff" />
  </svg>
);

/* ==========================================================================
   Helper Icons for Right-Rail Panels (Live XM Doc-Sparkle & Country Flags)
   ========================================================================== */
const DocSparkleSummaryIcon: React.FC = () => (
  <svg viewBox="0 0 20 20" className="w-[15px] h-[15px] block" fill="none">
    <path
      d="M6.5 3.5H11.8L15 6.7V15.5C15 16.33 14.33 17 13.5 17H6.5C5.67 17 5 16.33 5 15.5V5C5 4.17 5.67 3.5 6.5 3.5Z"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M7.5 9.5H12.5M7.5 12.5H11" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
    <path
      d="M15.2 2.2L15.8 3.8L17.4 4.4L15.8 5L15.2 6.6L14.6 5L13 4.4L14.6 3.8L15.2 2.2Z"
      fill="#c084fc"
    />
  </svg>
);

const MacroRegionFlag: React.FC<{ region: 'US' | 'EU' | 'UK' | 'JP' }> = ({ region }) => {
  if (region === 'US') return <UsFlagCircle size={18} />;
  if (region === 'EU') {
    return (
      <span className="w-[18px] h-[18px] rounded-full bg-[#1d4ed8] flex items-center justify-center text-[9px] text-[#fde047] font-bold shrink-0">
        EU
      </span>
    );
  }
  if (region === 'UK') {
    return (
      <span className="w-[18px] h-[18px] rounded-full bg-[#1e3a8a] border border-white/25 flex items-center justify-center text-[8.5px] text-white font-bold shrink-0">
        UK
      </span>
    );
  }
  return (
    <span className="w-[18px] h-[18px] rounded-full bg-white flex items-center justify-center shrink-0">
      <span className="w-[8px] h-[8px] rounded-full bg-[#dc2626]" />
    </span>
  );
};

/* ==========================================================================
   1. ASK AI PANEL (Multi-Turn Live Context Thread + '?' Info Popover)
   ========================================================================== */
interface AiThreadMessage {
  id: string;
  question: string;
  answer: string;
  time: string;
}

export const AskAiPanel: React.FC<{
  instrument: MarketInstrument;
  onClose: () => void;
  onVerifyAccount: () => void;
}> = ({ instrument, onClose, onVerifyAccount }) => {
  const { selectedAccount } = useAppState();
  const isVerified = true;
  const displaySym = formatDisplaySymbol(instrument.symbol, selectedAccount);
  const cleanSym = displaySym.replace(/(\.i)?#$/, '');
  const [thread, setThread] = useState<AiThreadMessage[]>([]);
  const [questionInput, setQuestionInput] = useState<string>('');
  const [usedQuestions, setUsedQuestions] = useState<number>(0);
  const [helpOpen, setHelpOpen] = useState<boolean>(false);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const prompts = [
    `What is driving ${cleanSym} higher with weaker dollar and lower risk aversion?`,
    `Can ${cleanSym} extend gains if US stocks and Nasdaq keep rising?`,
    `How might flat Treasury yields affect ${cleanSym} after its recent rally?`,
    `Is ${cleanSym} reacting more to dollar weakness or equity market strength?`,
  ];

  const buildAiAnswer = (q: string): string => {
    const low = Math.min(instrument.low24h, instrument.bid * 0.996);
    const high = Math.max(instrument.high24h, instrument.ask * 1.004);
    const ql = q.toLowerCase();
    if (ql.includes('support') || ql.includes('resistance') || ql.includes('level') || ql.includes('target')) {
      return `${displaySym} is trading at ${formatPrice(instrument.bid, instrument.decimals)} / ${formatPrice(
        instrument.ask,
        instrument.decimals
      )}. Immediate intraday support sits near ${formatPrice(low, instrument.decimals)}, while topside resistance is clustered around ${formatPrice(
        high,
        instrument.decimals
      )}. Buyer positioning currently stands at ${instrument.sentiment.buyPercent}%.`;
    }
    if (ql.includes('yield') || ql.includes('fed') || ql.includes('rate')) {
      return `Flat-to-softer US Treasury yields are reducing real-rate headwinds on ${displaySym} (${instrument.changeLabel} today). Watch upcoming US PMI and FOMC minutes for rate-path repricing around ${formatPrice(
        instrument.bid,
        instrument.decimals
      )}.`;
    }
    if (ql.includes('stock') || ql.includes('nasdaq') || ql.includes('equity')) {
      return `Cross-asset risk appetite remains constructive for ${displaySym}, with ${instrument.sentiment.buyPercent}% Buy vs ${instrument.sentiment.sellPercent}% Sell client sentiment. Sustained equity momentum favors tests toward ${formatPrice(
        high,
        instrument.decimals
      )}, provided ${formatPrice(low, instrument.decimals)} holds.`;
    }
    return `${displaySym} (${instrument.changeLabel} intraday) currently reflects ${instrument.sentiment.buyPercent}% buyer sentiment around ${formatPrice(
      instrument.bid,
      instrument.decimals
    )}. Short-term price action is tracking USD liquidity flows and the ${formatPrice(
      low,
      instrument.decimals
    )} – ${formatPrice(high, instrument.decimals)} session range.`;
  };

  const handleAsk = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || usedQuestions >= 10) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    setThread((prev) => [
      ...prev,
      {
        id: `ai-${Date.now()}`,
        question: trimmed,
        answer: buildAiAnswer(trimmed),
        time: `${hh}:${mm}`,
      },
    ]);
    setUsedQuestions((n) => Math.min(10, n + 1));
    setQuestionInput('');
    window.setTimeout(() => scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 40);
  };

  return (
    <div className="w-full h-full flex flex-col bg-[#0f172a] overflow-hidden relative">
      <div className="h-[57px] shrink-0 px-[16px] flex items-center justify-between border-b border-[#253048]">
        <div className="flex items-center gap-[10px]">
          <h3 className="text-[18px] font-semibold leading-[28px] text-white m-0">Ask AI</h3>
          {thread.length > 0 && (
            <button
              type="button"
              onClick={() => setThread([])}
              className="px-[8px] py-[2px] rounded-[6px] bg-[#1b253b] hover:bg-[#25324e] text-[11px] font-medium text-[#94a3b8] hover:text-white cursor-pointer transition-colors"
            >
              New chat
            </button>
          )}
        </div>
        <button
          type="button"
          aria-label="Close Ask AI"
          onClick={onClose}
          className="w-[28px] h-[28px] rounded-lg hover:bg-white/[0.06] text-[#94a3b8] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
        >
          <XClose24Icon className="w-[20px] h-[20px]" />
        </button>
      </div>

      <div className="flex-1 min-h-0 flex flex-col justify-between p-[16px] overflow-y-auto no-scrollbar">
        {thread.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-[24px]">
            <svg viewBox="0 0 64 64" className="w-[58px] h-[58px] mb-[16px]" fill="none">
              <defs>
                <linearGradient
                  id="xm-ask-ai-star"
                  x1="8"
                  y1="8"
                  x2="56"
                  y2="56"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#a855f7" />
                  <stop offset="55%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#38bdf8" />
                </linearGradient>
              </defs>
              <path
                d="M28 7L33.8 22.2L49 28L33.8 33.8L28 49L22.2 33.8L7 28L22.2 22.2L28 7Z"
                fill="url(#xm-ask-ai-star)"
              />
              <path
                d="M47.5 9.5L49.7 14.8L55 17L49.7 19.2L47.5 24.5L45.3 19.2L40 17L45.3 14.8L47.5 9.5Z"
                fill="#c084fc"
              />
            </svg>
            <div className="text-[19px] font-bold text-white leading-[26px]">
              What can I help with?
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col gap-[12px] pb-[12px]">
            {thread.map((msg) => (
              <div key={msg.id} className="flex flex-col gap-[8px]">
                <div className="self-end max-w-[88%] rounded-[14px] rounded-br-[4px] bg-[#1e3a8a]/55 border border-[#2e90fa]/30 px-[12px] py-[9px] text-[12.5px] text-white">
                  {msg.question}
                </div>
                <div className="self-start w-full rounded-[14px] rounded-tl-[4px] bg-[#182135] border border-white/[0.07] p-[13px] text-left">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#a78bfa] mb-[5px]">
                    <span>XM AI · {displaySym}</span>
                    <span className="text-[#64758b] font-normal tabular-nums">{msg.time}</span>
                  </div>
                  <p className="text-[12.5px] leading-[18.5px] text-[#cbd5e1] m-0">{msg.answer}</p>
                </div>
              </div>
            ))}
            <div ref={scrollEndRef} />
          </div>
        )}

        {/* Bottom 4 Prompt Suggestions & Verified Input (Exact #182135 cards + #0f172a/#253048 pill from step_293_shot_1) */}
        <div className="flex flex-col gap-[12px] shrink-0">
          <div className="flex gap-[8px] overflow-x-auto xm-scroll-container pb-[4px]">
            {prompts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handleAsk(p)}
                className="w-[186px] shrink-0 rounded-[12px] bg-[#182135] hover:bg-[#1f2a42] border border-[#253048] px-[14px] py-[13px] text-left text-[12px] leading-[17px] text-[#cbd5e1] hover:text-white transition-colors cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>

          {isVerified ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAsk(questionInput);
              }}
              className="w-full h-[46px] rounded-full bg-[#0f172a] border border-[#253048] focus-within:border-[#2e90fa] pl-[16px] pr-[6px] flex items-center gap-[8px]"
            >
              <input
                type="text"
                disabled={usedQuestions >= 10}
                value={questionInput}
                onChange={(e) => setQuestionInput(e.target.value)}
                placeholder={
                  usedQuestions >= 10
                    ? 'Daily 10/10 question limit reached'
                    : `Ask XM AI about ${cleanSym}...`
                }
                className="flex-1 bg-transparent border-0 outline-none text-[12.5px] text-white placeholder-[#64758b]"
              />
              <button
                type="submit"
                disabled={usedQuestions >= 10 || !questionInput.trim()}
                aria-label="Send question"
                className={`w-[34px] h-[34px] rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  usedQuestions < 10 && questionInput.trim()
                    ? 'bg-[#1570ef] hover:bg-[#2e90fa] text-white cursor-pointer'
                    : 'bg-[#232f48] text-[#64758b] cursor-not-allowed'
                }`}
              >
                <svg viewBox="0 0 16 16" className="w-[14px] h-[14px]" fill="none">
                  <path
                    d="M8 12.5V3.5M8 3.5L4.5 7M8 3.5L11.5 7"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={onVerifyAccount}
              className="w-full h-[46px] rounded-full bg-[#151e32] hover:bg-[#1b2740] border border-[#2a3856] px-[14px] text-[12.5px] font-medium text-[#94a3b8] transition-colors cursor-pointer"
            >
              <span className="text-[#3b82f6] font-semibold">Verify your account</span> to unlock XM AI
            </button>
          )}

          <div className="relative flex items-center justify-between text-[11.5px] text-[#7b89a0] px-[2px]">
            <button
              type="button"
              title="About XM AI"
              aria-label="About XM AI"
              onClick={() => setHelpOpen((o) => !o)}
              className="w-[18px] h-[18px] rounded-full border border-[#3b82f6]/60 text-[#3b82f6] hover:bg-[#3b82f6]/15 inline-flex items-center justify-center text-[10.5px] cursor-pointer"
            >
              ?
            </button>

            {helpOpen && (
              <div className="absolute left-0 bottom-[26px] w-[264px] rounded-[10px] bg-[#1e293b] border border-white/10 shadow-2xl p-[11px] text-[11.5px] leading-[16.5px] text-[#cbd5e1] z-30">
                <div className="font-semibold text-white mb-[3px]">XM AI Market Assistant</div>
                Responses synthesize live market feeds, Reuters headlines, and technical indicators for
                educational purposes only and do not constitute investment advice. Verified accounts
                receive 10 questions per day (resets 00:00 UTC).
              </div>
            )}

            <span className="inline-flex items-center gap-[5px] tabular-nums">
              <svg viewBox="0 0 16 16" className="w-[13px] h-[13px] text-[#7b89a0]" fill="none">
                <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.4" />
                <path
                  d="M8 4.8V8.2L10.3 9.5"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>Daily Questions:</span>
              <span className="text-[#3b82f6] font-semibold">
                {isVerified ? `${usedQuestions}/10` : '0/0'}
              </span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   2. TRADE IDEAS PANEL (Interactive Detail View + Plot on Chart + Copy to Ticket)
   ========================================================================== */
export const TradeIdeasPanel: React.FC<{
  instrument: MarketInstrument;
  renderIcon: (inst: MarketInstrument, size: number) => React.ReactNode;
  onClose: () => void;
  onSelectIdea: (text: string) => void;
  activePlottedId?: string | null;
  onPlotSignalLevels?: (signalId: string | null, lines: ChartOverlayLine[]) => void;
  onApplyToTicket?: (payload: { direction: 'buy' | 'sell'; tp: string; sl: string }) => void;
}> = ({
  instrument,
  renderIcon,
  onClose,
  onSelectIdea,
  activePlottedId = null,
  onPlotSignalLevels,
  onApplyToTicket,
}) => {
  const { selectedAccount } = useAppState();
  const displaySym = formatDisplaySymbol(instrument.symbol, selectedAccount);
  const [selectedSignalId, setSelectedSignalId] = useState<string | null>('sig-1');
  const [viewMode, setViewMode] = useState<'signals' | 'radar'>('signals');

  const signals = useMemo(() => {
    const mid = instrument.bid;
    const step = Math.max(mid * 0.0045, Math.pow(10, -instrument.decimals) * 35);
    return [
      {
        id: 'sig-1',
        horizon: '30 mins',
        bias: 'Bullish' as const,
        status: 'In Progress',
        expired: false,
        confidence: 78,
        pivot: mid - step * 0.35,
        target1: mid + step * 1.25,
        target2: mid + step * 2.1,
        stop: mid - step * 1.05,
        pattern: 'Ascending Channel Continuation',
        summary: `Intraday momentum remains constructive above pivot ${formatPrice(
          mid - step * 0.35,
          instrument.decimals
        )}, targeting ${formatPrice(mid + step * 1.25, instrument.decimals)} and ${formatPrice(
          mid + step * 2.1,
          instrument.decimals
        )}.`,
      },
      {
        id: 'sig-2',
        horizon: '15 mins',
        bias: 'Bearish' as const,
        status: '23:59',
        expired: false,
        confidence: 69,
        pivot: mid + step * 0.45,
        target1: mid - step * 1.1,
        target2: mid - step * 1.85,
        stop: mid + step * 1.15,
        pattern: 'Intraday Supply Rejection',
        summary: `A break below short-term intraday support opens room toward ${formatPrice(
          mid - step * 1.1,
          instrument.decimals
        )} while capped below ${formatPrice(mid + step * 1.15, instrument.decimals)}.`,
      },
      {
        id: 'sig-3',
        horizon: '4 hours',
        bias: 'Bullish' as const,
        status: '23:59',
        expired: false,
        confidence: 82,
        pivot: mid - step * 0.9,
        target1: mid + step * 2.4,
        target2: mid + step * 3.8,
        stop: mid - step * 1.9,
        pattern: 'Key Support Rebound',
        summary: `4H structure holds higher lows above ${formatPrice(
          mid - step * 0.9,
          instrument.decimals
        )} with upside extension potential toward ${formatPrice(
          mid + step * 2.4,
          instrument.decimals
        )}.`,
      },
      {
        id: 'sig-4',
        horizon: '30 mins',
        bias: 'Bullish' as const,
        status: 'Expired',
        expired: true,
        confidence: 74,
        pivot: mid - step * 1.5,
        target1: mid - step * 0.2,
        target2: mid + step * 0.4,
        stop: mid - step * 2.2,
        pattern: 'Prior Session Breakout (Target Reached)',
        summary: 'Previous intraday target zone was completed during the prior session.',
      },
    ];
  }, [instrument.bid, instrument.decimals]);

  return (
    <div className="w-full h-full flex flex-col bg-[#0f172a] overflow-hidden">
      <RightPanelHeader title="Trade Ideas" onClose={onClose} />

      <div className="px-[16px] pt-[10px] pb-[8px] flex items-center justify-between border-b border-[#253048] shrink-0">
        <div className="flex items-center gap-[6px]">
          <button
            type="button"
            onClick={() => setViewMode('signals')}
            className={`h-[26px] px-[10px] rounded-full text-[11.5px] font-semibold cursor-pointer transition-colors ${
              viewMode === 'signals'
                ? 'bg-white text-[#0f172a]'
                : 'bg-[#182135] text-[#94a3b8] hover:text-white'
            }`}
          >
            Active Ideas (3)
          </button>
          <button
            type="button"
            onClick={() => setViewMode('radar')}
            className={`h-[26px] px-[10px] rounded-full text-[11.5px] font-semibold cursor-pointer transition-colors ${
              viewMode === 'radar'
                ? 'bg-white text-[#0f172a]'
                : 'bg-[#182135] text-[#94a3b8] hover:text-white'
            }`}
          >
            Live Scanner
          </button>
        </div>
        {activePlottedId && onPlotSignalLevels && (
          <button
            type="button"
            onClick={() => onPlotSignalLevels(null, [])}
            className="text-[11px] font-medium text-[#60a5fa] hover:underline cursor-pointer"
          >
            Clear chart
          </button>
        )}
      </div>

      {viewMode === 'radar' ? (
        <div className="flex-1 flex flex-col items-center justify-center p-[24px] text-center">
          <div className="relative w-[84px] h-[84px] flex items-center justify-center mb-[14px]">
            <span className="absolute inset-0 rounded-full border border-[#2e90fa]/25 animate-ping" />
            <span className="w-[64px] h-[64px] rounded-full bg-[#172034] border border-[#25324e] flex items-center justify-center text-[#64758b]">
              <svg viewBox="0 0 24 24" className="w-[30px] h-[30px]" fill="none">
                <circle cx="12" cy="12" r="2.2" fill="#3b82f6" />
                <path
                  d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.8 5.8a8.8 8.8 0 0 0 0 12.4M18.2 5.8a8.8 8.8 0 0 1 0 12.4"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </div>
          <div className="text-[14px] font-semibold text-white">Scanning for Trade Ideas</div>
          <p className="mt-[6px] text-[12px] leading-[17px] text-[#8e9bb0] max-w-[240px]">
            Monitoring real-time {displaySym} intraday breakouts, Autochartist channels, and key pivot
            levels.
          </p>
          <button
            type="button"
            onClick={() => setViewMode('signals')}
            className="mt-[14px] h-[34px] px-[14px] rounded-[8px] bg-[#182135] hover:bg-[#232f48] border border-[#2a3856] text-[12px] font-semibold text-white cursor-pointer"
          >
            View 3 Detected Signals
          </button>
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar p-[14px] flex flex-col gap-[10px]">
          {signals.map((sig) => {
            const isExpanded = selectedSignalId === sig.id;
            const isPlotted = activePlottedId === sig.id;

            return (
              <div
                key={sig.id}
                className={`w-full rounded-[12px] border transition-colors overflow-hidden ${
                  sig.expired
                    ? 'bg-[#182135]/70 border-[#253048] opacity-60'
                    : isExpanded
                      ? 'bg-[#182135] border-[#2e90fa]/60'
                      : 'bg-[#182135] hover:bg-[#1e2942] border-[#253048]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSignalId(isExpanded ? null : sig.id);
                    onSelectIdea(`${displaySym} · ${sig.horizon} ${sig.bias} Signal (${sig.status})`);
                  }}
                  className="w-full p-[14px] text-left cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-[6px]">
                    <div className="flex items-center gap-[8px]">
                      <div className={sig.expired ? 'grayscale' : ''}>
                        {renderIcon(instrument, 22)}
                      </div>
                      <span className="text-[13px] font-bold text-white">{displaySym}</span>
                    </div>
                    {sig.status === 'In Progress' ? (
                      <span className="px-[8px] py-[2px] rounded-[6px] bg-[#4a2e16] text-[#f59e0b] text-[11px] font-semibold">
                        In Progress
                      </span>
                    ) : (
                      <span className="text-[11.5px] text-[#8e9bb0] tabular-nums">{sig.status}</span>
                    )}
                  </div>

                  <div className="mt-[10px] flex items-center justify-between">
                    <div className="text-[12.5px] text-[#cbd5e1]">
                      {sig.horizon}{' '}
                      <span
                        className={
                          sig.expired
                            ? 'text-[#94a3b8]'
                            : sig.bias === 'Bullish'
                              ? 'text-[#17b26a] font-medium'
                              : 'text-[#f04438] font-medium'
                        }
                      >
                        {sig.bias}
                      </span>{' '}
                      Signal
                    </div>
                    <span
                      className={`w-[24px] h-[24px] rounded-full flex items-center justify-center shrink-0 ${
                        sig.expired
                          ? 'bg-[#2c3549] text-[#94a3b8]'
                          : sig.bias === 'Bullish'
                            ? 'bg-[#45cb76] text-[#0f172a]'
                            : 'bg-[#e14b4b] text-white'
                      }`}
                    >
                      <svg viewBox="0 0 16 16" className="w-[12px] h-[12px]" fill="none">
                        {sig.bias === 'Bullish' ? (
                          <path
                            d="M4.5 11.5L11.5 4.5M11.5 4.5H6.5M11.5 4.5V9.5"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        ) : (
                          <path
                            d="M4.5 4.5L11.5 11.5M11.5 11.5H6.5M11.5 11.5V6.5"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        )}
                      </svg>
                    </span>
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-[14px] pb-[14px] pt-[10px] border-t border-white/[0.07] space-y-[10px]">
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="text-[#94a3b8] font-medium">{sig.pattern}</span>
                      <span className="text-[#60a5fa] font-semibold tabular-nums">
                        {sig.confidence}% Confidence
                      </span>
                    </div>
                    <p className="text-[12px] leading-[17px] text-[#cbd5e1] m-0">{sig.summary}</p>

                    <div className="grid grid-cols-3 gap-[6px] rounded-[10px] bg-[#111829] p-[9px] text-[11px] tabular-nums">
                      <div>
                        <span className="text-[#8e9bb0] block">Target 1</span>
                        <span className="text-[#3bbf8c] font-semibold">
                          {formatPrice(sig.target1, instrument.decimals)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#8e9bb0] block">Pivot</span>
                        <span className="text-white font-semibold">
                          {formatPrice(sig.pivot, instrument.decimals)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#8e9bb0] block">Stop</span>
                        <span className="text-[#f23645] font-semibold">
                          {formatPrice(sig.stop, instrument.decimals)}
                        </span>
                      </div>
                    </div>

                    {!sig.expired && (
                      <div className="grid grid-cols-2 gap-[8px] pt-[2px]">
                        <button
                          type="button"
                          onClick={() => {
                            if (!onPlotSignalLevels) return;
                            if (isPlotted) {
                              onPlotSignalLevels(null, []);
                            } else {
                              onPlotSignalLevels(sig.id, [
                                {
                                  id: `${sig.id}-tp`,
                                  price: sig.target1,
                                  label: `Idea TP ${formatPrice(sig.target1, instrument.decimals)}`,
                                  color: '#089981',
                                  style: 'dashed',
                                  category: 'level',
                                },
                                {
                                  id: `${sig.id}-pv`,
                                  price: sig.pivot,
                                  label: `Idea Pivot`,
                                  color: '#2962ff',
                                  style: 'dotted',
                                  category: 'level',
                                },
                                {
                                  id: `${sig.id}-sl`,
                                  price: sig.stop,
                                  label: `Idea SL ${formatPrice(sig.stop, instrument.decimals)}`,
                                  color: '#f23645',
                                  style: 'dashed',
                                  category: 'level',
                                },
                              ]);
                            }
                          }}
                          className={`h-[34px] rounded-[8px] text-[11.5px] font-semibold transition-colors cursor-pointer ${
                            isPlotted
                              ? 'bg-[#2962ff] text-white'
                              : 'bg-[#232f48] hover:bg-[#2d3c5c] text-[#e2e8f0]'
                          }`}
                        >
                          {isPlotted ? 'Plotted on Chart ✓' : 'Plot on Chart'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onApplyToTicket?.({
                              direction: sig.bias === 'Bullish' ? 'buy' : 'sell',
                              tp: sig.target1.toFixed(instrument.decimals),
                              sl: sig.stop.toFixed(instrument.decimals),
                            })
                          }
                          className="h-[34px] rounded-[8px] bg-[#3bbf8c] hover:bg-[#34b180] text-[#0f172a] text-[11.5px] font-bold transition-colors cursor-pointer"
                        >
                          Copy to Ticket
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ==========================================================================
   3. INSIGHTS PANEL (Live-Synced Range Bar + Expandable Tech Score + Clickable S/R)
   ========================================================================== */
export const InsightsPanel: React.FC<{
  instrument: MarketInstrument;
  onClose: () => void;
  plottedSrIds?: string[];
  onToggleSrLine?: (line: ChartOverlayLine) => void;
}> = ({ instrument, onClose, plottedSrIds = [], onToggleSrLine }) => {
  const { selectedAccount } = useAppState();
  const displaySym = formatDisplaySymbol(instrument.symbol, selectedAccount);
  const [expandedHorizon, setExpandedHorizon] = useState<string | null>(null);

  const isBullish = instrument.changePercent >= 0;
  const effectiveLow = Math.min(instrument.low24h, instrument.bid * 0.9965);
  const effectiveHigh = Math.max(instrument.high24h, instrument.ask * 1.0035);
  const rangeSpan = Math.max(effectiveHigh - effectiveLow, 0.0001);
  const openEstimate = instrument.bid / (1 + instrument.changePercent / 100);
  const openPosPct = Math.min(
    90,
    Math.max(10, ((openEstimate - effectiveLow) / rangeSpan) * 100)
  );
  const pricePosPct = Math.min(
    94,
    Math.max(6, ((instrument.bid - effectiveLow) / rangeSpan) * 100)
  );
  const segLeft = Math.min(openPosPct, pricePosPct);
  const segWidth = Math.max(4, Math.abs(pricePosPct - openPosPct));

  const supportNum = effectiveLow * 0.986;
  const resistanceNum = effectiveHigh * 1.016;
  const supportPrice = formatPrice(supportNum, instrument.decimals);
  const resistancePrice = formatPrice(resistanceNum, instrument.decimals);

  const scores = [
    {
      label: 'Short-Term',
      bias: isBullish ? 'Bullish' : 'Bearish',
      fill: isBullish ? 3 : 2,
      detail: isBullish
        ? 'Price above EMA 20 · RSI(14) at 58.4 · Positive MACD histogram'
        : 'Price below EMA 20 · RSI(14) at 43.1 · Negative intraday momentum',
    },
    {
      label: 'Intermediate',
      bias: isBullish ? 'Bullish' : 'Bearish',
      fill: 3,
      detail: isBullish
        ? 'Holding above 50-period SMA · Constructive 4H structure'
        : 'Testing 50-period SMA resistance · Lower 4H swing highs',
    },
    {
      label: 'Long-Term',
      bias: 'Bearish',
      fill: 2,
      detail: 'Macro resistance overhead · Consolidating within wide weekly band',
    },
  ];

  const supLineId = `sr-sup-${instrument.id}`;
  const resLineId = `sr-res-${instrument.id}`;
  const supPlotted = plottedSrIds.includes(supLineId);
  const resPlotted = plottedSrIds.includes(resLineId);

  return (
    <div className="w-full h-full flex flex-col bg-[#0f172a] overflow-hidden">
      <RightPanelHeader title="Insights" onClose={onClose} />

      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar p-[16px] flex flex-col gap-[20px]">
        {/* AI Overview Card (Exact step_70_shot_1 #053321 Bullish pill & top-left soft radial glow) */}
        <div
          className="rounded-[16px] border border-[#2b3954] p-[14px]"
          style={{
            background:
              'radial-gradient(120% 95% at 0% 0%, rgba(56, 78, 118, 0.36) 0%, rgba(24, 33, 53, 0.85) 52%, #11192c 100%)',
          }}
        >
          <div className="flex items-center justify-between gap-2 mb-[8px]">
            <div className="flex items-center gap-[6px]">
              <AiSummaryIcon />
              <span className="text-[14px] font-bold text-white">AI Overview</span>
            </div>
            <span
              className={`px-[8px] py-[2px] rounded-[6px] text-[11px] font-semibold ${
                isBullish
                  ? 'bg-[#053321] text-[#47cd89]'
                  : 'bg-[#55160c] text-[#f97066]'
              }`}
            >
              {isBullish ? 'Bullish ↗' : 'Bearish ↘'}
            </span>
          </div>
          <p className="text-[12px] leading-[18px] text-[#cbd5e1] m-0">
            {displaySym} reversed an early-week move before finding intraday support near session
            lows. Momentum remains driven by macro rate expectations and cross-asset liquidity flows.
          </p>
          <div className="mt-[10px] text-[11px] text-[#7b89a0]">Last updated: 47 min ago</div>
        </div>

        {/* Market Sentiment (Split green/red 6px bar matching step_70_shot_1) */}
        <div>
          <h4 className="text-[16px] font-semibold text-white m-0 mb-[10px]">Market Sentiment</h4>
          <div className="flex items-center justify-between text-[12px] font-medium tabular-nums mb-[6px]">
            <span className="text-[#47cd89]">{instrument.sentiment.buyPercent}% Buy</span>
            <span className="text-[#f04438]">Sell {instrument.sentiment.sellPercent}%</span>
          </div>
          <div className="w-full h-[6px] flex items-center gap-[3px]">
            <div
              className="h-full rounded-l-full bg-[#17b26a]"
              style={{ width: `${instrument.sentiment.buyPercent}%` }}
            />
            <div className="h-full flex-1 rounded-r-full bg-[#f04438]" />
          </div>
        </div>

        {/* Daily Price Change */}
        <div>
          <h4 className="text-[16px] font-semibold text-white m-0 mb-[6px]">Daily Price Change</h4>
          <div
            className={`text-[13px] font-semibold tabular-nums mb-[10px] ${
              isBullish ? 'text-[#47cd89]' : 'text-[#f04438]'
            }`}
          >
            {isBullish ? '↑' : '↓'} {Math.abs(instrument.changePercent).toFixed(2)}%
          </div>
          <div className="relative h-[6px] rounded-full bg-[#1e293b]">
            <div
              className={`absolute top-0 bottom-0 rounded-full ${
                isBullish ? 'bg-[#17b26a]' : 'bg-[#f04438]'
              }`}
              style={{ left: `${segLeft}%`, width: `${segWidth}%` }}
            />
            <span
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[12px] h-[12px] rounded-full bg-white shadow"
              style={{ left: `${pricePosPct}%` }}
            />
          </div>
          <div className="mt-[8px] flex items-center justify-between text-[11.5px] tabular-nums">
            <div>
              <span className="text-white font-semibold">
                {formatPrice(effectiveLow, instrument.decimals)}
              </span>{' '}
              <span className="text-[#8e9bb0]">Low</span>
            </div>
            <div>
              <span className="text-[#8e9bb0]">High</span>{' '}
              <span className="text-white font-semibold">
                {formatPrice(effectiveHigh, instrument.decimals)}
              </span>
            </div>
          </div>
        </div>

        {/* Technical Score (Expandable Rows + Clickable Support/Resistance Chart Plotters) */}
        <div>
          <h4 className="text-[16px] font-semibold text-white m-0 mb-[10px]">Technical Score</h4>
          <div className="flex flex-col gap-[8px]">
            {scores.map((row) => {
              const bull = row.bias === 'Bullish';
              const open = expandedHorizon === row.label;
              return (
                <button
                  key={row.label}
                  type="button"
                  onClick={() => setExpandedHorizon(open ? null : row.label)}
                  className="w-full rounded-[10px] bg-[#182135] hover:bg-[#1e2942] border border-[#253048] px-[12px] py-[10px] text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-[8px]">
                    <span className="text-[12px] text-[#94a3b8]">{row.label}</span>
                    <div className="flex items-center gap-[8px]">
                      <span className="text-[12px] font-medium text-white">{row.bias}</span>
                      <div className="flex items-center rounded-full overflow-hidden border border-white/[0.14] bg-[#101729] p-[1px]">
                        {[0, 1, 2, 3].map((idx) => (
                          <span
                            key={idx}
                            className={`w-[13px] h-[7px] ${
                              idx > 0 ? 'border-l border-[#101729]' : ''
                            } ${idx === 0 ? 'rounded-l-full' : idx === 3 ? 'rounded-r-full' : ''} ${
                              idx < row.fill
                                ? bull
                                  ? 'bg-[#17b26a]'
                                  : 'bg-[#e14b4b]'
                                : 'bg-[#2a344c]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                  {open && (
                    <div className="mt-[8px] pt-[7px] border-t border-white/[0.06] text-[11px] text-[#cbd5e1]">
                      {row.detail}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-[16px] grid grid-cols-2 gap-[10px] tabular-nums">
            <button
              type="button"
              title="Click to toggle Support line on chart"
              onClick={() =>
                onToggleSrLine?.({
                  id: supLineId,
                  price: supportNum,
                  label: `Support ${supportPrice}`,
                  color: '#089981',
                  style: 'dashed',
                  category: 'level',
                })
              }
              className={`rounded-[8px] px-[8px] py-[6px] flex items-baseline justify-between gap-[6px] transition-colors cursor-pointer ${
                supPlotted
                  ? 'bg-[#089981]/20 ring-1 ring-[#089981]'
                  : 'hover:bg-white/[0.04]'
              }`}
            >
              <span className="text-[12px] text-[#8e9bb0]">Support</span>
              <span className="text-[14.5px] font-bold text-white">{supportPrice}</span>
            </button>
            <button
              type="button"
              title="Click to toggle Resistance line on chart"
              onClick={() =>
                onToggleSrLine?.({
                  id: resLineId,
                  price: resistanceNum,
                  label: `Resistance ${resistancePrice}`,
                  color: '#f23645',
                  style: 'dashed',
                  category: 'level',
                })
              }
              className={`rounded-[8px] px-[8px] py-[6px] flex items-baseline justify-between gap-[6px] transition-colors cursor-pointer ${
                resPlotted
                  ? 'bg-[#f23645]/20 ring-1 ring-[#f23645]'
                  : 'hover:bg-white/[0.04]'
              }`}
            >
              <span className="text-[12px] text-[#8e9bb0]">Resistance</span>
              <span className="text-[14.5px] font-bold text-white">{resistancePrice}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   4. UPCOMING EVENTS PANEL (Currency-Aware Feed + Impact Filter + Set Alert)
   ========================================================================== */
export const UpcomingEventsPanel: React.FC<{
  instrument: MarketInstrument;
  onClose: () => void;
  onOpenPriceAlert?: () => void;
}> = ({ instrument, onClose, onOpenPriceAlert }) => {
  const { selectedAccount } = useAppState();
  const displaySym = formatDisplaySymbol(instrument.symbol, selectedAccount);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [impactFilter, setImpactFilter] = useState<'all' | 'High' | 'Medium'>('all');

  const symUp = instrument.symbol.toUpperCase();
  const primaryRegion: 'EU' | 'UK' | 'JP' | 'US' =
    symUp.includes('EUR') || symUp.includes('GER40')
      ? 'EU'
      : symUp.includes('GBP')
        ? 'UK'
        : symUp.includes('JPY') || symUp.includes('JP225')
          ? 'JP'
          : 'US';

  const eventGroups = useMemo(() => {
    const base = [
      {
        date: 'Monday, 28/12/2026',
        events: [
          {
            id: 'ev-1',
            region: 'US' as const,
            impact: 'High' as const,
            expected: 'Expected in 23h',
            title: 'Dallas Fed Manufacturing Index',
            forecast: '-1.5',
            previous: '-2.7',
          },
          ...(primaryRegion !== 'US'
            ? [
                {
                  id: 'ev-reg-1',
                  region: primaryRegion,
                  impact: 'Medium' as const,
                  expected: 'Expected in 19h',
                  title:
                    primaryRegion === 'EU'
                      ? 'ECB Economic Bulletin & Eurozone M3'
                      : primaryRegion === 'UK'
                        ? 'BoE Credit Conditions Survey'
                        : 'BoJ Summary of Opinions',
                  forecast: primaryRegion === 'EU' ? '3.4%' : 'Policy Note',
                  previous: primaryRegion === 'EU' ? '3.2%' : '—',
                },
              ]
            : []),
        ],
      },
      {
        date: 'Wednesday, 30/12/2026',
        events: [
          {
            id: 'ev-2',
            region: 'US' as const,
            impact: 'High' as const,
            expected: 'Expected in 3d',
            title: 'Chicago PMI',
            forecast: '42.8',
            previous: '40.2',
          },
          {
            id: 'ev-2b',
            region: 'US' as const,
            impact: 'Medium' as const,
            expected: 'Expected in 3d',
            title: 'Pending Home Sales (MoM)',
            forecast: '0.8%',
            previous: '2.0%',
          },
        ],
      },
      {
        date: 'Thursday, 31/12/2026',
        events: [
          {
            id: 'ev-3',
            region: 'US' as const,
            impact: 'High' as const,
            expected: 'Expected in 4d',
            title: 'FOMC Minutes',
            forecast: 'Policy Minutes',
            previous: '—',
          },
          {
            id: 'ev-4',
            region: 'US' as const,
            impact: 'High' as const,
            expected: 'Expected in 4d',
            title: 'Initial Jobless Claims',
            forecast: '218K',
            previous: '219K',
          },
        ],
      },
      {
        date: 'Tuesday, 5/1/2027',
        events: [
          {
            id: 'ev-5',
            region: 'US' as const,
            impact: 'High' as const,
            expected: 'Expected in 9d',
            title: 'ISM Manufacturing PMI',
            forecast: '48.6',
            previous: '48.4',
          },
          {
            id: 'ev-6',
            region: 'US' as const,
            impact: 'High' as const,
            expected: 'Expected in 9d',
            title: 'JOLTs Job Openings',
            forecast: '7.74M',
            previous: '7.74M',
          },
        ],
      },
    ];

    if (impactFilter === 'all') return base;
    return base
      .map((g) => ({ ...g, events: g.events.filter((e) => e.impact === impactFilter) }))
      .filter((g) => g.events.length > 0);
  }, [impactFilter, primaryRegion]);

  return (
    <div className="w-full h-full flex flex-col bg-[#0f172a] overflow-hidden">
      <RightPanelHeader title="Upcoming Events" onClose={onClose} />

      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar p-[16px] flex flex-col gap-[14px]">
        <div className="flex items-center justify-between gap-[8px]">
          <div className="text-[13px] font-bold text-white">{displaySym}</div>
          <div className="flex items-center gap-[4px]">
            {(['all', 'High', 'Medium'] as const).map((flt) => (
              <button
                key={flt}
                type="button"
                onClick={() => setImpactFilter(flt)}
                className={`px-[8px] py-[2px] rounded-full text-[10.5px] font-semibold cursor-pointer transition-colors ${
                  impactFilter === flt
                    ? 'bg-white text-[#0f172a]'
                    : 'bg-[#182135] text-[#94a3b8] hover:text-white'
                }`}
              >
                {flt === 'all' ? 'All' : flt}
              </button>
            ))}
          </div>
        </div>

        {eventGroups.map((group) => (
          <div key={group.date} className="flex flex-col gap-[8px]">
            <div className="text-[11.5px] text-[#8e9bb0]">{group.date}</div>
            {group.events.map((ev) => {
              const isOpen = expandedId === ev.id;
              return (
                <div
                  key={ev.id}
                  className="w-full rounded-[12px] bg-[#182135] hover:bg-[#1e2942] border border-[#253048] transition-colors overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : ev.id)}
                    className="w-full p-[12px] text-left cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-[6px]">
                      <div className="flex items-center gap-[8px]">
                        <MacroRegionFlag region={ev.region} />
                        <span className="px-[7px] py-[2px] rounded-[6px] bg-[#253149] text-[#cbd5e1] text-[10.5px] font-medium">
                          {ev.expected}
                        </span>
                      </div>
                      <span
                        className={`px-[7px] py-[2px] rounded-[6px] text-[10.5px] font-semibold ${
                          ev.impact === 'High'
                            ? 'bg-[#55160c] text-[#f97066]'
                            : 'bg-[#4e1d09] text-[#fdb022]'
                        }`}
                      >
                        {ev.impact}
                      </span>
                    </div>

                    <div className="mt-[10px] flex items-center justify-between gap-[8px]">
                      <span className="text-[12.5px] font-semibold text-white leading-[17px]">
                        {ev.title}
                      </span>
                      <svg
                        viewBox="0 0 16 16"
                        className={`w-[14px] h-[14px] text-[#94a3b8] shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        fill="none"
                      >
                        <path
                          d="M4.2 6.2L8 10L11.8 6.2"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-[12px] pb-[12px] pt-[8px] border-t border-[#24304a] space-y-[8px]">
                      <div className="grid grid-cols-3 gap-2 text-[11px] tabular-nums">
                        <div>
                          <span className="text-[#7b89a0] block">Actual</span>
                          <span className="text-[#94a3b8] font-medium">Pending</span>
                        </div>
                        <div>
                          <span className="text-[#7b89a0] block">Forecast</span>
                          <span className="text-white font-semibold">{ev.forecast}</span>
                        </div>
                        <div>
                          <span className="text-[#7b89a0] block">Previous</span>
                          <span className="text-[#cbd5e1] font-medium">{ev.previous}</span>
                        </div>
                      </div>
                      {onOpenPriceAlert && (
                        <button
                          type="button"
                          onClick={onOpenPriceAlert}
                          className="w-full h-[30px] rounded-[7px] bg-[#232f48] hover:bg-[#2d3c5c] text-[11.5px] font-semibold text-[#e2e8f0] cursor-pointer transition-colors"
                        >
                          Set {displaySym} Price Alert for Event
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

/* ==========================================================================
   5. NEWS & ANALYSIS PANEL (Article Reader + Clickable Symbol Chips + '+N' Expand)
   ========================================================================== */
const SLUG_TO_MARKET_SYMBOL: Record<string, string> = {
  btcusd: 'BTCUSD#',
  ethusd: 'ETHUSD#',
  eurusd: 'EURUSD#',
  gbpusd: 'GBPUSD#',
  usdjpy: 'USDJPY#',
  audusd: 'AUDCAD#',
  usdcad: 'AUDCAD#',
  nvidia: 'US100Cash#',
  gold: 'GOLD.i#',
  'gold24-7': 'GOLD.i#',
  silver: 'SILVER.i#',
};

export const NewsAnalysisPanel: React.FC<{
  instrument: MarketInstrument;
  onClose: () => void;
  onSelectSymbol?: (symbol: string) => void;
}> = ({ instrument, onClose, onSelectSymbol }) => {
  const { selectedAccount } = useAppState();
  const displaySym = formatDisplaySymbol(instrument.symbol, selectedAccount);
  const [subTab, setSubTab] = useState<'news' | 'analysis'>('news');
  const [expandedSummaryId, setExpandedSummaryId] = useState<string | null>(null);
  const [expandedChipsIds, setExpandedChipsIds] = useState<string[]>([]);
  const [activeArticleId, setActiveArticleId] = useState<string | null>(null);

  const symbolArticles: {
    id: string;
    timestamp: string;
    title: string;
    summary: string;
    paragraphs: string[];
    chips: {
      slugs: { slug: string; fallbackKey: InstrumentIconKey; symbol: string }[];
      extraSlugs?: { slug: string; fallbackKey: InstrumentIconKey; symbol: string }[];
      extraCount?: number;
    };
  }[] = [
    {
      id: 'na-1',
      timestamp: '25/12/26  00:25',
      title: 'Dollar heads for best year since 2022 on Fed rate outlook, yuan gains',
      summary: `The US dollar stayed on track for its strongest annual performance since 2022 on resilient Treasury yields, keeping cross-asset flows active on ${displaySym}.`,
      paragraphs: [
        `The US dollar remained firmly bid across G10 currency desks as resilient growth data and elevated Treasury yields tempered expectations for aggressive Federal Reserve easing in early 2027.`,
        `Cross-asset liquidity flows also spilled into ${displaySym}, with institutional desks monitoring year-end rebalancing levels and upcoming US PMI and FOMC minutes releases.`,
        `Offshore yuan edged higher following constructive trade commentary, cushioning broader Asia-Pacific FX volatility into the final trading sessions of the year.`,
      ],
      chips: {
        slugs: [
          { slug: 'audusd', fallbackKey: 'eurusd', symbol: 'AUDCAD#' },
          { slug: 'usdcad', fallbackKey: 'eurusd', symbol: 'USDJPY#' },
          { slug: 'eurusd', fallbackKey: 'eurusd', symbol: 'EURUSD#' },
          { slug: 'gbpusd', fallbackKey: 'gbpusd', symbol: 'GBPUSD#' },
          { slug: 'usdjpy', fallbackKey: 'eurusd', symbol: 'USDJPY#' },
        ],
        extraSlugs: [
          { slug: 'gold', fallbackKey: 'gold', symbol: 'GOLD.i#' },
          { slug: 'btcusd', fallbackKey: 'btcusd', symbol: 'BTCUSD#' },
          { slug: 'silver', fallbackKey: 'silver', symbol: 'SILVER.i#' },
        ],
        extraCount: 9,
      },
    },
    {
      id: 'na-2',
      timestamp: '24/12/26  21:06',
      title: 'Crypto-linked stocks rise tracking Bitcoin advance',
      summary: `Digital-asset equities and crypto ETFs climbed in tandem with spot Bitcoin demand during holiday-thinned liquidity.`,
      paragraphs: [
        `Digital-asset equities, mining shares, and spot crypto ETFs advanced alongside Bitcoin as steady institutional bids absorbed intraday profit-taking near psychological round-number resistance.`,
        `Derivatives funding rates stayed balanced across major venues, suggesting spot accumulation rather than excessive leverage drove the latest move.`,
      ],
      chips: {
        slugs: [
          { slug: 'btcusd', fallbackKey: 'btcusd', symbol: 'BTCUSD#' },
          { slug: 'ethusd', fallbackKey: 'ethusd', symbol: 'ETHUSD#' },
          { slug: 'nvidia', fallbackKey: 'nvidia', symbol: 'US100Cash#' },
        ],
      },
    },
    {
      id: 'na-3',
      timestamp: '24/12/26  20:05',
      title: 'Dollar eyes best year since 2022, yuan rises on trade truce',
      summary: `Broad greenback strength persisted against G10 peers while offshore yuan firmed on constructive trade headlines.`,
      paragraphs: [
        `Major currency pairs traded inside disciplined ranges as yield differentials continued to favor the greenback over low-yielding European and Japanese counterparts.`,
        `Traders remain focused on central bank divergence heading into Q1 2027, with key technical pivots holding across EURUSD, GBPUSD, and USDJPY.`,
      ],
      chips: {
        slugs: [
          { slug: 'audusd', fallbackKey: 'eurusd', symbol: 'AUDCAD#' },
          { slug: 'usdcad', fallbackKey: 'eurusd', symbol: 'USDJPY#' },
          { slug: 'eurusd', fallbackKey: 'eurusd', symbol: 'EURUSD#' },
          { slug: 'gbpusd', fallbackKey: 'gbpusd', symbol: 'GBPUSD#' },
          { slug: 'usdjpy', fallbackKey: 'eurusd', symbol: 'USDJPY#' },
        ],
        extraSlugs: [
          { slug: 'gold', fallbackKey: 'gold', symbol: 'GOLD.i#' },
          { slug: 'btcusd', fallbackKey: 'btcusd', symbol: 'BTCUSD#' },
        ],
        extraCount: 9,
      },
    },
    {
      id: 'na-4',
      timestamp: '24/12/26  16:12',
      title: 'Bitrue Sees Bitcoin Settling Near USD 50,000 in 2027 Base Case',
      summary: `Institutional desk projections pointed toward balanced derivatives positioning and steady spot ETF inflows.`,
      paragraphs: [
        `Analysts highlighted structural ETF demand and declining exchange reserves as stabilizing anchors around the USD 50,000 pivot heading into 2027.`,
        `Short-term volatility remains sensitive to macro liquidity conditions and US Treasury yield fluctuations.`,
      ],
      chips: {
        slugs: [{ slug: 'btcusd', fallbackKey: 'btcusd', symbol: 'BTCUSD#' }],
      },
    },
    {
      id: 'na-5',
      timestamp: '24/12/26  13:59',
      title: 'Gold holds firm near record range as traders weigh 2027 Fed path',
      summary: `Spot bullion remained supported by central-bank reserve demand while real yields consolidated into year-end.`,
      paragraphs: [
        `Bullion prices held near upper multi-week levels supported by sovereign reserve diversification and hedging demand ahead of January macro releases.`,
        `Silver and major FX pairs tracked real-yield Consolidation closely.`,
      ],
      chips: {
        slugs: [
          { slug: 'gold', fallbackKey: 'gold', symbol: 'GOLD.i#' },
          { slug: 'silver', fallbackKey: 'silver', symbol: 'SILVER.i#' },
          { slug: 'eurusd', fallbackKey: 'eurusd', symbol: 'EURUSD#' },
          { slug: 'gold24-7', fallbackKey: 'gold247', symbol: 'GOLD.i#' },
        ],
      },
    },
  ];

  const activeArticle = activeArticleId
    ? symbolArticles.find((a) => a.id === activeArticleId) ?? null
    : null;

  const handleChipClick = (slug: string, explicitSym?: string) => {
    if (!onSelectSymbol) return;
    const candidate = explicitSym ?? SLUG_TO_MARKET_SYMBOL[slug];
    if (!candidate) return;
    const exists = MARKET_INSTRUMENTS.some(
      (m) => m.symbol.toLowerCase() === candidate.toLowerCase()
    );
    if (exists) onSelectSymbol(candidate);
  };

  return (
    <div className="w-full h-full flex flex-col bg-[#0f172a] overflow-hidden">
      <RightPanelHeader title="News & Analysis" onClose={onClose} />

      {activeArticle ? (
        <div className="flex-1 min-h-0 overflow-y-auto xm-scroll-container p-[16px] flex flex-col gap-[14px]">
          <button
            type="button"
            onClick={() => setActiveArticleId(null)}
            className="self-start inline-flex items-center gap-[6px] text-[12.5px] font-semibold text-[#60a5fa] hover:text-white cursor-pointer"
          >
            <span>←</span>
            <span>Back to {subTab === 'news' ? 'News' : 'Analysis'}</span>
          </button>

          <div className="flex items-center gap-[6px] text-[11.5px] text-[#8e9bb0]">
            {subTab === 'news' ? <ReutersLogoIcon /> : <XmResearchIcon />}
            <span className="font-semibold text-[#e2e8f0]">
              {subTab === 'news' ? 'REUTERS' : 'XM RESEARCH'}
            </span>
            <span>·</span>
            <span className="tabular-nums">{activeArticle.timestamp}</span>
          </div>

          <h4 className="text-[16px] font-bold text-white leading-[22px] m-0">
            {activeArticle.title}
          </h4>

          <div className="rounded-[12px] bg-[#172034] border border-purple-500/25 p-[12px]">
            <div className="flex items-center gap-[6px] text-[11.5px] font-semibold text-[#c084fc] mb-[5px]">
              <AiSummaryIcon />
              <span>AI Summary</span>
            </div>
            <p className="text-[12px] leading-[18px] text-[#e2e8f0] m-0">{activeArticle.summary}</p>
          </div>

          <div className="space-y-[11px] text-[13px] leading-[20px] text-[#cbd5e1]">
            {activeArticle.paragraphs.map((p, idx) => (
              <p key={idx} className="m-0">
                {p}
              </p>
            ))}
          </div>

          <div className="pt-[8px] border-t border-[#1d263a]">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8e9bb0] mb-[8px]">
              Related Instruments (Click to open chart)
            </div>
            <div className="flex items-center gap-[8px] flex-wrap">
              {[...activeArticle.chips.slugs, ...(activeArticle.chips.extraSlugs ?? [])].map(
                (chip, i) => (
                  <button
                    key={`${chip.slug}-${i}`}
                    type="button"
                    onClick={() => handleChipClick(chip.slug, chip.symbol)}
                    className="h-[28px] pl-[4px] pr-[9px] rounded-full bg-[#182135] hover:bg-[#24314d] border border-white/[0.08] flex items-center gap-[6px] text-[11.5px] font-semibold text-white cursor-pointer"
                  >
                    <XmCdnInstrumentImg
                      slug={chip.slug}
                      size={20}
                      fallback={<InstrumentIcon iconKey={chip.fallbackKey} size={20} />}
                    />
                    <span>{chip.symbol.replace(/(\.i)?#$/, '')}</span>
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="px-[16px] flex items-center gap-[18px] border-b border-[#253048] shrink-0">
            <button
              type="button"
              onClick={() => setSubTab('news')}
              className={`py-[10px] text-[13px] font-semibold transition-colors cursor-pointer border-b-2 ${
                subTab === 'news'
                  ? 'border-[#2e90fa] text-white'
                  : 'border-transparent text-[#8e9bb0] hover:text-white'
              }`}
            >
              News
            </button>
            <button
              type="button"
              onClick={() => setSubTab('analysis')}
              className={`py-[10px] text-[13px] font-semibold transition-colors cursor-pointer border-b-2 ${
                subTab === 'analysis'
                  ? 'border-[#2e90fa] text-white'
                  : 'border-transparent text-[#8e9bb0] hover:text-white'
              }`}
            >
              Analysis
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar divide-y divide-[#253048]">
            {(subTab === 'news' ? symbolArticles : symbolArticles.slice(0, 3)).map((item) => {
              const isOpen = expandedSummaryId === item.id;
              const chipsExpanded = expandedChipsIds.includes(item.id);
              const visibleChips = chipsExpanded
                ? [...item.chips.slugs, ...(item.chips.extraSlugs ?? [])]
                : item.chips.slugs;

              return (
                <div key={item.id} className="p-[16px] hover:bg-white/[0.02] transition-colors">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-[6px] text-[11px] text-[#8e9bb0]">
                      {subTab === 'news' ? <ReutersLogoIcon /> : <XmResearchIcon />}
                      <span className="font-semibold text-[#e2e8f0]">
                        {subTab === 'news' ? 'REUTERS' : 'XM RESEARCH'}
                      </span>
                      <span>·</span>
                      <span className="tabular-nums">{item.timestamp}</span>
                    </div>
                    <button
                      type="button"
                      title="Toggle AI Summary"
                      aria-label="Toggle AI Summary"
                      onClick={() => setExpandedSummaryId(isOpen ? null : item.id)}
                      className={`w-[30px] h-[30px] rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                        isOpen
                          ? 'bg-purple-500/30 text-white'
                          : 'bg-[#253048] hover:bg-[#32405e] text-[#e2e8f0]'
                      }`}
                    >
                      <DocSparkleSummaryIcon />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveArticleId(item.id)}
                    className="mt-[8px] text-left text-[13.5px] font-semibold text-white hover:text-[#60a5fa] leading-[19px] transition-colors cursor-pointer block"
                  >
                    {item.title}
                  </button>

                  {/* Interactive Multi-Symbol Circular XM CDN Icon Chips + Expandable +9 Pill */}
                  <div className="mt-[10px] flex items-center gap-[6px] flex-wrap">
                    {visibleChips.map((chip, iconIdx) => (
                      <button
                        key={`${item.id}-${chip.slug}-${iconIdx}`}
                        type="button"
                        title={`Switch chart to ${chip.symbol}`}
                        onClick={() => handleChipClick(chip.slug, chip.symbol)}
                        className="inline-flex items-center justify-center rounded-full hover:scale-110 transition-transform cursor-pointer"
                      >
                        <XmCdnInstrumentImg
                          slug={chip.slug}
                          size={22}
                          fallback={<InstrumentIcon iconKey={chip.fallbackKey} size={22} />}
                        />
                      </button>
                    ))}
                    {item.chips.extraCount && !chipsExpanded && (
                      <button
                        type="button"
                        title="Show more related symbols"
                        onClick={() => setExpandedChipsIds((prev) => [...prev, item.id])}
                        className="h-[22px] px-[7px] rounded-full bg-[#24304a] hover:bg-[#314163] text-[#cbd5e1] text-[11px] font-semibold inline-flex items-center justify-center tabular-nums cursor-pointer"
                      >
                        +{item.chips.extraCount}
                      </button>
                    )}
                  </div>

                  {isOpen && (
                    <div className="mt-[10px] rounded-[10px] bg-[#172034] border border-purple-500/25 p-[10px] text-[12px] leading-[17px] text-[#cbd5e1]">
                      {item.summary}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

/* ==========================================================================
   6. CENTERED SYMBOL INFORMATION MODAL (600px, #232d42, aligned Quotes/Trade)
   ========================================================================== */
export const SymbolInfoModal: React.FC<{
  instrument: MarketInstrument;
  isFav: boolean;
  onToggleFav: () => void;
  onClose: () => void;
  renderIcon: (inst: MarketInstrument, size: number) => React.ReactNode;
}> = ({ instrument, isFav, onToggleFav, onClose, renderIcon }) => {
  const { selectedAccount } = useAppState();
  const [hoursOpen, setHoursOpen] = useState(false);
  const displaySym = formatDisplaySymbol(instrument.symbol, selectedAccount);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const assetClassLabel =
    instrument.category === 'Crypto'
      ? 'Cryptocurrencies'
      : instrument.category === 'Indices'
        ? 'Equity Indices'
        : instrument.category === 'Stocks'
          ? 'Stocks CFDs'
          : instrument.category;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${displaySym} Information`}
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[600px] max-h-[84vh] rounded-[20px] bg-[#232d42] shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Top Modal Header (no bottom divider) */}
        <div className="h-[58px] shrink-0 px-[24px] flex items-center justify-between">
          <div className="w-[26px]">{renderIcon(instrument, 24)}</div>
          <h2 className="text-[16px] font-semibold text-white m-0">{displaySym} Information</h2>
          <button
            type="button"
            aria-label="Close Information"
            onClick={onClose}
            className="w-[28px] h-[28px] rounded-lg hover:bg-white/10 text-[#cbd5e1] flex items-center justify-center cursor-pointer"
          >
            <svg viewBox="0 0 16 16" className="w-[15px] h-[15px]" fill="none">
              <path
                d="M4 4L12 12M12 4L4 12"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto xm-scroll-container px-[24px] pb-[24px] pt-[6px] space-y-[18px]">
          {/* Symbol + Add Watchlist */}
          <div className="flex items-center justify-between">
            <div className="text-[22px] font-bold text-white">{displaySym}</div>
            <button
              type="button"
              onClick={onToggleFav}
              aria-label={isFav ? 'Remove from Watchlist' : 'Add to Watchlist'}
              className={`w-[28px] h-[28px] rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                isFav
                  ? 'border-[#45cb76] text-[#45cb76]'
                  : 'border-[#64758b] text-[#cbd5e1] hover:border-white hover:text-white'
              }`}
            >
              <svg viewBox="0 0 16 16" className="w-[14px] h-[14px]" fill="none">
                {isFav ? (
                  <path
                    d="M3.5 8.5L6.5 11.5L12.5 5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ) : (
                  <path
                    d="M8 3.5V12.5M3.5 8H12.5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                )}
              </svg>
            </button>
          </div>

          <div>
            <div className="text-[12px] text-[#8e9bb0]">Instrument Name</div>
            <div className="text-[14px] font-semibold text-white mt-[2px]">{instrument.name}</div>
          </div>

          {/* Collapsible Market Hours (aligned with right 50% column above Lot Value) */}
          <div className="border-b border-white/[0.08] pb-[16px]">
            <button
              type="button"
              onClick={() => setHoursOpen((o) => !o)}
              className="w-full flex items-center justify-between text-left cursor-pointer"
            >
              <div className="text-[12px] text-[#8e9bb0] flex items-center gap-[5px]">
                <span>Market Hours</span>
                <span className="w-[14px] h-[14px] rounded-full border border-[#3b82f6]/60 text-[#3b82f6] inline-flex items-center justify-center text-[9px]">
                  ?
                </span>
              </div>
              <svg
                viewBox="0 0 16 16"
                className={`w-[14px] h-[14px] text-[#94a3b8] transition-transform ${
                  hoursOpen ? 'rotate-180' : ''
                }`}
                fill="none"
              >
                <path
                  d="M4.2 6.2L8 10L11.8 6.2"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            <div className="mt-[10px] grid grid-cols-2 gap-x-[24px] text-[12.5px] tabular-nums">
              <div className="font-semibold text-white self-end">Today</div>
              <div className="grid grid-cols-2 gap-x-[14px]">
                <div>
                  <div className="text-[11px] text-[#8e9bb0]">Quotes</div>
                  <div className="font-semibold text-white mt-[2px]">
                    {instrument.marketHours === '24/7' ? '00:00 - 24:00' : '01:05 - 23:55'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#8e9bb0]">Trade</div>
                  <div className="font-semibold text-white mt-[2px]">
                    {instrument.marketHours === '24/7' ? '00:00 - 24:00' : '01:05 - 23:55'}
                  </div>
                </div>
              </div>
            </div>

            {hoursOpen && (
              <div className="mt-[10px] pt-[8px] border-t border-white/[0.06] space-y-[5px] text-[12px] text-[#cbd5e1] tabular-nums">
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((d) => (
                  <div key={d} className="grid grid-cols-2 gap-x-[24px]">
                    <span className="text-[#8e9bb0]">{d}</span>
                    <div className="grid grid-cols-2 gap-x-[14px]">
                      <span>{instrument.marketHours === '24/7' ? '00:00 - 24:00' : '01:05 - 23:55'}</span>
                      <span>{instrument.marketHours === '24/7' ? '00:00 - 24:00' : '01:05 - 23:55'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 2-Column Contract Specs Grid (Matches step_65_shot_2_instrument_info.png & step_65.json) */}
          <div className="grid grid-cols-2 gap-x-[24px] gap-y-[16px] border-b border-white/[0.08] pb-[18px]">
            <div>
              <div className="text-[12px] text-[#8e9bb0]">Asset Class</div>
              <div className="text-[14px] font-semibold text-white mt-[2px]">{assetClassLabel}</div>
            </div>
            <div>
              <div className="text-[12px] text-[#8e9bb0]">Lot Value</div>
              <div className="text-[14px] font-semibold text-white mt-[2px] tabular-nums">
                {instrument.contractSize.toLocaleString('en-US')} {instrument.unitLabel}
              </div>
            </div>
            <div>
              <div className="text-[12px] text-[#8e9bb0]">Minimum Trade Size</div>
              <div className="text-[14px] font-semibold text-white mt-[2px] tabular-nums">
                0.01 Lot(s)
              </div>
            </div>
            <div>
              <div className="text-[12px] text-[#8e9bb0]">Maximum Trade Size</div>
              <div className="text-[14px] font-semibold text-white mt-[2px] tabular-nums">
                80 Lot(s)
              </div>
            </div>
            <div>
              <div className="text-[12px] text-[#8e9bb0]">Stops Level</div>
              <div className="text-[14px] font-semibold text-white mt-[2px] tabular-nums">
                0 Points
              </div>
            </div>
            <div>
              <div className="text-[12px] text-[#8e9bb0]">Profit Currency</div>
              <div className="text-[14px] font-semibold text-white mt-[2px]">USD</div>
            </div>
            <div>
              <div className="text-[12px] text-[#8e9bb0]">Min. Price Fluctuation</div>
              <div className="text-[14px] font-semibold text-white mt-[2px] tabular-nums">
                {Math.pow(10, -instrument.decimals).toFixed(instrument.decimals)} USD
              </div>
            </div>
            <div>
              <div className="text-[12px] text-[#8e9bb0]">Margin Currency</div>
              <div className="text-[14px] font-semibold text-white mt-[2px]">USD</div>
            </div>
            <div />
            <div>
              <div className="text-[12px] text-[#8e9bb0]">Hedged Margin Discount</div>
              <div className="text-[14px] font-semibold text-white mt-[2px] tabular-nums">50%</div>
            </div>
          </div>

          {/* Tiered Leverage Schedule (Matches live XM Symbol Information) */}
          <div className="border-b border-white/[0.08] pb-[18px]">
            <div className="text-[14px] font-semibold text-white mb-[10px]">Leverage</div>
            <div className="rounded-[12px] bg-[#1b2437] border border-white/[0.06] overflow-hidden text-[12.5px] tabular-nums">
              <div className="grid grid-cols-2 px-[14px] py-[8px] bg-white/[0.03] text-[#8e9bb0] font-medium">
                <span>Volume in USD</span>
                <span className="text-right">Leverage</span>
              </div>
              {[
                ['0 - 100,000', `${instrument.leverageNum}`],
                ['100,000 - 1,500,000', `${Math.max(100, Math.round(instrument.leverageNum / 2))}`],
                ['1,500,000 - 3,000,000', '100'],
                ['3,000,000 - 5,000,000', '50'],
                ['5,000,000+', '1'],
              ].map(([vol, lev]) => (
                <div
                  key={vol}
                  className="grid grid-cols-2 px-[14px] py-[8px] border-t border-white/[0.05] text-[#e2e8f0]"
                >
                  <span>{vol}</span>
                  <span className="text-right font-semibold text-white">{lev}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Upcoming Adjustments */}
          <div className="border-b border-white/[0.08] pb-[18px]">
            <div className="flex items-center gap-[8px] mb-[10px]">
              <span className="text-[14px] font-semibold text-white">Upcoming Adjustments</span>
              <span className="px-[7px] py-[1.5px] rounded-[6px] bg-[#2c3a57] text-[#cbd5e1] text-[11px] font-semibold">
                3d
              </span>
            </div>
            <div className="rounded-[12px] bg-[#1b2437] border border-white/[0.06] overflow-hidden text-[12px] tabular-nums">
              <div className="grid grid-cols-3 px-[14px] py-[8px] bg-white/[0.03] text-[#8e9bb0] font-medium">
                <span>Start Date &amp; Time</span>
                <span>End Date &amp; Time</span>
                <span className="text-right">Leverage</span>
              </div>
              <div className="grid grid-cols-3 px-[14px] py-[8px] border-t border-white/[0.05] text-[#e2e8f0]">
                <span>31 Dec, 15:25</span>
                <span>31 Dec, 15:35</span>
                <span className="text-right font-semibold text-white">200</span>
              </div>
            </div>
          </div>

          {/* Spread As Low As & Swaps */}
          <div className="grid grid-cols-2 gap-x-[24px] gap-y-[16px]">
            <div>
              <div className="text-[12px] text-[#8e9bb0]">Spread As Low As</div>
              <div className="text-[14px] font-semibold text-white mt-[2px] tabular-nums">
                {instrument.spreadInt} {instrument.category === 'Forex' ? 'Pips' : 'USD'}
              </div>
            </div>
            <div>
              <div className="text-[12px] text-[#8e9bb0]">Swaps (Today)</div>
              <div className="text-[13px] font-semibold text-white mt-[2px] tabular-nums">
                Long -19.64 · Short -13.09 (Points)
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   7. NEW PRICE ALERT RIGHT 320px DRAWER (#232d42, clickable SELL/BUY toggle)
   ========================================================================== */
export const PriceAlertDrawer: React.FC<{
  instrument: MarketInstrument;
  onClose: () => void;
  onSetAlert: (targetPrice: string, side: 'buy' | 'sell') => void;
  renderIcon: (inst: MarketInstrument, size: number) => React.ReactNode;
}> = ({ instrument, onClose, onSetAlert, renderIcon }) => {
  const { selectedAccount } = useAppState();
  const [targetPrice, setTargetPrice] = useState('');
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const displaySym = formatDisplaySymbol(instrument.symbol, selectedAccount);
  const assetClassLabel =
    instrument.category === 'Crypto'
      ? 'Cryptocurrencies'
      : instrument.category === 'Indices'
        ? 'Equity Indices'
        : instrument.category;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const canSubmit = targetPrice.trim().length > 0 && Number.isFinite(Number(targetPrice));

  return (
    <>
      <div aria-hidden="true" onClick={onClose} className="fixed inset-0 bg-black/45 z-[65]" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="New price alert"
        className="fixed top-0 right-0 bottom-0 w-full max-w-[305px] bg-[#182135] border-l border-white/[0.08] z-[70] flex flex-col justify-between p-[20px] shadow-2xl"
      >
        <div className="flex flex-col gap-[18px]">
          {/* Symbol Top Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-[10px]">
              {renderIcon(instrument, 28)}
              <div>
                <div className="text-[14px] font-bold text-white leading-[18px]">{displaySym}</div>
                <div className="text-[11.5px] text-[#8e9bb0]">{assetClassLabel}</div>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close Price Alert Drawer"
              onClick={onClose}
              className="w-[28px] h-[28px] rounded-lg hover:bg-white/10 text-[#cbd5e1] flex items-center justify-center cursor-pointer"
            >
              <XClose24Icon className="w-[20px] h-[20px]" />
            </button>
          </div>

          <h2 className="text-[20px] font-bold text-white m-0">New price alert</h2>

          {/* Interactive Clickable Live Split Quote Strip */}
          <div className="relative flex h-[50px] p-[4px] rounded-[12px] border border-[#253048] bg-[#182135] gap-[4px]">
            <button
              type="button"
              onClick={() => setSide('sell')}
              className={`flex-1 px-[10px] rounded-[8px] flex flex-col justify-center items-start transition-colors cursor-pointer ${
                side === 'sell'
                  ? 'bg-[#ef5350] text-white'
                  : 'bg-transparent hover:bg-white/[0.05] text-[#94a3b8]'
              }`}
            >
              <span className="text-[9.5px] uppercase font-medium opacity-90">SELL</span>
              <span className="text-[12.5px] font-semibold text-white tabular-nums">
                {formatPrice(instrument.bid, instrument.decimals)}
              </span>
            </button>
            <span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[20px] px-[5px] rounded-[4px] bg-[#f6f8fb]/[0.88] backdrop-blur-[8px] border border-white/[0.15] text-[#0f172a] text-[12px] font-semibold flex items-center justify-center tabular-nums leading-[18px] shadow-sm">
              {instrument.spreadInt}
            </span>
            <button
              type="button"
              onClick={() => setSide('buy')}
              className={`flex-1 px-[10px] rounded-[8px] flex flex-col justify-center items-end transition-colors cursor-pointer ${
                side === 'buy'
                  ? 'bg-[#55c286] text-white'
                  : 'bg-transparent hover:bg-white/[0.05] text-[#94a3b8]'
              }`}
            >
              <span className="text-[9.5px] uppercase font-medium opacity-90">BUY</span>
              <span className="text-[12.5px] font-bold text-white tabular-nums">
                {formatPrice(instrument.ask, instrument.decimals)}
              </span>
            </button>
          </div>

          {/* Target Price Field (56px recessed #0c111d input matching step_83_shot_2_xm_price_alert.png) */}
          <div>
            <label className="block text-[12.5px] font-medium text-[#cbd5e1] mb-[8px]">
              Target Price
            </label>
            <input
              type="number"
              step="any"
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
              placeholder="Target Price"
              className="w-full h-[54px] rounded-[12px] bg-[#0c111d] border border-transparent focus:border-[#2e90fa] px-[14px] text-[15px] font-normal text-white placeholder-[#64758b] tabular-nums outline-none transition-colors"
            />
          </div>
        </div>

        {/* Bottom Pinned Outlined/Active CTA matching step_83_shot_2_xm_price_alert.png */}
        <button
          type="button"
          disabled={!canSubmit}
          onClick={() => {
            if (!canSubmit) return;
            onSetAlert(targetPrice.trim(), side);
            onClose();
          }}
          className={`w-full h-[46px] rounded-[10px] text-[14px] font-semibold transition-colors ${
            canSubmit
              ? 'bg-[#1b74f5] hover:bg-[#2e85ff] text-white cursor-pointer'
              : 'bg-transparent border border-[#3b475e] text-[#64758b] cursor-not-allowed'
          }`}
        >
          Set Price Alert
        </button>
      </aside>
    </>
  );
};

/* ==========================================================================
   8. CENTERED SEARCH MODAL (840px, #2c364d, no backdrop blur, 56px inset rows)
   ========================================================================== */
export const MarketSearchModal: React.FC<{
  instruments?: MarketInstrument[];
  favorites: string[];
  onToggleFavorite: (symbol: string) => void;
  onSelectSymbol: (symbol: string) => void;
  onClose: () => void;
  renderIcon: (inst: MarketInstrument, size: number) => React.ReactNode;
}> = ({
  instruments = MARKET_INSTRUMENTS,
  favorites,
  onToggleFavorite,
  onSelectSymbol,
  onClose,
  renderIcon,
}) => {
  const { selectedAccount } = useAppState();
  const [query, setQuery] = useState('');
  const [activeCat, setActiveCat] = useState<SearchModalCategory>('All');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return instruments.filter((item) => {
      if (!matchesSearchCategory(item, activeCat)) return false;
      if (!q) return true;
      const disp = formatDisplaySymbol(item.symbol, selectedAccount).toLowerCase();
      return (
        disp.includes(q) ||
        item.symbol.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        getInstrumentBadgeCategory(item).toLowerCase().includes(q)
      );
    });
  }, [instruments, query, activeCat, selectedAccount]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search Symbols"
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[840px] rounded-[20px] bg-[#2c364d] shadow-2xl overflow-hidden flex flex-col max-h-[600px]"
      >
        {/* Top Search Input Row (Matches step_38_shot_2.png & step_194.json verbatim SVGs) */}
        <div className="p-[20px] pb-[12px] flex items-center gap-[14px]">
          <div className="flex-1 h-[48px] rounded-[12px] bg-[#161e31] border border-transparent focus-within:border-[#2e90fa] px-[14px] flex items-center gap-[10px]">
            <svg viewBox="0 0 16 16" className="w-[16px] h-[16px] text-[#8e9bb0] shrink-0 block" fill="none">
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M7.66671 2.66668C4.90528 2.66668 2.66671 4.90525 2.66671 7.66668C2.66671 10.4281 4.90528 12.6667 7.66671 12.6667C9.00877 12.6667 10.2273 12.1379 11.1255 11.2774C11.1462 11.2486 11.1695 11.2211 11.1954 11.1953C11.2212 11.1694 11.2487 11.1461 11.2775 11.1254C12.138 10.2273 12.6667 9.00871 12.6667 7.66668C12.6667 4.90525 10.4281 2.66668 7.66671 2.66668ZM12.5917 11.6489C13.4725 10.561 14 9.17543 14 7.66668C14 4.16887 11.1645 1.33334 7.66671 1.33334C4.1689 1.33334 1.33337 4.16887 1.33337 7.66668C1.33337 11.1645 4.1689 14 7.66671 14C9.17546 14 10.561 13.4725 11.6489 12.5917L13.5286 14.4714C13.789 14.7318 14.2111 14.7318 14.4714 14.4714C14.7318 14.2111 14.7318 13.789 14.4714 13.5286L12.5917 11.6489Z"
                fill="currentColor"
              />
            </svg>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Symbol, eg. AAPL"
              className="w-full bg-transparent border-0 outline-none text-[15px] text-white placeholder-[#7b89a0]"
            />
          </div>
          <button
            type="button"
            aria-label="Close Search Modal"
            onClick={onClose}
            className="w-[32px] h-[32px] rounded-lg hover:bg-white/10 text-[#cbd5e1] flex items-center justify-center cursor-pointer shrink-0"
          >
            <XClose24Icon className="w-[24px] h-[24px]" />
          </button>
        </div>

        {/* 9 Horizontal Category Filter Pills with visible slim scrollbar */}
        <div className="shrink-0 px-[20px] pt-[2px] pb-[14px] flex items-center gap-[8px] overflow-x-auto xm-scroll-container border-b border-white/[0.08]">
          {SEARCH_MODAL_CATEGORIES.map((cat) => {
            const active = activeCat === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCat(cat)}
                className={`h-[34px] px-[15px] rounded-full text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-[#0f172a]'
                    : 'bg-[#394561] hover:bg-[#435070] text-[#e2e8f0]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Results List (56px inset rows, 16px/600 symbol, 14px subtitle) */}
        <div className="flex-1 min-h-0 overflow-y-auto xm-scroll-container">
          {results.length === 0 ? (
            <div className="py-[48px] text-center text-[14px] text-[#94a3b8]">
              No matching instruments found for “{query}”
            </div>
          ) : (
            results.map((item, idx) => {
              const isFav = favorites.includes(item.symbol);
              const dispSym = formatDisplaySymbol(item.symbol, selectedAccount);
              return (
                <div key={item.id}>
                  <div
                    onClick={() => {
                      onSelectSymbol(item.symbol);
                      onClose();
                    }}
                    className="h-[62px] px-[20px] flex items-center justify-between gap-[12px] hover:bg-white/[0.05] cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-[14px] min-w-0">
                      {renderIcon(item, 34)}
                      <div className="min-w-0">
                        <div className="flex items-center gap-[7px]">
                          <span className="text-[16px] font-semibold text-white leading-[22px]">
                            {dispSym}
                          </span>
                          <svg viewBox="0 0 3 4" className="w-[3px] h-[4px] shrink-0 block">
                            <circle cx="1.5" cy="2" r="1.5" fill="#64758B" />
                          </svg>
                          <span className="text-[11px] font-medium uppercase tracking-[0.03em] text-[#94a3b8]">
                            {getInstrumentBadgeCategory(item)}
                          </span>
                        </div>
                        <div className="text-[14px] text-[#94a3b8] leading-[18px] truncate">
                          {item.name}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      aria-label={
                        isFav ? `Remove ${dispSym} from watchlist` : `Add ${dispSym} to watchlist`
                      }
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(item.symbol);
                      }}
                      className={`w-[24px] h-[24px] rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        isFav ? 'text-[#45cb76]' : 'text-[#94a3b8] hover:text-white'
                      }`}
                    >
                      {isFav ? (
                        <svg viewBox="0 0 20 20" className="w-[20px] h-[20px] block" fill="none">
                          <path
                            fillRule="evenodd"
                            clipRule="evenodd"
                            d="M10 2.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15ZM.833 10a9.167 9.167 0 1 1 18.334 0A9.167 9.167 0 0 1 .833 10Z"
                            fill="currentColor"
                          />
                          <path
                            d="M6.8 10.2L9 12.4L13.5 7.8"
                            stroke="currentColor"
                            strokeWidth="1.65"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 20 20" className="w-[20px] h-[20px] block" fill="none">
                          <path
                            fillRule="evenodd"
                            clipRule="evenodd"
                            d="M10 2.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15ZM.833 10a9.167 9.167 0 1 1 18.334 0A9.167 9.167 0 0 1 .833 10ZM10 5.833c.46 0 .833.374.833.834v2.5h2.5a.833.833 0 0 1 0 1.667h-2.5v2.5a.833.833 0 0 1-1.666 0v-2.5h-2.5a.833.833 0 0 1 0-1.667h2.5v-2.5c0-.46.373-.833.833-.833Z"
                            fill="currentColor"
                          />
                        </svg>
                      )}
                    </button>
                  </div>
                  {idx < results.length - 1 && (
                    <div className="ml-[68px] mr-[20px] h-[1px] bg-white/[0.08]" />
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
