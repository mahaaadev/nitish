import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useAppState } from '../context/AppStateContext';
import type { PendingOrderItem, PriceAlertItem } from '../types/navigation';
import { applyAccountSpread, useLiveMarketFeed } from '../context/LiveMarketFeedContext';
import {
  ChevronDown16Icon,
  HeaderBellIcon,
  HeaderProfileIcon,
  HeaderWalletIcon,
  InstrumentIcon,
  Plus24Icon,
  SlidersIcon,
  UsFlagCircle,
  XClose24Icon,
  XmCdnInstrumentImg,
  XmLogoIcon,
  resolveXmCdnSlug,
} from './Icons';
import { TradingViewRealChart, type ChartOverlayLine } from './TradingViewRealChart';
import {
  CHART_ENGINE_STORAGE_KEY,
  TradingViewNativeHost,
  type ChartEngineMode,
  type ChartRangePeriodKey,
} from './TradingViewNativeHost';
import {
  AskAiPanel,
  InsightsPanel,
  MarketSearchModal,
  NewsAnalysisPanel,
  PriceAlertDrawer,
  SymbolInfoModal,
  TradeIdeasPanel,
  UpcomingEventsPanel,
  type RightToolPanelId,
} from './MarketsToolPanels';
import {
  formatDisplaySymbol,
  formatPrice,
  type MarketInstrument,
} from '../data/marketsData';
import {
  computeIncrementalOrderMarginUsd,
  computePositionPnlUsd,
  computeRequiredMarginUsd,
  formatSignedUsdCurrency,
  formatUsdCurrency,
  getEffectiveContractSize,
  getEffectiveLeverage,
  getInitialQuantityForInstrument,
  getQuoteToUsdRate,
  parseMoneyValue,
  resolvePositionUnits,
} from '../utils/accountMath';

/* ==========================================================================
   Shared Helpers
   ========================================================================== */

export function parseCurrencyNum(val: string): number {
  return parseMoneyValue(val);
}

export function formatSignedUsd(value: number): string {
  return formatSignedUsdCurrency(value);
}

export function formatUsd(value: number): string {
  return formatUsdCurrency(value);
}

export function getQuantityDisplayUnit(instrument: MarketInstrument): string {
  const clean = instrument.symbol
    .trim()
    .replace(/\.i#$/i, '')
    .replace(/Cash#$/i, '')
    .replace(/#$/i, '')
    .toUpperCase();
  if (instrument.category === 'Forex' && /^[A-Z]{6}$/.test(clean)) {
    return clean.slice(0, 3);
  }
  return instrument.unitLabel;
}

export function formatAmountWithCommas(raw: string): string {
  const clean = raw.replace(/,/g, '');
  if (!clean || !/^\d*(\.\d*)?$/.test(clean)) return raw;
  const [intPart, decPart] = clean.split('.');
  const formattedInt = intPart ? Number(intPart).toLocaleString('en-US') : '';
  return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
}

export function formatTicketSpreadBadge(instrument: MarketInstrument): string {
  const isMetal =
    instrument.category === 'Commodities' &&
    (/\.i#$/i.test(instrument.symbol) ||
      /^(gold|silver|xau|xag|gau|xpt|xpd)/i.test(instrument.id));
  if (isMetal && instrument.decimals === 2) {
    const diff = Math.max(0, instrument.ask - instrument.bid);
    if (diff > 0) {
      return diff.toFixed(2);
    }
    const parsed = Number(instrument.spreadInt);
    if (Number.isFinite(parsed)) {
      return parsed.toFixed(2);
    }
  }
  return instrument.spreadInt;
}

export function formatSymbolHeaderPeriodLabel(
  rangeKey?: string | null,
  activeInterval?: string | null,
  routeHash?: string
): string {
  switch ((rangeKey ?? '').trim().toUpperCase()) {
    case '1H':
      return '• 1 Hour';
    case '1D':
      return '• 1 Day';
    case '1W':
    case '7D':
      return '• 1 Week';
    case '1M':
      return '• 1 Month';
    case '3M':
      return '• 3 Months';
    case '1Y':
    case '12M':
      return '• 1 Year';
    case 'MAX':
    case '50Y':
    case '600M':
      return '• All Time';
    default: {
      const hash =
        typeof routeHash === 'string'
          ? routeHash
          : typeof window !== 'undefined'
            ? window.location.hash
            : '';
      const isTradesRoute = /^#\/?trades(\/|\?|$)/i.test(hash);
      const interval = activeInterval ?? '1';
      if (!isTradesRoute && (interval === '1' || interval === '5')) {
        return '• 1 Hour';
      }
      return '• 1 Day';
    }
  }
}

/* ==========================================================================
   Crisp Instrument Badge Icons (Matches Live XM Watchlist & Video Frames)
   ========================================================================== */

const JpFlagCircle: React.FC<{ size: number }> = ({ size }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} className="rounded-full shrink-0 block">
    <circle cx="12" cy="12" r="12" fill="#ffffff" />
    <circle cx="12" cy="12" r="5.6" fill="#bc002d" />
  </svg>
);

const DeFlagCircle: React.FC<{ size: number }> = ({ size }) => {
  const clipId = useId();
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className="rounded-full shrink-0 block">
      <defs>
        <clipPath id={clipId}>
          <circle cx="12" cy="12" r="12" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="24" height="8" fill="#111827" />
        <rect x="0" y="8" width="24" height="8" fill="#dc2626" />
        <rect x="0" y="16" width="24" height="8" fill="#facc15" />
      </g>
    </svg>
  );
};

const UkFlagCircleLocal: React.FC<{ size: number }> = ({ size }) => {
  const clipId = useId();
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className="rounded-full shrink-0 block">
      <defs>
        <clipPath id={clipId}>
          <circle cx="12" cy="12" r="12" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="24" height="24" fill="#012169" />
        <path d="M0 0L24 24M24 0L0 24" stroke="#ffffff" strokeWidth="4.2" />
        <path d="M0 0L24 24M24 0L0 24" stroke="#c8102e" strokeWidth="1.8" />
        <path d="M12 0V24M0 12H24" stroke="#ffffff" strokeWidth="6.4" />
        <path d="M12 0V24M0 12H24" stroke="#c8102e" strokeWidth="3.6" />
      </g>
    </svg>
  );
};

const MarketInstrumentFallback: React.FC<{
  instrument: MarketInstrument;
  size: number;
}> = ({ instrument, size }) => {
  const half = Math.round(size * 0.62);
  const overlap = Math.round(half * 0.34);

  if (instrument.customIcon === 'usdjpy') {
    return (
      <div
        className="relative shrink-0 flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <div
          className="relative z-10 rounded-full overflow-hidden shrink-0"
          style={{ width: half, height: half }}
        >
          <UsFlagCircle size={half} />
        </div>
        <div
          className="relative z-0 rounded-full overflow-hidden shrink-0"
          style={{ width: half, height: half, marginLeft: -overlap }}
        >
          <JpFlagCircle size={half} />
        </div>
      </div>
    );
  }

  if (instrument.customIcon === 'gbpjpy') {
    return (
      <div
        className="relative shrink-0 flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <div
          className="relative z-10 rounded-full overflow-hidden shrink-0"
          style={{ width: half, height: half }}
        >
          <UkFlagCircleLocal size={half} />
        </div>
        <div
          className="relative z-0 rounded-full overflow-hidden shrink-0"
          style={{ width: half, height: half, marginLeft: -overlap }}
        >
          <JpFlagCircle size={half} />
        </div>
      </div>
    );
  }

  if (instrument.customIcon === 'jp225') {
    return (
      <div
        className="relative shrink-0 flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <JpFlagCircle size={size} />
        <span className="absolute -bottom-[1px] left-1/2 -translate-x-1/2 px-[3px] py-[1px] rounded-[2px] bg-[#3b414e] text-[7px] font-bold text-white leading-none tracking-tight">
          JP225
        </span>
      </div>
    );
  }

  if (instrument.customIcon === 'ger40') {
    return (
      <div
        className="relative shrink-0 flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <DeFlagCircle size={size} />
        <span className="absolute -bottom-[1px] left-1/2 -translate-x-1/2 px-[3px] py-[1px] rounded-[2px] bg-[#3b414e] text-[7px] font-bold text-white leading-none tracking-tight">
          GER40
        </span>
      </div>
    );
  }

  if (
    instrument.customIcon === 'us100' ||
    instrument.customIcon === 'us30' ||
    instrument.customIcon === 'us500'
  ) {
    const tag =
      instrument.customIcon === 'us100'
        ? 'US100'
        : instrument.customIcon === 'us30'
          ? 'US30'
          : 'US500';
    return (
      <div
        className="relative shrink-0 flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <UsFlagCircle size={size} />
        <span className="absolute -bottom-[1px] left-1/2 -translate-x-1/2 px-[3px] py-[1px] rounded-[2px] bg-[#3b414e] text-[7px] font-bold text-white leading-none tracking-tight">
          {tag}
        </span>
      </div>
    );
  }

  if (instrument.customIcon === 'oil' || instrument.customIcon === 'usoil') {
    return (
      <div
        className="rounded-full flex items-center justify-center shrink-0 bg-[#404856]"
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 24 24" className="w-[64%] h-[64%]" fill="none">
          <path
            d="M12 2.8C12 2.8 5.8 9.8 5.8 14.6C5.8 18.2 8.6 21 12 21C15.4 21 18.2 18.2 18.2 14.6C18.2 9.8 12 2.8 12 2.8Z"
            fill="#f8fafc"
          />
        </svg>
      </div>
    );
  }

  if (instrument.customIcon === 'brent') {
    return (
      <div
        className="rounded-full flex items-center justify-center shrink-0 bg-[#404856]"
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]" fill="none">
          <rect x="6.5" y="4.2" width="11" height="15.6" rx="2" fill="#f8fafc" />
          <path d="M5.5 8.5H18.5M5.5 15.5H18.5" stroke="#404856" strokeWidth="1.5" />
          <path
            d="M12 9.6C12 9.6 10.1 11.7 10.1 12.9C10.1 13.9 10.95 14.7 12 14.7C13.05 14.7 13.9 13.9 13.9 12.9C13.9 11.7 12 9.6 12 9.6Z"
            fill="#404856"
          />
        </svg>
      </div>
    );
  }

  if (instrument.iconKey === 'ethusd') {
    return (
      <div
        className="relative shrink-0 flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <div
          className="relative z-10 rounded-full overflow-hidden shrink-0"
          style={{ width: half, height: half }}
        >
          <svg viewBox="0 0 24 24" width={half} height={half} className="block">
            <circle cx="12" cy="12" r="12" fill="#f8fafc" />
            <polygon points="12,4.4 16.6,12.1 12,14.8 7.4,12.1" fill="#1e293b" />
            <polygon points="12,16.1 16.6,13.4 12,19.7 7.4,13.4" fill="#334155" />
          </svg>
        </div>
        <div
          className="relative z-0 rounded-full overflow-hidden shrink-0"
          style={{ width: half, height: half, marginLeft: -overlap }}
        >
          <UsFlagCircle size={half} />
        </div>
      </div>
    );
  }

  return <InstrumentIcon iconKey={instrument.iconKey} size={size} />;
};

export const MarketInstrumentIcon: React.FC<{
  instrument: MarketInstrument;
  size?: number;
}> = ({ instrument, size = 32 }) => {
  const isSynthetic = instrument.subCategory === 'Thematic';
  const slug = isSynthetic
    ? null
    : (resolveXmCdnSlug(instrument.customIcon) ??
      resolveXmCdnSlug(instrument.id) ??
      resolveXmCdnSlug(instrument.symbol) ??
      resolveXmCdnSlug(instrument.iconKey));

  return (
    <XmCdnInstrumentImg
      slug={slug}
      size={size}
      fallback={<MarketInstrumentFallback instrument={instrument} size={size} />}
    />
  );
};

/* ==========================================================================
   Verbatim Live XM Chart Strip & Far-Right 48px Tool Strip SVGs
   ========================================================================== */

const StripTradeIcon: React.FC = () => (
  <svg viewBox="0 0 30 30" className="w-[22px] h-[22px] block" fill="none">
    <g transform="translate(1.499745 2.000057)">
      <path
        d="M11.7914,21.7799L22.2797,11.2916c1.935662-1.935659,1.960926-5.110164,0-7.07109s-5.1186-1.95263-7.0712-.00001L4.72033,14.7088"
        transform="translate(0 -0.000251)"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="14.83,100"
      />
      <path
        d="M15.2085,4.2205L4.72033,14.7088c-1.95263,1.9526-1.95263,5.1184,0,7.0711s5.11844,1.9526,7.07107,0L22.2797,11.2916"
        transform="translate(0 -0.000251)"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="14.83,100"
      />
      <g transform="translate(4.72021,14.71)">
        <g transform="translate(-4.72021,-14.709999)">
          <path
            d="M4.72021,14.71h4.99979"
            transform="matrix(-1 0 0 -1 14.44021 29.42)"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M4.72021,9.70996v5.00004"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </g>
      <g transform="translate(22.2798,11.29)">
        <g transform="translate(-22.2798,-11.29)">
          <path
            d="M22.2798,11.2902l-5-.0002"
            transform="matrix(-1 0 0 -1 39.5596 22.5802)"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M22.2798,16.2904v-5.0002"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </g>
    </g>
  </svg>
);

const StripAskAiIcon: React.FC<{ active?: boolean }> = ({ active }) => (
  <svg viewBox="0 0 24 24" fill="none" className="w-[24px] h-[24px] block">
    <path
      className="xm-ai-sparkle-main"
      d="M10.2 5.6C10.55 8.65 12.45 10.95 15.35 12.2C16.15 12.55 16.9 12.75 17.65 13.0C16.9 13.25 16.15 13.45 15.35 13.8C12.45 15.05 10.55 17.35 10.2 20.4C9.85 17.35 7.95 15.05 5.05 13.8C4.25 13.45 3.5 13.25 2.75 13.0C3.5 12.75 4.25 12.55 5.05 12.2C7.95 10.95 9.85 8.65 10.2 5.6Z"
      fill={active ? '#ffffff' : 'currentColor'}
    />
    <path
      className="xm-ai-sparkle-mini"
      d="M18.4 3.2C18.53 4.25 19.16 5.05 20.15 5.45C19.16 5.85 18.53 6.65 18.4 7.7C18.27 6.65 17.64 5.85 16.65 5.45C17.64 5.05 18.27 4.25 18.4 3.2Z"
      fill={active ? '#ffffff' : 'currentColor'}
    />
  </svg>
);

const StripTradeIdeasIcon: React.FC = () => (
  <svg viewBox="0 0 20 20" className="w-[20px] h-[20px] block" fill="none">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M4.69637 1.85156C5.02181 2.177 5.02181 2.70464 4.69637 3.03007C1.76744 5.959 1.76744 10.7077 4.69637 13.6367C5.02181 13.9621 5.02181 14.4897 4.69637 14.8152C4.37094 15.1406 3.8433 15.1406 3.51786 14.8152C-0.0619436 11.2354 -0.0619436 5.43137 3.51786 1.85156C3.8433 1.52612 4.37094 1.52612 4.69637 1.85156ZM15.3033 1.85156C15.6288 1.52612 16.1564 1.52612 16.4819 1.85156C20.0617 5.43137 20.0617 11.2354 16.4819 14.8152C16.1564 15.1406 15.6288 15.1406 15.3033 14.8152C14.9779 14.4897 14.9779 13.9621 15.3033 13.6367C18.2323 10.7077 18.2323 5.959 15.3033 3.03007C14.9779 2.70464 14.9779 2.177 15.3033 1.85156ZM7.05358 4.20853C7.37902 4.53397 7.37902 5.06161 7.05358 5.38705C5.4264 7.01423 5.4264 9.65242 7.05358 11.2796C7.37902 11.605 7.37902 12.1327 7.05358 12.4581C6.72814 12.7836 6.20051 12.7836 5.87507 12.4581C3.59701 10.1801 3.59701 6.48659 5.87507 4.20853C6.20051 3.8831 6.72814 3.8831 7.05358 4.20853ZM12.9462 4.20853C13.2716 3.8831 13.7992 3.8831 14.1247 4.20853C16.4027 6.48659 16.4027 10.1801 14.1247 12.4581C13.7992 12.7836 13.2716 12.7836 12.9462 12.4581C12.6207 12.1327 12.6207 11.605 12.9462 11.2796C14.5734 9.65242 14.5734 7.01423 12.9462 5.38705C12.6207 5.06161 12.6207 4.53397 12.9462 4.20853ZM9.99986 7.50002C9.53962 7.50002 9.16653 7.87312 9.16653 8.33335C9.16653 8.79359 9.53962 9.16669 9.99986 9.16669C10.4601 9.16669 10.8332 8.79359 10.8332 8.33335C10.8332 7.87312 10.4601 7.50002 9.99986 7.50002ZM7.49986 8.33335C7.49986 6.95264 8.61915 5.83335 9.99986 5.83335C11.3806 5.83335 12.4999 6.95264 12.4999 8.33335C12.4999 9.42187 11.8042 10.3479 10.8332 10.6911V17.5C10.8332 17.9603 10.4601 18.3334 9.99986 18.3334C9.53962 18.3334 9.16653 17.9603 9.16653 17.5V10.6911C8.19553 10.3479 7.49986 9.42187 7.49986 8.33335Z"
      fill="currentColor"
    />
  </svg>
);

const StripInsightsIcon: React.FC = () => (
  <svg viewBox="0 0 30 30" className="w-[24px] h-[24px] block" fill="none">
    <g transform="translate(15.004254,15) scale(1,1)">
      <g transform="translate(-37.5,-24)">
        <rect
          width="17"
          height="17"
          rx="3"
          ry="3"
          transform="translate(29 15.5)"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path
          d="M29,28.504505L33.504505,24l3.003003,3.003004l9.009009-9.00901"
          transform="translate(-0.008507 0)"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDashoffset="91.25"
          strokeDasharray="22.06"
        />
        <g transform="translate(42.505007,20.996997)">
          <path
            d="M16.927059,11c0,0,4,0,4,0s0,4,0,4"
            transform="translate(-20.927059,-11)"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="8"
          />
        </g>
      </g>
    </g>
  </svg>
);

const StripUpcomingEventsIcon: React.FC = () => {
  const uid = useId();
  const mask4 = `${uid}-ue-m4`;
  const mask12 = `${uid}-ue-m12`;
  return (
    <svg viewBox="0 0 30 30" className="w-[24px] h-[24px] block" fill="none">
      <g transform="translate(15.000001,23.5) scale(1,1)">
        <g transform="translate(-37.500001,-32.5)">
          <g mask={`url(#${mask4})`}>
            <mask
              id={mask4}
              style={{ maskType: 'luminance' }}
              x="-150%"
              y="-150%"
              height="400%"
              width="400%"
            >
              <rect
                width="30"
                height="30"
                rx="0"
                ry="0"
                transform="matrix(1 0 0 1.1 22.5 7.5)"
                fill="#ffffff"
                strokeWidth="0"
              />
              <rect width="17" height="17" rx="3" ry="3" transform="translate(29 15.5)" strokeWidth="1.6" />
            </mask>
            <g transform="translate(37.500001,14.502883) scale(-1,0)">
              <g transform="translate(-14.995746,-2.502883)">
                <rect
                  width="17"
                  height="17"
                  rx="3"
                  ry="3"
                  transform="translate(6.495747 3.5)"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                />
              </g>
            </g>
          </g>
          <g transform="matrix(-1 0 0 1 52.495747 12)">
            <rect
              width="17"
              height="17"
              rx="3"
              ry="3"
              transform="translate(6.495747 3.5)"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <g mask={`url(#${mask12})`}>
              <mask
                id={mask12}
                style={{ maskType: 'luminance' }}
                x="-150%"
                y="-150%"
                height="400%"
                width="400%"
              >
                <rect
                  width="30"
                  height="30"
                  rx="0"
                  ry="0"
                  transform="translate(-0.004253 -3)"
                  fill="#ffffff"
                  strokeWidth="0"
                />
                <g transform="translate(14.995747,2.502883) scale(-1,1)">
                  <rect
                    width="17"
                    height="17"
                    rx="3"
                    ry="3"
                    transform="translate(-8.5,0.997117)"
                    stroke="#000000"
                    strokeWidth="1.6"
                  />
                </g>
              </mask>
              <path
                d="M8.504254,3.996997h-17"
                transform="translate(14.991493 5.003003)"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <g>
                <path
                  d="M0,0v5"
                  transform="translate(14.995746 12)"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M0,2v3"
                  transform="translate(10.995746 12)"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M0,4v1"
                  transform="translate(18.995746 12)"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </g>
          </g>
          <g transform="translate(37.500001,14.502883) scale(-1,1)">
            <g transform="translate(-14.995746,-2.502883)">
              <rect
                width="17"
                height="17"
                rx="3"
                ry="3"
                transform="translate(6.495747 3.5)"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <path
                d="M8.504254,3.996997h-17"
                transform="translate(14.991493 5.003003)"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <g>
                <path
                  d="M0,0v5"
                  transform="translate(14.995746 12)"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M0,2v3"
                  transform="translate(10.995746 12)"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M0,4v1"
                  transform="translate(18.995746 12)"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </g>
          </g>
          <path
            d="M0,1v4"
            transform="translate(41.495746 12.5)"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="4,3,4"
          />
          <path
            d="M0,1v4"
            transform="translate(33.495746 12.5)"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="4,3,4"
          />
        </g>
      </g>
    </svg>
  );
};

const StripNewsAnalysisIcon: React.FC = () => {
  const uid = useId();
  const maskId = `${uid}-na-m7`;
  return (
    <svg viewBox="0 0 30 30" className="w-[24px] h-[24px] block" fill="none">
      <g>
        <g transform="translate(15,15) scale(1,1)">
          <g transform="translate(-15,-14.5)">
            <path
              d="M8,8l3.5,3.5"
              transform="translate(13 13)"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <ellipse
              rx="8"
              ry="8"
              transform="translate(15 14.5)"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            />
          </g>
        </g>
        <g mask={`url(#${maskId})`}>
          <mask id={maskId} style={{ maskType: 'luminance' }}>
            <g transform="translate(15,15) scale(1,1)">
              <ellipse rx="7.5" ry="7.5" transform="translate(0,0.5)" fill="#ffffff" strokeWidth="0" />
            </g>
          </mask>
          <g transform="translate(15,15)">
            <g transform="scale(-1,1)">
              <g transform="translate(-15,-14.5)">
                <ellipse rx="8" ry="8" transform="translate(15 14.5)" fill="none" strokeWidth="1.6" />
                <path
                  d="M0,2v3"
                  transform="translate(11 12)"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M0,0v5"
                  transform="translate(15 12)"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M0,4v1"
                  transform="translate(19 12)"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
};

/* ==========================================================================
   Exact XM Toggle Switch (xm-ion-toggle: 36x20, 12x12 white knob, 4px inset)
   ========================================================================== */

const MiniSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
  offBgClass?: string;
  className?: string;
}> = ({ checked, onChange, ariaLabel, offBgClass = 'bg-[#353e52]', className = '' }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    onClick={() => onChange(!checked)}
    className={`relative w-[36px] h-[20px] rounded-full transition-colors cursor-pointer shrink-0 ${
      checked ? 'bg-[#46c588]' : offBgClass
    } ${className}`}
  >
    <span
      className={`absolute top-[4px] left-[4px] w-[12px] h-[12px] rounded-full bg-white shadow-sm transition-transform ${
        checked ? 'translate-x-[16px]' : 'translate-x-0'
      }`}
    />
  </button>
);

export interface TradingWorkspaceProps {
  mobileBackLabel?: string;
  onMobileBack?: () => void;
  onExpandLeftPanel?: () => void;
  leftPanelCollapsed?: boolean;
  showOnboardingTour?: boolean;
  openPriceAlertSeq?: number;
}

const MOBILE_TOOL_TABS: { id: RightToolPanelId; label: string }[] = [
  { id: 'order', label: 'Trade' },
  { id: 'ask-ai', label: 'Ask AI' },
  { id: 'trade-ideas', label: 'Ideas' },
  { id: 'insights', label: 'Insights' },
  { id: 'events', label: 'Events' },
  { id: 'news-analysis', label: 'News' },
];

const EMPTY_OVERLAY_LINES: ChartOverlayLine[] = [];
const EMPTY_PENDING_LIST: PendingOrderItem[] = [];
const EMPTY_ALERT_LIST: PriceAlertItem[] = [];

export const TradingWorkspace: React.FC<TradingWorkspaceProps> = ({
  mobileBackLabel,
  onMobileBack,
  onExpandLeftPanel,
  leftPanelCollapsed = false,
  showOnboardingTour = false,
  openPriceAlertSeq = 0,
}) => {
  const {
    selectedSymbol,
    setSelectedSymbol,
    accounts,
    selectedAccount,
    setSelectedAccountId,
    positions,
    pendingOrders,
    priceAlerts,
    placeTrade,
    placePendingOrder,
    updatePendingOrder,
    cancelPendingOrder,
    closePosition,
    reversePosition,
    setPositionTpSlPrices,
    addPriceAlert,
    updatePriceAlert,
    removePriceAlert,
    getPositionEntryPrice,
    favorites,
    toggleFavorite,
    unreadCount,
    toggleRightDrawer,
    setRightDrawer,
    hasSeenMarketsTour,
    dismissMarketsTour,
    navigate,
    showToast,
  } = useAppState();

  const { instruments, getInstrument } = useLiveMarketFeed();
  const rawInstrument = getInstrument(selectedSymbol);
  const instrument = useMemo(
    () =>
      applyAccountSpread(rawInstrument, {
        accountType: selectedAccount.accountType,
        platform: selectedAccount.platform,
      }),
    [rawInstrument, selectedAccount.accountType, selectedAccount.platform]
  );

  const displaySym = useMemo(
    () => formatDisplaySymbol(instrument.symbol, selectedAccount),
    [instrument.symbol, selectedAccount.accountType, selectedAccount.platform]
  );

  const quantityUnitLabel = useMemo(() => getQuantityDisplayUnit(instrument), [instrument]);

  // Panel, popover & modal state
  const [ticketCollapsed, setTicketCollapsed] = useState<boolean>(false);
  const [chartFullscreen, setChartFullscreen] = useState<boolean>(false);
  const [fullscreenTicketOpen, setFullscreenTicketOpen] = useState<boolean>(false);
  const [fullscreenSymMenuOpen, setFullscreenSymMenuOpen] = useState<boolean>(false);
  const [fullscreenSearchOpen, setFullscreenSearchOpen] = useState<boolean>(false);
  const [rightToolPanel, setRightToolPanel] = useState<RightToolPanelId>('order');
  const [symbolInfoOpen, setSymbolInfoOpen] = useState<boolean>(false);
  const [priceAlertOpen, setPriceAlertOpen] = useState<boolean>(false);
  const [accountPopoverOpen, setAccountPopoverOpen] = useState<boolean>(false);
  const [chartEngineMenuOpen, setChartEngineMenuOpen] = useState<boolean>(false);
  const [chartEngineMode, setChartEngineMode] = useState<ChartEngineMode>(() => {
    if (typeof window === 'undefined') return 'tv-sdk';
    const saved = window.localStorage.getItem(CHART_ENGINE_STORAGE_KEY);
    if (saved === 'tv-sdk' || saved === 'tv-live' || saved === 'xm-custom') return saved;
    return 'tv-sdk';
  });

  const handleSelectChartEngine = (nextMode: ChartEngineMode) => {
    setChartEngineMode(nextMode);
    setChartEngineMenuOpen(false);
    try {
      window.localStorage.setItem(CHART_ENGINE_STORAGE_KEY, nextMode);
    } catch {
      // ignore storage quota
    }
    const label =
      nextMode === 'tv-live'
        ? 'TradingView Live (tv.js)'
        : nextMode === 'tv-sdk'
          ? 'TradingView Charting Library SDK'
          : 'XM Custom Chart (Live Spreads & Order Lines)';
    showToast(`Switched chart engine to ${label}`);
  };

  useEffect(() => {
    if (openPriceAlertSeq > 0) {
      setPriceAlertOpen(true);
    }
  }, [openPriceAlertSeq]);
  const [selectAccountModalOpen, setSelectAccountModalOpen] = useState<boolean>(false);
  const [oneClickConfirmOpen, setOneClickConfirmOpen] = useState<boolean>(false);
  const [confirmOrderDraft, setConfirmOrderDraft] = useState<{ dir: 'buy' | 'sell' } | null>(null);
  const [confirmClosePosId, setConfirmClosePosId] = useState<string | null>(null);
  const [confirmUpdatePosDraft, setConfirmUpdatePosDraft] = useState<{
    posId: string;
    patch: { tpPrice?: number | null; slPrice?: number | null };
  } | null>(null);
  const [confirmCancelOrderId, setConfirmCancelOrderId] = useState<string | null>(null);
  const [editingPosTpSlId, setEditingPosTpSlId] = useState<string | null>(null);
  const [editPosTpEnabled, setEditPosTpEnabled] = useState<boolean>(false);
  const [editPosSlEnabled, setEditPosSlEnabled] = useState<boolean>(false);
  const [editPosTpInput, setEditPosTpInput] = useState<string>('');
  const [editPosSlInput, setEditPosSlInput] = useState<string>('');
  const [lineSyncRevision, setLineSyncRevision] = useState<number>(0);
  const [hoveredStripTool, setHoveredStripTool] = useState<string | null>(null);
  const [activeChartInterval, setActiveChartInterval] = useState<string>('1');
  const [activeChartRange, setActiveChartRange] = useState<ChartRangePeriodKey | null>(null);
  const [oneHourBasePrices, setOneHourBasePrices] = useState<Record<string, number>>({});
  const [routeHash, setRouteHash] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.hash : ''
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncHash = () => setRouteHash(window.location.hash);
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  const accountPopoverRef = useRef<HTMLDivElement | null>(null);
  const chartEngineMenuRef = useRef<HTMLDivElement | null>(null);
  const fullscreenSymMenuRef = useRef<HTMLDivElement | null>(null);

  // Order ticket state (One Click Order defaults ON like live Real XM unless explicitly saved false)
  const [oneClickOrder, setOneClickOrderState] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      const saved = window.localStorage.getItem('xm_one_click_order_v1');
      if (saved === 'false') return false;
      if (saved === 'true') return true;
    } catch {
      // ignore storage restrictions
    }
    return true;
  });
  const setOneClickOrder = useCallback((next: boolean) => {
    setOneClickOrderState(next);
    try {
      window.localStorage.setItem('xm_one_click_order_v1', next ? 'true' : 'false');
    } catch {
      // ignore storage restrictions
    }
  }, []);
  const [direction, setDirection] = useState<'buy' | 'sell'>('buy');
  const [sizeMode, setSizeMode] = useState<'quantity' | 'lots'>('quantity');
  const [amountInput, setAmountInput] = useState<string>(() =>
    String(getInitialQuantityForInstrument(instrument, selectedAccount))
  );
  const [limitOrderEnabled, setLimitOrderEnabled] = useState<boolean>(false);
  const [triggerPriceInput, setTriggerPriceInput] = useState<string>(
    formatPrice(instrument.ask, instrument.decimals)
  );
  const [triggerEdited, setTriggerEdited] = useState<boolean>(false);
  const [gtcEnabled, setGtcEnabled] = useState<boolean>(true);
  const [cancelDate, setCancelDate] = useState<string>('27/12/2026');
  const [cancelTime, setCancelTime] = useState<string>('9:34 PM');
  const [tpSlEnabled, setTpSlEnabled] = useState<boolean>(false);
  const [tpSlMode, setTpSlMode] = useState<'price' | 'amount'>('price');
  const [tpInput, setTpInput] = useState<string>('');
  const [slInput, setSlInput] = useState<string>('');

  // Right-rail chart overlay lines (Trade Ideas levels & Insights Support/Resistance)
  const [plottedSignalId, setPlottedSignalId] = useState<string | null>(null);
  const [plottedSignalLines, setPlottedSignalLines] = useState<ChartOverlayLine[]>([]);
  const [plottedSrLines, setPlottedSrLines] = useState<ChartOverlayLine[]>([]);

  // Reset form inputs when switching instruments
  useEffect(() => {
    const initQty = getInitialQuantityForInstrument(instrument, selectedAccount);
    const cSize = getEffectiveContractSize(instrument, selectedAccount);
    const nextVal =
      sizeMode === 'lots'
        ? Number((initQty / Math.max(1, cSize)).toFixed(4))
        : initQty;
    setAmountInput(String(nextVal));
    setTriggerPriceInput(formatPrice(instrument.ask, instrument.decimals));
    setTriggerEdited(false);
    setTpInput('');
    setSlInput('');
    setPlottedSignalId(null);
    setPlottedSignalLines([]);
    setPlottedSrLines([]);
  }, [instrument.id, instrument.defaultQty, instrument.decimals]);

  // Keep default trigger price synced with live quote while user hasn't manually edited it
  useEffect(() => {
    if (!triggerEdited && !limitOrderEnabled) {
      setTriggerPriceInput(
        formatPrice(direction === 'buy' ? instrument.ask : instrument.bid, instrument.decimals)
      );
    }
  }, [instrument.ask, instrument.bid, instrument.decimals, direction, triggerEdited, limitOrderEnabled]);

  // Close popovers/modals on outside click or Escape
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (accountPopoverRef.current && !accountPopoverRef.current.contains(e.target as Node)) {
        setAccountPopoverOpen(false);
      }
      if (
        chartEngineMenuRef.current &&
        !chartEngineMenuRef.current.contains(e.target as Node)
      ) {
        setChartEngineMenuOpen(false);
      }
      if (
        fullscreenSymMenuRef.current &&
        !fullscreenSymMenuRef.current.contains(e.target as Node)
      ) {
        setFullscreenSymMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAccountPopoverOpen(false);
        setChartEngineMenuOpen(false);
        setFullscreenSymMenuOpen(false);
        setSelectAccountModalOpen(false);
        setOneClickConfirmOpen(false);
        setConfirmOrderDraft(null);
        setConfirmClosePosId(null);
        if (confirmUpdatePosDraft) {
          setConfirmUpdatePosDraft(null);
          setLineSyncRevision((r) => r + 1);
        }
        setConfirmCancelOrderId(null);
        setEditingPosTpSlId(null);
        if (!fullscreenSearchOpen && !symbolInfoOpen && !priceAlertOpen) {
          setChartFullscreen(false);
        }
      }
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  // Live synchronized account & symbol position metrics
  const openPnlTotal = useMemo(
    () => positions.reduce((sum, p) => sum + parseCurrencyNum(p.pnl), 0),
    [positions]
  );

  const symbolPositions = useMemo(
    () =>
      positions.filter(
        (p) =>
          p.symbol.toLowerCase() === instrument.symbol.toLowerCase() ||
          p.symbol.toLowerCase().replace(/(\.i)?#$/, '') ===
            instrument.symbol.toLowerCase().replace(/(\.i)?#$/, '')
      ),
    [positions, instrument.symbol]
  );

  const symbolPnlTotal = useMemo(
    () => symbolPositions.reduce((sum, p) => sum + parseCurrencyNum(p.pnl), 0),
    [symbolPositions]
  );

  const positionOverlay = useMemo(() => {
    if (symbolPositions.length === 0) return undefined;
    const first = symbolPositions[0];
    const entryPrice = getPositionEntryPrice(first.id) ?? instrument.bid;
    return {
      entryPrice,
      label: `${first.direction === 'buy' ? 'BUY' : 'SELL'} ${first.quantityShort} · ${first.pnl}`,
      isProfit: first.pnlPositive,
    };
  }, [symbolPositions, getPositionEntryPrice, instrument.bid]);

  const numericQty = useMemo(() => {
    const parsed = parseFloat(amountInput.replace(/,/g, ''));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }, [amountInput]);

  const effectiveContractSize = useMemo(
    () => getEffectiveContractSize(instrument, selectedAccount),
    [instrument, selectedAccount]
  );

  const effectiveLeverageNum = useMemo(
    () => getEffectiveLeverage(selectedAccount, instrument),
    [selectedAccount, instrument]
  );

  const orderContractUnits = useMemo(
    () => (sizeMode === 'lots' ? numericQty * effectiveContractSize : numericQty),
    [sizeMode, numericQty, effectiveContractSize]
  );

  const activePrice = direction === 'buy' ? instrument.ask : instrument.bid;

  const resolvedTpSlPrices = useMemo(() => {
    if (!tpSlEnabled) return { tpPrice: undefined, slPrice: undefined };
    const refEntry =
      limitOrderEnabled && Number(triggerPriceInput.replace(/,/g, '')) > 0
        ? Number(triggerPriceInput.replace(/,/g, ''))
        : activePrice;
    const rawTp = Number(tpInput.replace(/[^0-9.]/g, ''));
    const rawSl = Number(slInput.replace(/[^0-9.]/g, ''));

    if (tpSlMode === 'price') {
      return {
        tpPrice: Number.isFinite(rawTp) && rawTp > 0 ? rawTp : undefined,
        slPrice: Number.isFinite(rawSl) && rawSl > 0 ? rawSl : undefined,
      };
    }

    // Amount ($) mode: convert target USD profit/loss into exact trigger price
    const quoteToUsd = getQuoteToUsdRate(instrument.symbol, refEntry, getInstrument);
    const denom = Math.max(0.000001, orderContractUnits * quoteToUsd);
    const sign = direction === 'buy' ? 1 : -1;
    const tpPrice =
      Number.isFinite(rawTp) && rawTp > 0
        ? Math.max(0.00001, refEntry + sign * (rawTp / denom))
        : undefined;
    const slPrice =
      Number.isFinite(rawSl) && rawSl > 0
        ? Math.max(0.00001, refEntry - sign * (rawSl / denom))
        : undefined;
    return { tpPrice, slPrice };
  }, [
    tpSlEnabled,
    tpSlMode,
    tpInput,
    slInput,
    limitOrderEnabled,
    triggerPriceInput,
    activePrice,
    instrument.symbol,
    getInstrument,
    orderContractUnits,
    direction,
  ]);

  const symbolPendingOrders = useMemo(() => {
    const normSym = instrument.symbol.toLowerCase().replace(/(\.i)?#$/, '');
    const list = pendingOrders.filter(
      (o) =>
        o.accountId === selectedAccount.id &&
        o.symbol.toLowerCase().replace(/(\.i)?#$/, '') === normSym
    );
    return list.length > 0 ? list : EMPTY_PENDING_LIST;
  }, [pendingOrders, selectedAccount.id, instrument.symbol]);

  const symbolPriceAlerts = useMemo(() => {
    const normSym = instrument.symbol.toLowerCase().replace(/(\.i)?#$/, '');
    const list = priceAlerts.filter(
      (a) =>
        (!a.accountId || a.accountId === selectedAccount.id) &&
        a.symbol.toLowerCase().replace(/(\.i)?#$/, '') === normSym
    );
    return list.length > 0 ? list : EMPTY_ALERT_LIST;
  }, [priceAlerts, selectedAccount.id, instrument.symbol]);

  const handleChartCreateAlertAtPrice = (price: number) => {
    const pFmt = formatPrice(price, instrument.decimals);
    const side: 'buy' | 'sell' = price >= instrument.ask ? 'buy' : 'sell';
    addPriceAlert({
      accountId: selectedAccount.id,
      symbol: instrument.symbol,
      iconKey: instrument.iconKey,
      side,
      targetPrice: pFmt,
    });
    showToast(`Price alert active on ${displaySym} at ${pFmt}`);
  };

  const handleChartPrefillOrderAtPrice = (price: number, sideOverride?: 'buy' | 'sell') => {
    const pFmt = formatPrice(price, instrument.decimals);
    if (sideOverride) setDirection(sideOverride);
    setRightToolPanel('order');
    setTicketCollapsed(false);
    if (chartFullscreen) setFullscreenTicketOpen(true);
    setLimitOrderEnabled(true);
    setTriggerEdited(true);
    setTriggerPriceInput(pFmt);
    showToast(`Order ticket pre-filled at ${pFmt}`);
  };

  const handleChartPendingOrderAtPrice = (side: 'buy' | 'sell', price: number) => {
    const pFmt = formatPrice(price, instrument.decimals);
    if (!oneClickOrder) {
      handleChartPrefillOrderAtPrice(price, side);
      return;
    }
    const fallbackInit = getInitialQuantityForInstrument(instrument, selectedAccount);
    const qty = Math.max(
      0.01,
      numericQty ||
        (sizeMode === 'lots'
          ? Number((fallbackInit / Math.max(1, effectiveContractSize)).toFixed(4))
          : fallbackInit)
    );
    const units = sizeMode === 'lots' ? qty * effectiveContractSize : qty;
    const unitLbl = sizeMode === 'lots' ? 'Lot(s)' : quantityUnitLabel;
    const refPrice = side === 'buy' ? instrument.ask : instrument.bid;
    const orderType: 'Buy Limit' | 'Buy Stop' | 'Sell Limit' | 'Sell Stop' =
      side === 'buy'
        ? price < refPrice
          ? 'Buy Limit'
          : 'Buy Stop'
        : price > refPrice
          ? 'Sell Limit'
          : 'Sell Stop';

    placePendingOrder({
      symbol: instrument.symbol,
      iconKey: instrument.iconKey,
      direction: side,
      orderType,
      quantityFull: `${qty} ${unitLbl}`,
      units,
      triggerPrice: pFmt,
      gtc: true,
      expiryLabel: 'GTC',
    });
    const unitsToast = Number.isInteger(units)
      ? units.toLocaleString('en-US')
      : String(Number(units.toFixed(4)));
    showToast(
      `Done! You have placed a pending order to ${side.toUpperCase()} ${unitsToast} ${displaySym} at ${pFmt}.`
    );
  };

  const chartExtraPriceLines = useMemo<ChartOverlayLine[]>(() => {
    const lines: ChartOverlayLine[] = [];
    const normSym = instrument.symbol.toLowerCase().replace(/(\.i)?#$/, '');

    // 1. Active Pending Orders for this symbol
    pendingOrders
      .filter(
        (o) =>
          o.accountId === selectedAccount.id &&
          o.symbol.toLowerCase().replace(/(\.i)?#$/, '') === normSym
      )
      .forEach((ord) => {
        const p = Number(ord.triggerPrice.replace(/,/g, ''));
        if (Number.isFinite(p) && p > 0) {
          lines.push({
            id: `ord-${ord.id}`,
            price: p,
            label: `${ord.direction === 'buy' ? 'BUY' : 'SELL'} ORDER ${ord.quantityFull}`,
            color: '#f59e0b',
            style: 'dashed',
            category: 'order',
          });
        }
      });

    // 2. Order Ticket live trigger / TP / SL preview lines when toggled open
    if (!ticketCollapsed && rightToolPanel === 'order') {
      if (limitOrderEnabled) {
        const trigNum = Number(triggerPriceInput.replace(/,/g, ''));
        if (Number.isFinite(trigNum) && trigNum > 0) {
          lines.push({
            id: 'preview-trigger',
            price: trigNum,
            label: `${direction === 'buy' ? 'Buy' : 'Sell'} Trigger`,
            color: '#38bdf8',
            style: 'dotted',
            category: 'order',
          });
        }
      }
      if (tpSlEnabled) {
        if (resolvedTpSlPrices.tpPrice && resolvedTpSlPrices.tpPrice > 0) {
          lines.push({
            id: 'preview-tp',
            price: resolvedTpSlPrices.tpPrice,
            label: 'TP Preview',
            color: '#089981',
            style: 'dotted',
            category: 'order',
          });
        }
        if (resolvedTpSlPrices.slPrice && resolvedTpSlPrices.slPrice > 0) {
          lines.push({
            id: 'preview-sl',
            price: resolvedTpSlPrices.slPrice,
            label: 'SL Preview',
            color: '#f23645',
            style: 'dotted',
            category: 'order',
          });
        }
      }
    }

    // 3. Plotted Trade Idea & Insights S/R levels
    lines.push(...plottedSignalLines, ...plottedSrLines);
    return lines.length > 0 ? lines : EMPTY_OVERLAY_LINES;
  }, [
    direction,
    instrument.symbol,
    limitOrderEnabled,
    pendingOrders,
    plottedSignalLines,
    plottedSrLines,
    resolvedTpSlPrices,
    rightToolPanel,
    selectedAccount.id,
    ticketCollapsed,
    tpSlEnabled,
    triggerPriceInput,
  ]);

  // Read unified live metrics directly from selectedAccount (computed by AppStateContext / accountMath.ts)
  const accountMetrics = useMemo(() => {
    const balanceNum = parseCurrencyNum(selectedAccount.balance);
    const creditNum = parseCurrencyNum(selectedAccount.credit);
    const equityNum = parseCurrencyNum(`${selectedAccount.equityInt}${selectedAccount.equityDec}`);
    const marginNum = parseCurrencyNum(selectedAccount.margin);
    const freeMarginNum = parseCurrencyNum(selectedAccount.freeMargin);
    const showPnlInHeader = positions.length > 0 || selectedAccount.pnlState !== 'zero';

    return {
      balance: formatUsd(balanceNum),
      credit: formatUsd(creditNum),
      equity: formatUsd(equityNum),
      pnlDisplay: selectedAccount.pnlDisplay,
      pnlPositive: selectedAccount.pnlPositive,
      unrealizedPnl: selectedAccount.unrealizedPnl,
      margin: marginNum > 0 ? formatUsd(marginNum) : '-',
      marginPopover: formatUsd(marginNum),
      freeMargin: formatUsd(freeMarginNum),
      marginLevel: selectedAccount.marginLevel,
      equityNum,
      freeMarginNum,
      marginNum,
      showPnlInHeader,
    };
  }, [selectedAccount, positions.length]);

  const computedMargin = useMemo(() => {
    if (orderContractUnits <= 0) return 0;
    return computeIncrementalOrderMarginUsd({
      units: orderContractUnits,
      direction,
      price: activePrice,
      symbol: instrument.symbol,
      existingSymbolPositions: symbolPositions,
      account: selectedAccount,
      instrument,
      lookupInstrument: getInstrument,
      getEntryPrice: getPositionEntryPrice,
    });
  }, [
    orderContractUnits,
    direction,
    activePrice,
    instrument,
    symbolPositions,
    selectedAccount,
    getInstrument,
    getPositionEntryPrice,
  ]);

  const insufficientMargin =
    !limitOrderEnabled &&
    computedMargin > 0 &&
    (accountMetrics.freeMarginNum <= 0 || accountMetrics.freeMarginNum < computedMargin);

  const marginPercent = useMemo(() => {
    if (accountMetrics.equityNum <= 0 || computedMargin <= 0) return 0;
    return Math.min(100, (computedMargin / accountMetrics.equityNum) * 100);
  }, [computedMargin, accountMetrics.equityNum]);

  const sliderValue = useMemo(() => {
    if (accountMetrics.equityNum <= 0 || computedMargin <= 0) return 0;
    return Math.min(100, Math.max(0, Number(marginPercent.toFixed(2))));
  }, [marginPercent, accountMetrics.equityNum, computedMargin]);

  const handleSliderChange = (nextPct: number) => {
    if (accountMetrics.equityNum <= 0) return;
    const targetMargin = (accountMetrics.equityNum * Math.max(0.006, nextPct)) / 100;
    const multiplier = sizeMode === 'lots' ? effectiveContractSize : 1;
    const quoteToUsd = getQuoteToUsdRate(instrument.symbol, activePrice, getInstrument);
    const nextQty =
      (targetMargin * effectiveLeverageNum) /
      Math.max(activePrice * quoteToUsd * multiplier, 0.00001);
    const formatted =
      nextQty >= 100
        ? String(Math.round(nextQty))
        : nextQty >= 10
          ? nextQty.toFixed(1)
          : nextQty >= 1
            ? nextQty.toFixed(2)
            : Math.max(0.01, nextQty).toFixed(2);
    setAmountInput(formatted);
  };

  const handleSwitchSizeMode = (nextMode: 'quantity' | 'lots') => {
    if (nextMode === sizeMode) return;
    const cur = parseFloat(amountInput);
    if (Number.isFinite(cur) && cur > 0 && effectiveContractSize > 1) {
      if (nextMode === 'lots') {
        const asLots = Math.max(0.01, Number((cur / effectiveContractSize).toFixed(4)));
        setAmountInput(String(asLots));
      } else {
        const asQty = Number((cur * effectiveContractSize).toFixed(2));
        setAmountInput(String(asQty));
      }
    }
    setSizeMode(nextMode);
  };

  const adjustQtyStep = (delta: number) => {
    const step = sizeMode === 'lots' ? 0.01 : instrument.defaultQty >= 1 ? 1 : 0.01;
    const next = Math.max(step, Number(((numericQty || step) + delta * step).toFixed(2)));
    setAmountInput(String(next));
  };

  const isFav = favorites.includes(instrument.symbol);

  const formatUnitsForToast = (rawUnits: number): string => {
    if (!Number.isFinite(rawUnits) || rawUnits <= 0) return '1';
    if (Number.isInteger(rawUnits)) return rawUnits.toLocaleString('en-US');
    return String(Number(rawUnits.toFixed(4)));
  };

  const executeOrderNow = (overrideDir?: 'buy' | 'sell') => {
    const execDir = overrideDir ?? direction;
    const execPrice = execDir === 'buy' ? instrument.ask : instrument.bid;
    const fallbackInit = getInitialQuantityForInstrument(instrument, selectedAccount);
    const qty = Math.max(
      0.01,
      numericQty ||
        (sizeMode === 'lots'
          ? Number((fallbackInit / Math.max(1, effectiveContractSize)).toFixed(4))
          : fallbackInit)
    );
    const units = sizeMode === 'lots' ? qty * effectiveContractSize : qty;
    const execMargin = computeIncrementalOrderMarginUsd({
      units,
      direction: execDir,
      price: execPrice,
      symbol: instrument.symbol,
      existingSymbolPositions: symbolPositions,
      account: selectedAccount,
      instrument,
      lookupInstrument: getInstrument,
      getEntryPrice: getPositionEntryPrice,
    });

    if (
      !limitOrderEnabled &&
      execMargin > 0 &&
      (accountMetrics.freeMarginNum <= 0 || accountMetrics.freeMarginNum < execMargin)
    ) {
      showToast("You don't have enough margin to place this order.");
      return;
    }

    const unitLbl = sizeMode === 'lots' ? 'Lot(s)' : quantityUnitLabel;
    const unitsToast = formatUnitsForToast(units);

    // Resolve TP/SL prices for the actual execution direction/price
    let tpFormatted: string | undefined;
    let slFormatted: string | undefined;
    let tpNumeric: number | undefined;
    let slNumeric: number | undefined;

    if (tpSlEnabled) {
      const refEntry =
        limitOrderEnabled && Number(triggerPriceInput.replace(/,/g, '')) > 0
          ? Number(triggerPriceInput.replace(/,/g, ''))
          : execPrice;
      const rawTp = Number(tpInput.replace(/[^0-9.]/g, ''));
      const rawSl = Number(slInput.replace(/[^0-9.]/g, ''));

      if (tpSlMode === 'price') {
        if (Number.isFinite(rawTp) && rawTp > 0) {
          tpNumeric = rawTp;
          tpFormatted = formatPrice(rawTp, instrument.decimals);
        }
        if (Number.isFinite(rawSl) && rawSl > 0) {
          slNumeric = rawSl;
          slFormatted = formatPrice(rawSl, instrument.decimals);
        }
      } else {
        const quoteToUsd = getQuoteToUsdRate(instrument.symbol, refEntry, getInstrument);
        const denom = Math.max(0.000001, units * quoteToUsd);
        const sign = execDir === 'buy' ? 1 : -1;
        if (Number.isFinite(rawTp) && rawTp > 0) {
          tpNumeric = Math.max(0.00001, refEntry + sign * (rawTp / denom));
          tpFormatted = formatPrice(tpNumeric, instrument.decimals);
        }
        if (Number.isFinite(rawSl) && rawSl > 0) {
          slNumeric = Math.max(0.00001, refEntry - sign * (rawSl / denom));
          slFormatted = formatPrice(slNumeric, instrument.decimals);
        }
      }
    }

    if (limitOrderEnabled) {
      const rawTarget = Number(triggerPriceInput.trim().replace(/,/g, '')) || execPrice;
      const targetStr = formatPrice(rawTarget, instrument.decimals);
      const orderType: 'Buy Limit' | 'Buy Stop' | 'Sell Limit' | 'Sell Stop' =
        execDir === 'buy'
          ? rawTarget < execPrice
            ? 'Buy Limit'
            : 'Buy Stop'
          : rawTarget > execPrice
            ? 'Sell Limit'
            : 'Sell Stop';

      placePendingOrder({
        symbol: instrument.symbol,
        iconKey: instrument.iconKey,
        direction: execDir,
        orderType,
        quantityFull: `${qty} ${unitLbl}`,
        units,
        triggerPrice: targetStr,
        tpPrice: tpNumeric,
        slPrice: slNumeric,
        gtc: gtcEnabled,
        expiryLabel: gtcEnabled ? 'GTC' : `${cancelDate} ${cancelTime}`,
      });

      showToast(
        `Done! You have placed a pending order to ${execDir.toUpperCase()} ${unitsToast} ${displaySym} at ${targetStr}.`
      );
      return;
    }

    placeTrade({
      symbol: instrument.symbol,
      iconKey: instrument.iconKey,
      direction: execDir,
      lots: qty,
      units,
      entryPrice: execPrice,
      tp: tpFormatted,
      sl: slFormatted,
      tpPrice: tpNumeric,
      slPrice: slNumeric,
      unitLabel: unitLbl,
    });

    showToast(
      `Done! You have ${execDir === 'buy' ? 'bought' : 'sold'} ${unitsToast} ${displaySym} at ${formatPrice(
        execPrice,
        instrument.decimals
      )}.`
    );
  };

  const handlePlaceOrder = (overrideDir?: 'buy' | 'sell') => {
    const targetDir = overrideDir ?? direction;
    if (!oneClickOrder) {
      setConfirmOrderDraft({ dir: targetDir });
      return;
    }
    executeOrderNow(targetDir);
  };

  const executeClosePositionWithToast = useCallback(
    (posId: string) => {
      const pos = positions.find((p) => p.id === posId);
      if (pos) {
        const rawInst = getInstrument(pos.symbol);
        const instForPos = applyAccountSpread(rawInst, {
          accountType: selectedAccount.accountType,
          platform: selectedAccount.platform,
        });
        const closePx = pos.direction === 'buy' ? instForPos.bid : instForPos.ask;
        const symDisp = formatDisplaySymbol(pos.symbol, selectedAccount);
        closePosition(posId);
        showToast(
          `Position Closed: ${pos.direction.toUpperCase()} ${symDisp} closed at ${formatPrice(
            closePx,
            instForPos.decimals
          )}.`
        );
      } else {
        closePosition(posId);
      }
    },
    [positions, getInstrument, selectedAccount, closePosition, showToast]
  );

  const handleChartClosePosition = useCallback(
    (posId: string) => {
      if (!oneClickOrder) {
        setConfirmClosePosId(posId);
        return;
      }
      executeClosePositionWithToast(posId);
    },
    [oneClickOrder, executeClosePositionWithToast]
  );

  const handleChartSetPositionTpSl = useCallback(
    (posId: string, patch: { tpPrice?: number | null; slPrice?: number | null }) => {
      if (!oneClickOrder) {
        setConfirmUpdatePosDraft({ posId, patch });
        return;
      }
      setPositionTpSlPrices(posId, patch);
      showToast("You've updated your position.");
    },
    [oneClickOrder, setPositionTpSlPrices, showToast]
  );

  const handleOpenPositionTpSlEditor = useCallback(
    (posId: string) => {
      const pos = positions.find((p) => p.id === posId);
      if (!pos) return;
      const posInst = getInstrument(pos.symbol);
      const hasTp = typeof pos.tpPrice === 'number' && pos.tpPrice > 0;
      const hasSl = typeof pos.slPrice === 'number' && pos.slPrice > 0;
      setEditPosTpEnabled(hasTp);
      setEditPosSlEnabled(hasSl);
      setEditPosTpInput(hasTp ? formatPrice(pos.tpPrice!, posInst.decimals) : '');
      setEditPosSlInput(hasSl ? formatPrice(pos.slPrice!, posInst.decimals) : '');
      setEditingPosTpSlId(posId);
    },
    [positions, getInstrument]
  );

  const handleChartUpdatePendingOrder = useCallback(
    (
      orderId: string,
      patch: {
        triggerPrice?: string;
        orderType?: 'Buy Limit' | 'Buy Stop' | 'Sell Limit' | 'Sell Stop';
        tpPrice?: number | null;
        slPrice?: number | null;
      }
    ) => {
      updatePendingOrder(orderId, patch);
      showToast("You've updated your pending order.");
    },
    [updatePendingOrder, showToast]
  );

  const executeCancelPendingOrderWithToast = useCallback(
    (orderId: string) => {
      const ord = pendingOrders.find((o) => o.id === orderId);
      cancelPendingOrder(orderId);
      if (ord) {
        const ordInst = getInstrument(ord.symbol);
        const ordUnits = resolvePositionUnits(
          ord.quantityFull,
          ordInst,
          selectedAccount,
          ord.units
        );
        const uStr = Number.isInteger(ordUnits)
          ? ordUnits.toLocaleString('en-US')
          : String(Number(ordUnits.toFixed(4)));
        const symDisp = formatDisplaySymbol(ord.symbol, selectedAccount);
        showToast(
          `You've cancelled your pending order to ${ord.direction.toUpperCase()} ${uStr} ${symDisp} at ${ord.triggerPrice}.`
        );
      }
    },
    [pendingOrders, cancelPendingOrder, getInstrument, selectedAccount, showToast]
  );

  const handleChartCancelPendingOrder = useCallback(
    (orderId: string) => {
      if (!oneClickOrder) {
        setConfirmCancelOrderId(orderId);
        return;
      }
      executeCancelPendingOrderWithToast(orderId);
    },
    [oneClickOrder, executeCancelPendingOrderWithToast]
  );

  const handleSideClick = (nextDir: 'buy' | 'sell') => {
    setDirection(nextDir);
    if (oneClickOrder) {
      handlePlaceOrder(nextDir);
    }
  };

  const handleQuickOverlayOrder = (side: 'buy' | 'sell') => {
    setDirection(side);
    if (!oneClickOrder) {
      setConfirmOrderDraft({ dir: side });
      return;
    }
    if (computedMargin > 0 && accountMetrics.freeMarginNum < computedMargin) {
      setRightToolPanel('order');
      setTicketCollapsed(false);
      showToast("You don't have enough margin to place this order.");
      return;
    }
    executeOrderNow(side);
  };

  const chartCallbacksRef = useRef({
    quickOrder: handleQuickOverlayOrder,
    createAlert: handleChartCreateAlertAtPrice,
    placePending: handleChartPendingOrderAtPrice,
    prefillOrder: (p: number) => handleChartPrefillOrderAtPrice(p),
  });
  chartCallbacksRef.current = {
    quickOrder: handleQuickOverlayOrder,
    createAlert: handleChartCreateAlertAtPrice,
    placePending: handleChartPendingOrderAtPrice,
    prefillOrder: (p: number) => handleChartPrefillOrderAtPrice(p),
  };

  const stableQuickOrder = useCallback(
    (side: 'buy' | 'sell') => chartCallbacksRef.current.quickOrder(side),
    []
  );
  const stableCreateAlert = useCallback(
    (p: number) => chartCallbacksRef.current.createAlert(p),
    []
  );
  const stablePlacePending = useCallback(
    (side: 'buy' | 'sell', p: number) => chartCallbacksRef.current.placePending(side, p),
    []
  );
  const stablePrefillOrder = useCallback(
    (p: number) => chartCallbacksRef.current.prefillOrder(p),
    []
  );
  const stableSelectInstrument = useCallback(
    (inst: MarketInstrument) => setSelectedSymbol(inst.symbol),
    [setSelectedSymbol]
  );
  const stableToggleEngineMenu = useCallback(
    () => setChartEngineMenuOpen((o) => !o),
    []
  );
  const handleChartIntervalChange = useCallback((nextInterval: string) => {
    if (nextInterval) {
      setActiveChartInterval(String(nextInterval));
    }
  }, []);
  const handleChartRangeChange = useCallback((nextRange: ChartRangePeriodKey | null) => {
    setActiveChartRange(nextRange);
  }, []);
  const handleOneHourBasePrice = useCallback((symbolId: string, basePrice: number) => {
    if (!symbolId || !Number.isFinite(basePrice) || basePrice <= 0) return;
    setOneHourBasePrices((prev) =>
      prev[symbolId] === basePrice ? prev : { ...prev, [symbolId]: basePrice }
    );
  }, []);
  const handleQuickOrderAtPrice = useCallback((price: number) => {
    if (!Number.isFinite(price) || price <= 0) return;
    chartCallbacksRef.current.prefillOrder(price);
  }, []);

  const toggleToolPanel = (panel: Exclude<RightToolPanelId, 'order'>) => {
    if (!ticketCollapsed && rightToolPanel === panel) {
      setRightToolPanel('order');
    } else {
      setRightToolPanel(panel);
      setTicketCollapsed(false);
    }
  };

  const handleCopyAccountId = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(selectedAccount.id).catch(() => {});
    }
    showToast(`Copied account #${selectedAccount.id}`);
  };

  return (
    <div className="flex-1 min-w-0 h-full flex flex-col bg-[#0f172a] overflow-hidden relative">
      {/* === DESKTOP TOP 65px TRADING HEADER (Exact live XM: 65px h, px-24 so Bell/Wallet/Profile center at cx = 1374.0, 1422.75, 1470.0) === */}
      <header className="hidden desktop:flex h-[65px] shrink-0 border-b border-[#253048] px-[24px] items-center justify-between bg-[#0f172a] relative z-30">
        <div className="flex items-center gap-[10px]" ref={accountPopoverRef}>
          {leftPanelCollapsed && onExpandLeftPanel && (
            <button
              type="button"
              onClick={onExpandLeftPanel}
              aria-label="Expand sidebar panel"
              className="h-[34px] px-[10px] rounded-full bg-[#192235] hover:bg-[#232f48] border border-[#253048] text-[12px] font-medium text-[#cbd5e1] flex items-center gap-[6px] cursor-pointer transition-colors"
            >
              <svg viewBox="0 0 16 16" className="w-[14px] h-[14px]" fill="none">
                <path
                  d="M6 3.5L10.5 8L6 12.5"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>Panel</span>
            </button>
          )}

          {/* Account Pill -> Borderless #1e263a capsule, h-[20px] #f79009 Demo badge, and crisp chevron */}
          <button
            type="button"
            aria-expanded={accountPopoverOpen}
            onClick={() => setAccountPopoverOpen((o) => !o)}
            className="h-[38px] rounded-full bg-[#1e263a] hover:bg-[#263048] pl-[8px] pr-[10px] flex items-center gap-[7px] transition-colors cursor-pointer"
          >
            <span
              className={`h-[20px] px-[7px] rounded-[5px] text-[12px] font-semibold leading-none inline-flex items-center ${
                selectedAccount.accountType === 'Demo'
                  ? 'bg-[#4e1d09] text-[#f79009]'
                  : 'bg-[#103727] text-[#47cd89]'
              }`}
            >
              {selectedAccount.accountType}
            </span>
            <span className="text-[14px] font-semibold leading-[20px] text-white tabular-nums">
              {accountMetrics.equity}
            </span>
            {accountMetrics.showPnlInHeader && (
              <span
                className={`text-[12px] font-semibold leading-[16px] tabular-nums ${
                  accountMetrics.pnlPositive ? 'text-[#47cd89]' : 'text-[#f97066]'
                }`}
              >
                {accountMetrics.pnlDisplay}
              </span>
            )}
            <ChevronDown16Icon
              className={`w-[15px] h-[15px] text-[#e2e8f0] transition-transform ${
                accountPopoverOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {/* Anchored Account Summary Popover (Exact live step_18_shot_2.png & step_112_shot_1.png: 356px borderless #262f43) */}
          {accountPopoverOpen &&
            (() => {
              const rawPlatform = (selectedAccount.platform || 'MT5').trim();
              const rawFullLabel = (selectedAccount.fullLabel || '').trim();
              const platformBadgeLabel = /^mt[45]\s+\S+/i.test(rawPlatform)
                ? rawPlatform
                : /^mt[45]\b/i.test(rawFullLabel)
                  ? rawFullLabel
                  : rawFullLabel
                    ? `${rawPlatform} ${rawFullLabel}`
                    : rawPlatform;

              return (
                <div
                  role="dialog"
                  aria-label="Account Summary"
                  className="absolute top-[56px] left-[24px] w-[356px] rounded-[16px] bg-[#262f43] p-[24px] shadow-2xl z-50"
                >
                  <div className="flex justify-end">
                    <button
                      type="button"
                      aria-label="Close Account Summary"
                      onClick={() => setAccountPopoverOpen(false)}
                      className="w-[24px] h-[24px] rounded-full hover:bg-white/[0.08] text-white flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                    >
                      <XClose24Icon className="w-[20px] h-[20px]" />
                    </button>
                  </div>

                  <div className="mt-[4px] flex items-center gap-[8px] flex-wrap">
                    <span
                      className={`px-[8px] py-[2px] rounded-[6px] text-[12px] leading-[16px] font-medium border bg-transparent ${
                        selectedAccount.accountType === 'Real'
                          ? 'border-[#17b26a] text-[#47cd89]'
                          : 'border-[#e68a2e] text-[#f79009]'
                      }`}
                    >
                      {selectedAccount.accountType}
                    </span>
                    <span className="px-[8px] py-[2px] rounded-[6px] text-[12px] leading-[16px] font-medium border border-[#94a3b8]/55 bg-transparent text-[#cbd5e1]">
                      {platformBadgeLabel}
                    </span>
                  </div>

                  <div className="mt-[10px] text-[16px] font-bold text-white leading-[22px]">
                    {selectedAccount.fullLabel}
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyAccountId}
                    className="mt-[6px] inline-flex items-center gap-[6px] text-[13px] leading-[18px] text-[#94a3b8] hover:text-white cursor-pointer tabular-nums transition-colors"
                  >
                    <span>#{selectedAccount.id}</span>
                    <svg viewBox="0 0 16 16" className="w-[14px] h-[14px]" fill="none">
                      <rect
                        x="5.5"
                        y="5.5"
                        width="8"
                        height="8"
                        rx="1.6"
                        stroke="currentColor"
                        strokeWidth="1.35"
                      />
                      <path
                        d="M3.5 10.5H3C2.44772 10.5 2 10.0523 2 9.5V3C2 2.44772 2.44772 2 3 2H9.5C10.0523 2 10.5 2.44772 10.5 3V3.5"
                        stroke="currentColor"
                        strokeWidth="1.35"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>

                  <div className="my-[16px] h-[1px] bg-white/[0.08]" />

                  <div className="flex flex-col gap-[8px] text-[13.5px] leading-[20px]">
                    {[
                      { label: 'Equity', value: accountMetrics.equity, tone: 'white' as const },
                      {
                        label: 'Unrealized P/L',
                        value: accountMetrics.unrealizedPnl,
                        tone:
                          !accountMetrics.showPnlInHeader || accountMetrics.unrealizedPnl === '$0.00'
                            ? ('white' as const)
                            : accountMetrics.pnlPositive
                              ? ('pos' as const)
                              : ('neg' as const),
                      },
                      { label: 'Balance', value: accountMetrics.balance, tone: 'white' as const },
                      { label: 'Margin', value: accountMetrics.marginPopover, tone: 'white' as const },
                      { label: 'Free Margin', value: accountMetrics.freeMargin, tone: 'white' as const },
                      {
                        label: 'Margin Level',
                        value: accountMetrics.marginLevel.endsWith('%')
                          ? `${accountMetrics.marginLevel.slice(0, -1)} %`
                          : accountMetrics.marginLevel,
                        tone: 'white' as const,
                      },
                      { label: 'Credit', value: accountMetrics.credit, tone: 'white' as const },
                      { label: 'Leverage', value: selectedAccount.leverage, tone: 'white' as const },
                    ].map((row) => (
                      <div key={row.label} className="flex items-center justify-between">
                        <span className="text-[#94a3b8]">{row.label}</span>
                        <span
                          className={`font-semibold tabular-nums ${
                            row.tone === 'pos'
                              ? 'text-[#47cd89]'
                              : row.tone === 'neg'
                                ? 'text-[#f97066]'
                                : 'text-white'
                          }`}
                        >
                          {row.value}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-[20px] flex flex-col gap-[10px]">
                    <button
                      type="button"
                      onClick={() => {
                        setAccountPopoverOpen(false);
                        navigate('home');
                      }}
                      className="w-full h-[42px] rounded-[10px] bg-white hover:bg-[#f1f5f9] text-[#0f172a] text-[14px] font-semibold flex items-center justify-center gap-[8px] transition-colors cursor-pointer"
                    >
                      <SlidersIcon className="w-[18px] h-[18px]" />
                      <span>Manage</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAccountPopoverOpen(false);
                        setSelectAccountModalOpen(true);
                      }}
                      className="w-full h-[42px] rounded-[10px] border border-[#64758b]/60 hover:bg-white/[0.06] bg-transparent text-white text-[14px] font-semibold flex items-center justify-center gap-[8px] transition-colors cursor-pointer"
                    >
                      <svg viewBox="0 0 18 18" className="w-[16px] h-[16px]" fill="none">
                        <path
                          d="M3.5 6.5H14.5M14.5 6.5L11.8 3.8M14.5 6.5L11.8 9.2M14.5 11.5H3.5M3.5 11.5L6.2 8.8M3.5 11.5L6.2 14.2"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <span>Switch Account</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAccountPopoverOpen(false);
                        setRightDrawer('create-account');
                      }}
                      className="mt-[2px] w-full h-[28px] text-center text-[13.5px] font-semibold text-[#2e90fa] hover:text-[#53b1fd] transition-colors cursor-pointer"
                    >
                      Create New Account
                    </button>
                  </div>
                </div>
              );
            })()}
        </div>

        {/* Right 3 Header Icons (Exact 24x24 xm-header-buttons with 24px gap & 30x30 verbatim SVGs matching live XM) */}
        <div className="flex items-center gap-[24px] text-[#94a3b8] shrink-0">
          <button
            type="button"
            id="notifications-button"
            aria-label="Notifications"
            data-has-unread-notifications={unreadCount > 0 ? 'true' : 'false'}
            onClick={() => toggleRightDrawer('notifications')}
            className="group relative w-[24px] h-[24px] p-0 rounded-[6px] bg-transparent text-[#94a3b8] hover:text-white active:text-[#94a3b8] flex items-center justify-center transition-colors cursor-pointer"
          >
            <HeaderBellIcon />
            {unreadCount > 0 && (
              <span
                data-testid="unread-notifications-dot"
                aria-hidden="true"
                className="absolute -top-[1px] -right-[1px] w-[8px] h-[8px] rounded-full bg-[#f04438] ring-2 ring-[#0f172a]"
              />
            )}
          </button>
          <button
            type="button"
            data-appcues-id="funding-button"
            aria-label="Funding"
            onClick={() => toggleRightDrawer('funding')}
            className="group relative w-[24px] h-[24px] p-0 rounded-[6px] bg-transparent text-[#94a3b8] hover:text-white active:text-[#94a3b8] flex items-center justify-center transition-colors cursor-pointer"
          >
            <HeaderWalletIcon />
          </button>
          <button
            type="button"
            aria-label="Profile"
            onClick={() => toggleRightDrawer('profile')}
            className="group relative w-[24px] h-[24px] p-0 rounded-[6px] bg-transparent text-[#94a3b8] hover:text-white active:text-[#94a3b8] flex items-center justify-center transition-colors cursor-pointer"
          >
            <HeaderProfileIcon />
          </button>
        </div>
      </header>

      {/* === MOBILE COMPACT SUB-HEADER (<1025px) === */}
      <div className="desktop:hidden h-[46px] shrink-0 border-b border-[#253048] px-[12px] flex items-center justify-between gap-[8px] bg-[#0f172a]">
        {onMobileBack ? (
          <button
            type="button"
            onClick={onMobileBack}
            className="flex items-center gap-[5px] text-[13px] font-semibold text-[#cbd5e1] hover:text-white cursor-pointer"
          >
            <svg viewBox="0 0 16 16" className="w-[15px] h-[15px]" fill="none">
              <path
                d="M10 3.5L5.5 8L10 12.5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>{mobileBackLabel ?? 'Back'}</span>
          </button>
        ) : (
          <span className="text-[14px] font-semibold text-white">{displaySym}</span>
        )}
        <button
          type="button"
          onClick={() => setSelectAccountModalOpen(true)}
          className="flex items-center gap-[6px] h-[30px] rounded-full bg-[#192134] border border-[#263149] pl-[5px] pr-[10px] cursor-pointer"
        >
          <span
            className={`px-[6px] py-[1px] rounded-[6px] text-[10px] font-semibold ${
              selectedAccount.accountType === 'Demo'
                ? 'bg-[#4e1d09] text-[#f79009]'
                : 'bg-[#103727] text-[#47cd89]'
            }`}
          >
            {selectedAccount.accountType}
          </span>
          <span className="text-[12px] font-semibold text-white tabular-nums">
            {accountMetrics.equity}
          </span>
          {accountMetrics.showPnlInHeader && (
            <span
              className={`text-[11px] font-bold tabular-nums ${
                accountMetrics.pnlPositive ? 'text-[#47cd89]' : 'text-[#f97066]'
              }`}
            >
              {accountMetrics.pnlDisplay}
            </span>
          )}
        </button>
      </div>

      {/* === MIDDLE WORKSPACE SPLIT (Chart Column + Right Order Ticket/Tool Drawer + Far-Right 48px Strip) === */}
      <div
        className={
          chartFullscreen
            ? 'fixed inset-0 z-[65] flex flex-col bg-[#0f172a] overflow-hidden'
            : 'flex-1 min-h-0 flex flex-col desktop:flex-row overflow-y-auto desktop:overflow-hidden'
        }
      >
        {/* FULLSCREEN TOP BAR (Exact live step_41_shot_4.png: XM logo | X | Symbol selector ... Search | Order Panel toggle) */}
        {chartFullscreen && (
          <div className="h-[54px] shrink-0 border-b border-[#253048] px-[16px] flex items-center justify-between bg-[#0f172a] relative z-40">
            <div className="flex items-center gap-[14px]">
              {/* Verbatim XM Brand Mark */}
              <div className="flex items-center select-none pr-[2px]">
                <XmLogoIcon className="w-[48px] h-[28px] block text-white" />
              </div>

              <div className="w-[1px] h-[22px] bg-[#253048]" />

              <button
                type="button"
                aria-label="Exit Fullscreen Chart"
                onClick={() => setChartFullscreen(false)}
                className="w-[34px] h-[34px] rounded-[8px] border border-[#334155] hover:bg-white/[0.06] text-[#e2e8f0] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <XClose24Icon className="w-[18px] h-[18px]" />
              </button>

              <div className="relative" ref={fullscreenSymMenuRef}>
                <button
                  type="button"
                  onClick={() => setFullscreenSymMenuOpen((o) => !o)}
                  className="h-[34px] min-w-[214px] px-[12px] rounded-[8px] border border-[#334155] hover:bg-white/[0.05] flex items-center justify-between gap-[10px] text-white transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-[8px] min-w-0">
                    <MarketInstrumentIcon instrument={instrument} size={18} />
                    <span className="text-[14px] font-semibold truncate">{displaySym}</span>
                  </span>
                  <ChevronDown16Icon
                    className={`w-[15px] h-[15px] text-[#cbd5e1] transition-transform ${
                      fullscreenSymMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {fullscreenSymMenuOpen && (
                  <div className="absolute left-0 top-[40px] w-[264px] max-h-[360px] overflow-y-auto xm-scroll-container rounded-[12px] bg-[#242d41] border border-white/[0.08] shadow-2xl py-[4px] z-50">
                    {instruments.slice(0, 18).map((item) => {
                      const dSym = formatDisplaySymbol(item.symbol, selectedAccount);
                      const active = item.id === instrument.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSelectedSymbol(item.symbol);
                            setFullscreenSymMenuOpen(false);
                          }}
                          className={`w-full h-[42px] px-[14px] flex items-center justify-between gap-[8px] text-left cursor-pointer ${
                            active
                              ? 'bg-[#313d56] text-white font-semibold'
                              : 'text-[#e2e8f0] hover:bg-white/[0.05]'
                          }`}
                        >
                          <span className="flex items-center gap-[9px] min-w-0">
                            <MarketInstrumentIcon instrument={item} size={20} />
                            <span className="text-[13.5px] truncate">{dSym}</span>
                          </span>
                          <span className="text-[12.5px] text-[#cbd5e1] tabular-nums">
                            {formatPrice(item.bid, item.decimals)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-[8px]">
              <button
                type="button"
                aria-label="Search Symbols"
                onClick={() => setFullscreenSearchOpen(true)}
                className="w-[34px] h-[34px] rounded-[8px] border border-[#334155] hover:bg-white/[0.06] text-[#e2e8f0] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <svg viewBox="0 0 20 20" className="w-[16px] h-[16px] block" fill="none">
                  <path
                    d="M17.5 17.5L14.5834 14.5833M16.6667 9.58333C16.6667 13.4954 13.4954 16.6667 9.58333 16.6667C5.67132 16.6667 2.5 13.4954 2.5 9.58333C2.5 5.67132 5.67132 2.5 9.58333 2.5C13.4954 2.5 16.6667 5.67132 16.6667 9.58333Z"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              <button
                type="button"
                aria-label="Toggle Order Ticket"
                onClick={() => setFullscreenTicketOpen((o) => !o)}
                className={`w-[34px] h-[34px] rounded-[8px] border border-[#334155] flex items-center justify-center transition-colors cursor-pointer ${
                  fullscreenTicketOpen
                    ? 'bg-[#313d56] text-white'
                    : 'hover:bg-white/[0.06] text-[#e2e8f0] hover:text-white'
                }`}
              >
                <svg viewBox="0 0 20 20" className="w-[16px] h-[16px] block" fill="none">
                  <rect
                    x="2.75"
                    y="3.5"
                    width="14.5"
                    height="13"
                    rx="2.2"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                  <path d="M12.25 3.8V16.2" stroke="currentColor" strokeWidth="1.6" />
                </svg>
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 min-h-0 flex flex-col desktop:flex-row overflow-y-auto desktop:overflow-hidden">
        {/* CENTER CHART COLUMN */}
        <div className="flex-1 min-w-0 min-h-[420px] desktop:min-h-0 flex flex-col overflow-hidden">
          {/* 1. Instrument Strip (Exact live XM: 57px h, #0b1729 bg, 24px px, 32px icon + 8px gap, 1 Hour / 1 Day change, 4 crisp bright white right action icons) */}
          {!chartFullscreen && (() => {
            const periodLabel = formatSymbolHeaderPeriodLabel(
              activeChartRange,
              activeChartInterval,
              routeHash
            );
            const isOneHourPeriod = periodLabel === '• 1 Hour';
            const candleHourBase = oneHourBasePrices[instrument.id];

            let periodDiff: number;
            let periodPct: number;

            if (isOneHourPeriod) {
              if (typeof candleHourBase === 'number' && candleHourBase > 0) {
                periodDiff = instrument.bid - candleHourBase;
                periodPct = (periodDiff / candleHourBase) * 100;
              } else {
                const parsedHourPct = parseFloat(
                  String(instrument.hourChangePct ?? '').replace(/[^0-9.-]/g, '')
                );
                const parsedHourAbs = parseFloat(
                  String(instrument.hourChangeAbs ?? '').replace(/,/g, '')
                );
                if (Number.isFinite(parsedHourPct) && Number.isFinite(parsedHourAbs)) {
                  const sign = instrument.hourPositive ? 1 : -1;
                  periodDiff = sign * Math.abs(parsedHourAbs);
                  periodPct = sign * Math.abs(parsedHourPct);
                } else {
                  const prevClose =
                    instrument.changePercent !== -100
                      ? instrument.bid / (1 + instrument.changePercent / 100)
                      : instrument.bid;
                  periodDiff = instrument.bid - prevClose;
                  periodPct = instrument.changePercent;
                }
              }
            } else {
              const prevDayClose =
                instrument.changePercent !== -100
                  ? instrument.bid / (1 + instrument.changePercent / 100)
                  : instrument.bid;
              periodDiff = instrument.bid - prevDayClose;
              periodPct = instrument.changePercent;
            }

            const isPeriodZero = Math.abs(periodPct) < 0.005;
            const isPeriodPos = periodPct > 0;
            const periodAbsStr = isPeriodZero
              ? formatPrice(0, instrument.decimals)
              : `${periodDiff >= 0 ? '+' : '-'}${formatPrice(Math.abs(periodDiff), instrument.decimals)}`;
            const periodPctStr = isPeriodZero
              ? '0.00%'
              : `${isPeriodPos ? '' : '-'}${Math.abs(periodPct).toFixed(2)}%`;
            const periodToneClass = isPeriodZero
              ? 'text-[#94a3b8]'
              : isPeriodPos
                ? 'text-[#28b882]'
                : 'text-[#f04438]';

            return (
          <div className="h-[57px] shrink-0 border-b border-[#253048] px-[16px] desktop:px-[24px] flex items-center justify-between gap-[10px] bg-[#0b1729]">
            <div className="flex items-center gap-[8px] min-w-0">
              <MarketInstrumentIcon instrument={instrument} size={32} />
              <div className="min-w-0 pt-[3px]">
                <div className="text-[16px] font-semibold text-white leading-[20px] truncate">
                  {displaySym}
                </div>
                <div className="flex items-center gap-[7px] text-[11px] font-medium leading-[13px] mt-[2px] whitespace-nowrap">
                  <span className={`${periodToneClass} tabular-nums`}>
                    {periodAbsStr}
                  </span>
                  <span
                    className={`inline-flex items-center gap-[4px] ${periodToneClass}`}
                  >
                    {!isPeriodZero && (
                      <svg
                        viewBox="0 0 9 9"
                        className={`w-[8.5px] h-[8.5px] shrink-0 block ${
                          isPeriodPos ? '' : 'rotate-90'
                        }`}
                        fill="none"
                      >
                        <path
                          fillRule="evenodd"
                          clipRule="evenodd"
                          d="M0.708333 1.41667C0.317132 1.41667 1.0555e-08 1.09953 1.0555e-08 0.708333C1.0555e-08 0.317132 0.317132 0 0.708333 0H7.79167C8.18287 0 8.5 0.317132 8.5 0.708333V7.79167C8.5 8.18287 8.18287 8.5 7.79167 8.5C7.40046 8.5 7.08333 8.18287 7.08333 7.79167V2.4184L1.2092 8.29253C0.932579 8.56916 0.484087 8.56916 0.207466 8.29253C-0.0691554 8.01591 -0.0691554 7.56742 0.207466 7.2908L6.0816 1.41667H0.708333Z"
                          fill="currentColor"
                        />
                      </svg>
                    )}
                    <span className="tabular-nums">{periodPctStr}</span>
                  </span>
                  <span className="text-[#94a3b8]">
                    {periodLabel}
                  </span>
                </div>
              </div>

              {/* Open Position Pill (xm-open-positions-pnl-badge: h=33.5, rounded-full, #1d273a fill, 16x16 #717bbc count badge, 16px total gap) */}
              {symbolPositions.length > 0 && (
                <button
                  type="button"
                  onClick={() => navigate('portfolio')}
                  title="View open positions in Trades"
                  className="ml-[6px] desktop:ml-[8px] h-[33.5px] rounded-full bg-[#1d273a] hover:bg-[#253149] px-[12px] py-[8px] flex items-center gap-[6px] transition-colors cursor-pointer shrink-0"
                >
                  <span className="h-[16px] min-w-[16px] px-[4.5px] rounded-[4px] bg-[#717bbc] text-white text-[11px] font-semibold flex items-center justify-center leading-none tabular-nums">
                    {symbolPositions.length}
                  </span>
                  <span
                    className={`text-[12px] font-semibold leading-[16px] tabular-nums ${
                      Math.abs(symbolPnlTotal) < 0.005
                        ? 'text-white'
                        : symbolPnlTotal > 0
                          ? 'text-[#47cd89]'
                          : 'text-[#f97066]'
                    }`}
                  >
                    {formatSignedUsd(symbolPnlTotal)}
                  </span>
                </button>
              )}
            </div>

            {/* Right 4 Verbatim Live XM Instrument Action Icons (gap-xl = 16px, crisp pure white 1.5px stroke) */}
            <div className="flex items-center gap-[16px] text-white shrink-0">
              <button
                type="button"
                aria-label="Instrument Specifications"
                title="Instrument Information"
                onClick={() => setSymbolInfoOpen(true)}
                className="w-[20px] h-[20px] rounded-full flex items-center justify-center text-white hover:opacity-80 transition-opacity cursor-pointer"
              >
                <svg viewBox="0 0 20 20" fill="none" className="w-[20px] h-[20px] block">
                  <circle cx="10" cy="10" r="8.33" stroke="currentColor" strokeWidth="1.5" />
                  <circle cx="10" cy="6.5" r="0.85" fill="currentColor" />
                  <path
                    d="M10 9.5V13.8"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </button>

              <button
                type="button"
                aria-label="Create Price Alert"
                title="Price Alert"
                onClick={() => setPriceAlertOpen(true)}
                className="w-[20px] h-[20px] rounded-full flex items-center justify-center text-white hover:opacity-80 transition-opacity cursor-pointer"
              >
                <svg viewBox="0 0 20 20" fill="none" className="w-[20px] h-[20px] block">
                  <path
                    d="M4.5 2.5L2.1 4.9M15.5 2.5L17.9 4.9M5.2 16.2L3.9 17.5M14.8 16.2L16.1 17.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                  <circle cx="10" cy="10.8" r="6.5" stroke="currentColor" strokeWidth="1.5" />
                  <path
                    d="M10.55 8.2c0-.25-.25-.45-.55-.45s-.55.2-.55.45v.23c-.92 0-1.67.62-1.67 1.38 0 .76.75 1.38 1.67 1.38h1.1c.31 0 .56.21.56.46 0 .25-.25.46-.56.46H9.35a.5.5 0 0 1-.43-.21c-.14-.22-.48-.31-.75-.19-.27.12-.38.39-.23.62.26.41.8.7 1.41.7h.1v.23c0 .25.25.45.55.45s.55-.2.55-.45v-.23c.92 0 1.67-.62 1.67-1.38 0-.76-.75-1.38-1.67-1.38H9.45c-.31 0-.56-.21-.56-.46 0-.25.25-.46.56-.46h1.18c.18 0 .35.09.43.21.14.22.48.31.75.19.27-.12.38-.39.23-.62-.26-.41-.8-.7-1.41-.7h-.08V8.2Z"
                    fill="currentColor"
                  />
                </svg>
              </button>

              <button
                type="button"
                aria-label={isFav ? 'Remove from Watchlist' : 'Add to Watchlist'}
                title={isFav ? 'In Watchlist' : 'Add to Watchlist'}
                onClick={() => {
                  toggleFavorite(instrument.symbol);
                  showToast(
                    isFav
                      ? `Removed ${displaySym} from My Watchlist`
                      : `Added ${displaySym} to My Watchlist`
                  );
                }}
                className={`w-[20px] h-[20px] rounded-full flex items-center justify-center transition-opacity cursor-pointer ${
                  isFav ? 'text-[#45cb76]' : 'text-white hover:opacity-80'
                }`}
              >
                {isFav ? (
                  <svg viewBox="0 0 20 20" fill="none" className="w-[20px] h-[20px] block">
                    <circle cx="10" cy="10" r="8.33" stroke="currentColor" strokeWidth="1.5" />
                    <path
                      d="M6.8 10.2L9 12.4L13.5 7.8"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  <svg viewBox="0 0 20 20" fill="none" className="w-[20px] h-[20px] block">
                    <circle cx="10" cy="10" r="8.33" stroke="currentColor" strokeWidth="1.5" />
                    <path
                      d="M10 6.67V13.33M6.67 10H13.33"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
              </button>

              <div className="hidden desktop:block w-[1px] h-[16px] bg-[#253048]" />

              <button
                type="button"
                aria-label="Toggle Fullscreen Chart"
                title="Fullscreen Chart"
                onClick={() => {
                  setChartFullscreen(true);
                  setFullscreenTicketOpen(false);
                }}
                className="hidden desktop:flex w-[20px] h-[20px] rounded-full items-center justify-center text-white hover:opacity-80 transition-opacity cursor-pointer"
              >
                <svg viewBox="0 0 20 20" fill="none" className="w-[20px] h-[20px] block">
                  <path
                    d="M6.6 2.75H4.25C3.42 2.75 2.75 3.42 2.75 4.25V6.6M13.4 2.75H15.75C16.58 2.75 17.25 3.42 17.25 4.25V6.6M2.75 13.4V15.75C2.75 16.58 3.42 17.25 4.25 17.25H6.6M17.25 13.4V15.75C17.25 16.58 16.58 17.25 15.75 17.25H13.4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          </div>
            );
          })()}

          {/* 2. Seamless #0f172a Live Multi-Chart TradingView Charting Library Terminal */}
          <div
            ref={chartEngineMenuRef}
            className="flex-1 min-h-[360px] desktop:min-h-0 relative overflow-hidden bg-[#0f172a]"
          >
            {chartEngineMenuOpen && (
              <div
                role="menu"
                aria-label="Chart Engine Options"
                className="absolute left-[62px] bottom-[72px] w-[268px] rounded-[12px] bg-[#1e273c] border border-white/[0.1] shadow-2xl p-[6px] z-50 text-left"
              >
                {(
                  [
                    {
                      id: 'xm-custom' as ChartEngineMode,
                      title: 'XM Chart (1:1 Custom)',
                      desc: 'Live XM spreads, 17 candle styles & Entry/TP/SL lines',
                    },
                    {
                      id: 'tv-live' as ChartEngineMode,
                      title: 'TradingView Live (tv.js)',
                      desc: 'Official hosted TradingView terminal & 100+ indicators',
                    },
                    {
                      id: 'tv-sdk' as ChartEngineMode,
                      title: 'Charting Library SDK',
                      desc: 'Self-hosted public/charting_library/ + XM Datafeed',
                    },
                  ] as const
                ).map((opt) => {
                  const active = chartEngineMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={active}
                      onClick={() => handleSelectChartEngine(opt.id)}
                      className={`w-full px-[10px] py-[8px] rounded-[8px] flex items-start justify-between gap-[8px] text-left transition-colors cursor-pointer ${
                        active ? 'bg-[#2a3754] text-white' : 'hover:bg-white/[0.06] text-[#cbd5e1]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-semibold leading-[16px]">
                          {opt.title}
                        </div>
                        <div className="text-[11px] text-[#94a3b8] leading-[15px] mt-[2px]">
                          {opt.desc}
                        </div>
                      </div>
                      {active && (
                        <span className="text-[#47cd89] text-[12px] font-bold shrink-0 mt-[1px]">
                          ✓
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {chartEngineMode === 'xm-custom' ? (
              <TradingViewRealChart
                instrument={instrument}
                showQuickOverlay={
                  !instrument.marketClosed &&
                  (chartFullscreen
                    ? !fullscreenTicketOpen
                    : ticketCollapsed || rightToolPanel !== 'order')
                }
                onQuickOrder={stableQuickOrder}
                positionOverlay={positionOverlay}
                extraPriceLines={chartExtraPriceLines}
                symbolPositions={symbolPositions}
                symbolPendingOrders={symbolPendingOrders}
                symbolPriceAlerts={symbolPriceAlerts}
                orderQtyLabel={`${formatAmountWithCommas(amountInput || '0.01')} ${
                  sizeMode === 'lots' ? 'Lot(s)' : quantityUnitLabel
                }`}
                onSelectInstrument={stableSelectInstrument}
                onCreateAlertAtPrice={stableCreateAlert}
                onPlacePendingAtPrice={stablePlacePending}
                onPrefillOrderAtPrice={stablePrefillOrder}
                onSetPositionTpSl={handleChartSetPositionTpSl}
                onReversePosition={reversePosition}
                onClosePosition={handleChartClosePosition}
                onUpdatePendingOrder={handleChartUpdatePendingOrder}
                onCancelPendingOrder={handleChartCancelPendingOrder}
                onUpdatePriceAlert={updatePriceAlert}
                onRemovePriceAlert={removePriceAlert}
                onOpenChartEngineMenu={stableToggleEngineMenu}
                onToast={showToast}
              />
            ) : (
              <TradingViewNativeHost
                mode={chartEngineMode}
                instrument={instrument}
                showQuickOverlay={
                  !instrument.marketClosed &&
                  (chartFullscreen
                    ? !fullscreenTicketOpen
                    : ticketCollapsed || rightToolPanel !== 'order')
                }
                onQuickOrder={stableQuickOrder}
                positionOverlay={positionOverlay}
                extraPriceLines={chartExtraPriceLines}
                symbolPositions={symbolPositions}
                symbolPendingOrders={symbolPendingOrders}
                symbolPriceAlerts={symbolPriceAlerts}
                onSelectInstrument={stableSelectInstrument}
                onSetPositionTpSl={handleChartSetPositionTpSl}
                onEditPositionTpSl={handleOpenPositionTpSlEditor}
                onReversePosition={reversePosition}
                onClosePosition={handleChartClosePosition}
                lineSyncRevision={lineSyncRevision}
                onUpdatePendingOrder={handleChartUpdatePendingOrder}
                onCancelPendingOrder={handleChartCancelPendingOrder}
                onUpdatePriceAlert={updatePriceAlert}
                onRemovePriceAlert={removePriceAlert}
                onSwitchMode={handleSelectChartEngine}
                onToast={showToast}
                onIntervalChange={handleChartIntervalChange}
                onRangeChange={handleChartRangeChange}
                onOneHourBasePrice={handleOneHourBasePrice}
                onQuickOrderAtPrice={handleQuickOrderAtPrice}
              />
            )}
          </div>
        </div>

        {/* === MOBILE TOOL-PANEL SWITCHER BAR (<1025px) === */}
        {!chartFullscreen && (
        <div className="desktop:hidden shrink-0 border-t border-[#253048] bg-[#0f172a] px-[10px] py-[8px] flex items-center justify-between gap-[4px] overflow-x-auto no-scrollbar">
          {MOBILE_TOOL_TABS.map((tab) => {
            const active = !ticketCollapsed && rightToolPanel === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setRightToolPanel(tab.id);
                  setTicketCollapsed(false);
                }}
                className={`h-[28px] px-[9px] rounded-full text-[11.5px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-[#0f172a]'
                    : 'bg-[#1a2338] text-[#94a3b8] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
        )}

        {/* === RIGHT ORDER TICKET (256px w including 1px left border, Exact Top-Aligned Market Closed Card) === */}
        {((!chartFullscreen && !ticketCollapsed && rightToolPanel === 'order') ||
          (chartFullscreen && fullscreenTicketOpen)) &&
          instrument.marketClosed && (
          <aside className="relative w-full desktop:w-[256px] shrink-0 border-t desktop:border-t-0 desktop:border-l border-[#253048] bg-[#0f172a] flex flex-col px-[16px] py-[16px] desktop:h-full overflow-hidden">
            <div className="rounded-[16px] bg-[#182135] p-[16px] text-left">
              <div className="text-[13px] leading-[19px] text-[#cbd5e1]">
                Closed until{' '}
                <strong className="font-semibold text-white">
                  {instrument.closedUntil ?? 'Dec 28, 04:32'}
                </strong>
              </div>
              <div className="mt-[12px] rounded-[12px] border border-white/[0.08] bg-[#0f172a]/55 px-[14px] py-[11px]">
                <div className="flex items-center gap-[7px] text-[12px] text-[#94a3b8]">
                  <span className="w-[6px] h-[6px] rounded-full bg-[#f04438] shrink-0" />
                  <span>Opens in:</span>
                </div>
                <div className="mt-[4px] text-[14px] font-semibold text-white">
                  {instrument.opensIn ?? '7h 14m'}
                </div>
              </div>
            </div>
          </aside>
        )}

        {/* === RIGHT ORDER TICKET (256px w including 1px left border, 208px inner, exact live XM #0f172a box palette & borders) === */}
        {((!chartFullscreen && !ticketCollapsed && rightToolPanel === 'order') ||
          (chartFullscreen && fullscreenTicketOpen)) &&
          !instrument.marketClosed && (
          <aside className="relative w-full desktop:w-[256px] shrink-0 border-t desktop:border-t-0 desktop:border-l border-[#253048] bg-[#0f172a] flex flex-col desktop:h-full overflow-hidden">
            <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar pl-[24px] pr-[23px] py-[16px] flex flex-col gap-[16px]">
              {/* One Click Order Row */}
              <div className="relative">
                <div className="h-[20px] flex items-center justify-between">
                  <span className="text-[12px] font-semibold leading-[16px] text-white">
                    One Click Order
                  </span>
                  <MiniSwitch
                    checked={oneClickOrder || oneClickConfirmOpen}
                    onChange={(next) => {
                      if (next && !oneClickOrder) {
                        setOneClickConfirmOpen(true);
                      } else {
                        setOneClickOrder(false);
                        setOneClickConfirmOpen(false);
                      }
                    }}
                    ariaLabel="One Click Order"
                    offBgClass="bg-[#394153]"
                    className="-mr-[1px]"
                  />
                </div>
              </div>

              {/* Split SELL / Spread / BUY Selector (Exact 208x52, two 97x42 rounded-[8px] px-[8px] py-[6px] buttons, 10px labels, 12px font-semibold tabular-nums prices) */}
              <div className="relative h-[52px] p-[4px] rounded-[12px] border border-[#29334a] bg-[#0f172a] flex items-center gap-[4px]">
                <button
                  type="button"
                  onClick={() => handleSideClick('sell')}
                  style={
                    direction === 'sell'
                      ? {
                          background:
                            'linear-gradient(180deg, #c52d41 0%, #c4345a 100%)',
                        }
                      : undefined
                  }
                  className={`flex-1 h-[42px] px-[8px] py-[6px] rounded-[8px] flex flex-col justify-center items-start transition-colors cursor-pointer ${
                    direction === 'sell'
                      ? 'text-white'
                      : 'bg-transparent hover:bg-white/[0.04] text-[#94a3b8]'
                  }`}
                >
                  <span className="text-[10px] font-medium uppercase leading-[14px]">
                    SELL
                  </span>
                  <span
                    className={`text-[12px] font-semibold -mt-[2px] leading-[16px] tabular-nums ${
                      direction === 'sell' ? 'text-white' : 'text-[#94a3b8]'
                    }`}
                  >
                    {formatPrice(instrument.bid, instrument.decimals)}
                  </span>
                </button>

                {/* Floating Center Spread Pill (app-spread-badge: h=20, min-w=28, px=5, rounded-6px squircle, #cbd5e1, 11px bold tabular-nums) */}
                <span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 min-w-[28px] px-[5px] h-[20px] rounded-[6px] bg-[#cbd5e1] text-[#0f172a] text-[11px] font-bold tabular-nums flex items-center justify-center shadow-sm leading-none">
                  {formatTicketSpreadBadge(instrument)}
                </span>

                <button
                  type="button"
                  onClick={() => handleSideClick('buy')}
                  style={
                    direction === 'buy'
                      ? {
                          background:
                            'linear-gradient(180deg, #35b897 0%, #41c480 100%)',
                        }
                      : undefined
                  }
                  className={`flex-1 h-[42px] px-[8px] py-[6px] rounded-[8px] flex flex-col justify-center items-end transition-colors cursor-pointer ${
                    direction === 'buy'
                      ? 'text-white'
                      : 'bg-transparent hover:bg-white/[0.04] text-[#94a3b8]'
                  }`}
                >
                  <span className="text-[10px] font-medium uppercase leading-[14px]">
                    BUY
                  </span>
                  <span
                    className={`text-[12px] font-semibold -mt-[2px] leading-[16px] tabular-nums ${
                      direction === 'buy' ? 'text-white' : 'text-[#94a3b8]'
                    }`}
                  >
                    {formatPrice(instrument.ask, instrument.decimals)}
                  </span>
                </button>
              </div>

              {/* Paired Group: Quantity/Lots + Amount + Margin */}
              <div className="flex flex-col gap-[8px]">
                {/* Quantity / Lots Segmented Tabs (Subtle inset track, no inner moat, #2d374e active fill) */}
                <div className="h-[30px] p-0 rounded-[10px] bg-[#0f172a] border border-[#232e45] grid grid-cols-2 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => handleSwitchSizeMode('quantity')}
                    className={`h-full rounded-[9px] text-[12.5px] leading-[16px] font-medium transition-colors cursor-pointer ${
                      sizeMode === 'quantity'
                        ? 'bg-[#2d374e] text-white'
                        : 'bg-transparent text-[#cbd5e1] hover:text-white'
                    }`}
                  >
                    Quantity
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchSizeMode('lots')}
                    className={`h-full rounded-[9px] text-[12.5px] leading-[16px] font-medium transition-colors cursor-pointer ${
                      sizeMode === 'lots'
                        ? 'bg-[#2d374e] text-white'
                        : 'bg-transparent text-[#cbd5e1] hover:text-white'
                    }`}
                  >
                    Lots
                  </button>
                </div>

                {/* Unified Amount Input Box (Exact 56px h, #192236 card surface + #3b475e border) */}
                <label className="h-[56px] rounded-[12px] border border-[#3b475e] focus-within:border-[#2e90fa] bg-[#192236] px-[16px] flex flex-col justify-center cursor-text transition-colors">
                  <span className="text-[11.5px] text-[#94a3b8] leading-[15px]">Amount</span>
                  <div className="flex items-baseline mt-[2px] min-w-0">
                    <span className="inline-grid items-baseline shrink-0">
                      <span
                        aria-hidden="true"
                        className="col-start-1 row-start-1 invisible whitespace-pre text-[16px] font-medium leading-[22px]"
                      >
                        {formatAmountWithCommas(amountInput) || '0'}
                      </span>
                      <input
                        type="text"
                        size={1}
                        inputMode="decimal"
                        aria-label="Order Amount"
                        value={formatAmountWithCommas(amountInput)}
                        onChange={(e) => setAmountInput(e.target.value.replace(/,/g, ''))}
                        className="col-start-1 row-start-1 w-0 min-w-full bg-transparent border-0 outline-none text-[16px] font-medium leading-[22px] text-white p-0"
                      />
                    </span>
                    <span className="ml-[5px] text-[16px] font-medium leading-[22px] text-white select-none truncate">
                      {sizeMode === 'lots' ? 'Lot(s)' : quantityUnitLabel}
                    </span>
                  </div>
                </label>

                {/* Insufficient Margin Warning OR Required Margin Bar */}
                {insufficientMargin ? (
                  <div className="text-[12px] leading-[17px] text-[#f04438] font-medium pt-[2px]">
                    You don&apos;t have enough margin to place this order.
                  </div>
                ) : (
                  <div className="flex flex-col gap-[8px] pt-[2px]">
                    <div className="text-[12px] font-medium leading-[16px] text-[#94a3b8]">
                      Required Margin {formatUsd(computedMargin)}
                    </div>
                    <div className="flex items-center gap-[10px]">
                      <div className="relative flex-1 h-[8px] rounded-full bg-[#475569] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#1570ef] transition-all duration-150"
                          style={{ width: `${sliderValue}%` }}
                        />
                        <input
                          type="range"
                          min="0"
                          max="100"
                          step="0.01"
                          aria-label="Margin Percentage"
                          value={sliderValue}
                          onChange={(e) => handleSliderChange(parseFloat(e.target.value))}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                      </div>
                      <span className="text-[14px] font-medium leading-[20px] text-white shrink-0">
                        {computedMargin <= 0 || accountMetrics.equityNum <= 0
                          ? '0%'
                          : marginPercent < 10
                            ? `${marginPercent.toFixed(2)}%`
                            : `${marginPercent.toFixed(1)}%`}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Paired Borderless Toggle Cards (8px gap, clean #1e263a filled rounded cards, exact 48px collapsed) */}
              <div className="flex flex-col gap-[8px]">
                {/* Toggle Card 1: Buy/Sell When Price is */}
                <div className="min-h-[48px] rounded-[12px] bg-[#1e263a] px-[16px] py-[14px] flex flex-col justify-center gap-[10px]">
                  <div className="flex items-center justify-between gap-[6px]">
                    <span className="text-[12.5px] font-semibold leading-[16px] text-white">
                      {direction === 'buy' ? 'Buy' : 'Sell'} When Price is
                    </span>
                    <MiniSwitch
                      checked={limitOrderEnabled}
                      onChange={setLimitOrderEnabled}
                      ariaLabel="Pending order trigger price"
                    />
                  </div>
                  {limitOrderEnabled && (
                    <>
                      <div className="h-[56px] rounded-[12px] border border-[#334155] focus-within:border-[#2e90fa] bg-[#192236] px-[14px] flex flex-col justify-center">
                        <div className="text-[11px] text-[#94a3b8] leading-[14px]">Price</div>
                        <input
                          type="text"
                          aria-label="Trigger Price"
                          value={triggerPriceInput}
                          onChange={(e) => {
                            setTriggerEdited(true);
                            setTriggerPriceInput(e.target.value);
                          }}
                          className="w-full bg-transparent border-0 outline-none text-[15px] font-medium text-white mt-[2px] tabular-nums"
                        />
                      </div>

                      <div className="text-[12px] text-[#94a3b8]">
                        Current {direction === 'buy' ? 'Buy' : 'Sell'} Price:{' '}
                        <span className="text-[#94a3b8] tabular-nums">
                          {formatPrice(activePrice, instrument.decimals)}
                        </span>
                      </div>
                    </>
                  )}
                </div>

                {/* Separate Card: Good Until Cancelled */}
                {limitOrderEnabled && (
                  <div className="min-h-[48px] rounded-[12px] bg-[#1e263a] px-[16px] py-[14px] flex flex-col justify-center gap-[10px]">
                    <div className="flex items-center justify-between">
                      <span className="text-[12.5px] font-semibold leading-[16px] text-white">
                        Good Until Cancelled
                      </span>
                      <MiniSwitch
                        checked={gtcEnabled}
                        onChange={setGtcEnabled}
                        ariaLabel="Good Until Cancelled"
                      />
                    </div>

                    {!gtcEnabled && (
                      <div className="flex flex-col gap-[8px]">
                        <div className="h-[52px] rounded-[12px] border border-[#334155] focus-within:border-[#2e90fa] bg-[#192236] px-[14px] flex flex-col justify-center">
                          <div className="text-[10.5px] text-[#94a3b8] leading-[14px]">
                            Cancellation Date
                          </div>
                          <input
                            type="text"
                            aria-label="Cancellation Date"
                            value={cancelDate}
                            onChange={(e) => setCancelDate(e.target.value)}
                            className="w-full bg-transparent border-0 outline-none text-[14px] font-medium text-white mt-[1px]"
                          />
                        </div>
                        <div className="h-[52px] rounded-[12px] border border-[#334155] focus-within:border-[#2e90fa] bg-[#192236] px-[14px] flex flex-col justify-center">
                          <div className="text-[10.5px] text-[#94a3b8] leading-[14px]">Time</div>
                          <input
                            type="text"
                            aria-label="Cancellation Time"
                            value={cancelTime}
                            onChange={(e) => setCancelTime(e.target.value)}
                            className="w-full bg-transparent border-0 outline-none text-[14px] font-medium text-white mt-[1px]"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Toggle Card 2: TP/SL */}
                <div className="min-h-[48px] rounded-[12px] bg-[#1e263a] px-[16px] py-[14px] flex flex-col justify-center gap-[10px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[12.5px] font-semibold leading-[16px] text-white">
                      TP/SL
                    </span>
                    <MiniSwitch
                      checked={tpSlEnabled}
                      onChange={setTpSlEnabled}
                      ariaLabel="Enable Take Profit and Stop Loss"
                    />
                  </div>
                  {tpSlEnabled && (
                    <>
                      <div className="h-[32px] rounded-[8px] border border-[#232e44] bg-[#0f172a] p-[2px] grid grid-cols-2">
                        <button
                          type="button"
                          onClick={() => setTpSlMode('price')}
                          className={`h-full rounded-[6px] text-[12px] transition-colors cursor-pointer ${
                            tpSlMode === 'price'
                              ? 'bg-[#323d52] text-white font-medium'
                              : 'text-[#cbd5e1] hover:text-white font-medium'
                          }`}
                        >
                          Price
                        </button>
                        <button
                          type="button"
                          onClick={() => setTpSlMode('amount')}
                          className={`h-full rounded-[6px] text-[12px] transition-colors cursor-pointer ${
                            tpSlMode === 'amount'
                              ? 'bg-[#323d52] text-white font-medium'
                              : 'text-[#cbd5e1] hover:text-white font-medium'
                          }`}
                        >
                          Amount
                        </button>
                      </div>

                      <p className="text-[11.5px] leading-[16px] text-[#94a3b8] m-0">
                        Final amounts may differ from the input values.
                      </p>

                      <div className="flex flex-col gap-[8px]">
                        <div>
                          <input
                            type="text"
                            value={tpInput}
                            onChange={(e) => setTpInput(e.target.value)}
                            placeholder={
                              tpSlMode === 'price' ? 'Take Profit Level' : 'Take Profit Amount ($)'
                            }
                            aria-label="Take Profit Level"
                            className="w-full h-[54px] rounded-[12px] bg-[#192236] border border-[#334155] focus:border-[#17b26a] px-[14px] text-[13.5px] text-white placeholder-[#94a3b8] outline-none"
                          />
                          {resolvedTpSlPrices.tpPrice && orderContractUnits > 0 && (
                            <div className="mt-[4px] px-[2px] flex items-center justify-between text-[11px] text-[#94a3b8]">
                              <span>Est. Profit</span>
                              <span className="text-[#47cd89] font-semibold">
                                {formatSignedUsd(
                                  computePositionPnlUsd({
                                    entryPrice:
                                      limitOrderEnabled &&
                                      Number(triggerPriceInput.replace(/,/g, '')) > 0
                                        ? Number(triggerPriceInput.replace(/,/g, ''))
                                        : activePrice,
                                    exitPrice: resolvedTpSlPrices.tpPrice,
                                    direction,
                                    units: orderContractUnits,
                                    symbol: instrument.symbol,
                                    lookupInstrument: getInstrument,
                                  })
                                )}
                              </span>
                            </div>
                          )}
                        </div>

                        <div>
                          <input
                            type="text"
                            value={slInput}
                            onChange={(e) => setSlInput(e.target.value)}
                            placeholder={
                              tpSlMode === 'price' ? 'Stop Loss Level' : 'Stop Loss Amount ($)'
                            }
                            aria-label="Stop Loss Level"
                            className="w-full h-[54px] rounded-[12px] bg-[#192236] border border-[#334155] focus:border-[#f04438] px-[14px] text-[13.5px] text-white placeholder-[#94a3b8] outline-none"
                          />
                          {resolvedTpSlPrices.slPrice && orderContractUnits > 0 && (
                            <div className="mt-[4px] px-[2px] flex items-center justify-between text-[11px] text-[#94a3b8]">
                              <span>Est. Loss</span>
                              <span className="text-[#f97066] font-semibold">
                                {formatSignedUsd(
                                  computePositionPnlUsd({
                                    entryPrice:
                                      limitOrderEnabled &&
                                      Number(triggerPriceInput.replace(/,/g, '')) > 0
                                        ? Number(triggerPriceInput.replace(/,/g, ''))
                                        : activePrice,
                                    exitPrice: resolvedTpSlPrices.slPrice,
                                    direction,
                                    units: orderContractUnits,
                                    symbol: instrument.symbol,
                                    lookupInstrument: getInstrument,
                                  })
                                )}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Place Order CTA (Exact 208x60, #35b897->#41c480 active green, #c52d41->#c4345a active sell, #1c4d49 disabled green) */}
              <div>
                <button
                  type="button"
                  disabled={insufficientMargin}
                  onClick={() => handlePlaceOrder()}
                  style={
                    !insufficientMargin
                      ? {
                          background:
                            direction === 'buy'
                              ? 'linear-gradient(180deg, #35b897 0%, #41c480 100%)'
                              : 'linear-gradient(180deg, #c52d41 0%, #c4345a 100%)',
                        }
                      : undefined
                  }
                  className={`w-full h-[60px] rounded-[12px] px-[16px] py-[10px] flex items-center justify-between transition-all shadow-sm ${
                    insufficientMargin
                      ? direction === 'buy'
                        ? 'bg-[#1c4d49] text-[#6d9490] cursor-not-allowed'
                        : 'bg-[#4f262a] text-white/35 cursor-not-allowed'
                      : 'text-white cursor-pointer hover:brightness-105 active:scale-[0.99]'
                  }`}
                >
                  <div className="flex flex-col items-start">
                    <span
                      className={`text-[12px] font-medium leading-[16px] ${
                        insufficientMargin
                          ? direction === 'buy'
                            ? 'text-[#6d9490]'
                            : 'text-white/35'
                          : 'text-white/95'
                      }`}
                    >
                      Place Order at
                    </span>
                    <span
                      className={`text-[16px] font-semibold leading-[22px] tabular-nums ${
                        insufficientMargin
                          ? direction === 'buy'
                            ? 'text-[#739c98]'
                            : 'text-white/40'
                          : 'text-white'
                      }`}
                    >
                      {limitOrderEnabled && triggerPriceInput.trim()
                        ? triggerPriceInput.trim()
                        : formatPrice(activePrice, instrument.decimals)}
                    </span>
                  </div>
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    className={`w-[16px] h-[16px] shrink-0 block ${
                      direction === 'sell' ? 'rotate-90' : ''
                    }`}
                  >
                    <path
                      d="M3.5 12.5L12.5 3.5M12.5 3.5H5.75M12.5 3.5V10.25"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </aside>
        )}

        {/* === RIGHT TOOL DRAWER (375px, exact #0f172a --background-0-alt & #253048 --borders-200) === */}
        {!chartFullscreen && !ticketCollapsed && rightToolPanel !== 'order' && (
          <aside className="xm-right-tool-drawer w-full desktop:w-[375px] shrink-0 border-t desktop:border-t-0 desktop:border-l border-[#253048] bg-[#0f172a] overflow-hidden">
            {rightToolPanel === 'ask-ai' && (
              <AskAiPanel
                instrument={instrument}
                onClose={() => setRightToolPanel('order')}
                onVerifyAccount={() => setRightDrawer('profile')}
              />
            )}
            {rightToolPanel === 'trade-ideas' && (
              <TradeIdeasPanel
                instrument={instrument}
                renderIcon={(inst, size) => <MarketInstrumentIcon instrument={inst} size={size} />}
                onClose={() => setRightToolPanel('order')}
                onSelectIdea={(text) => showToast(text)}
                activePlottedId={plottedSignalId}
                onPlotSignalLevels={(sigId, lines) => {
                  setPlottedSignalId(sigId);
                  setPlottedSignalLines(lines);
                  showToast(
                    sigId
                      ? `Plotted ${displaySym} Trade Idea levels on chart`
                      : `Cleared Trade Idea levels from chart`
                  );
                }}
                onApplyToTicket={({ direction: dir, tp, sl }) => {
                  setDirection(dir);
                  setTpSlEnabled(true);
                  setTpSlMode('price');
                  setTpInput(tp);
                  setSlInput(sl);
                  setRightToolPanel('order');
                  setTicketCollapsed(false);
                  showToast(
                    `Copied ${dir.toUpperCase()} Trade Idea (TP ${tp} / SL ${sl}) to Order Ticket`
                  );
                }}
              />
            )}
            {rightToolPanel === 'insights' && (
              <InsightsPanel
                instrument={instrument}
                onClose={() => setRightToolPanel('order')}
                plottedSrIds={plottedSrLines.map((l) => l.id)}
                onToggleSrLine={(line) => {
                  setPlottedSrLines((prev) => {
                    const exists = prev.some((l) => l.id === line.id);
                    showToast(
                      exists
                        ? `Removed ${line.label} from chart`
                        : `Plotted ${line.label} on chart`
                    );
                    return exists ? prev.filter((l) => l.id !== line.id) : [...prev, line];
                  });
                }}
              />
            )}
            {rightToolPanel === 'events' && (
              <UpcomingEventsPanel
                instrument={instrument}
                onClose={() => setRightToolPanel('order')}
                onOpenPriceAlert={() => setPriceAlertOpen(true)}
              />
            )}
            {rightToolPanel === 'news-analysis' && (
              <NewsAnalysisPanel
                instrument={instrument}
                onClose={() => setRightToolPanel('order')}
                onSelectSymbol={(sym) => {
                  setSelectedSymbol(sym);
                  showToast(`Switched chart to ${sym}`);
                }}
              />
            )}
          </aside>
        )}

        {/* === FAR-RIGHT 48px TOOL STRIP (48px border-box including 1px left border, matching live XM x=1458..1506) === */}
        {!chartFullscreen && (
        <div className="hidden desktop:flex w-[48px] shrink-0 border-l border-[#253048] bg-[#0f172a] flex-col items-center text-[#94a3b8] relative z-30">
          {[
            {
              id: 'order',
              label: ticketCollapsed ? 'Open Order Panel' : 'Trade',
              isActive: !ticketCollapsed && rightToolPanel === 'order',
              onClick: () => {
                if (!ticketCollapsed && rightToolPanel !== 'order') {
                  setRightToolPanel('order');
                } else {
                  setTicketCollapsed((c) => !c);
                }
              },
              icon: <StripTradeIcon />,
            },
            {
              id: 'ask-ai',
              label: 'Ask AI',
              isActive: !ticketCollapsed && rightToolPanel === 'ask-ai',
              isAi: true,
              onClick: () => toggleToolPanel('ask-ai'),
              icon: <StripAskAiIcon active={!ticketCollapsed && rightToolPanel === 'ask-ai'} />,
            },
            {
              id: 'trade-ideas',
              label: 'Trade Ideas',
              isActive: !ticketCollapsed && rightToolPanel === 'trade-ideas',
              onClick: () => toggleToolPanel('trade-ideas'),
              icon: <StripTradeIdeasIcon />,
            },
            {
              id: 'insights',
              label: 'Insights',
              isActive: !ticketCollapsed && rightToolPanel === 'insights',
              onClick: () => toggleToolPanel('insights'),
              icon: <StripInsightsIcon />,
            },
            {
              id: 'events',
              label: 'Upcoming Events',
              isActive: !ticketCollapsed && rightToolPanel === 'events',
              onClick: () => toggleToolPanel('events'),
              icon: <StripUpcomingEventsIcon />,
            },
            {
              id: 'news-analysis',
              label: 'News & Analysis',
              isActive: !ticketCollapsed && rightToolPanel === 'news-analysis',
              onClick: () => toggleToolPanel('news-analysis'),
              icon: <StripNewsAnalysisIcon />,
            },
          ].map((tool) => (
            <div
              key={tool.id}
              className="relative w-full h-[48px] flex items-center justify-center"
              onMouseEnter={() => setHoveredStripTool(tool.id)}
              onMouseLeave={() => setHoveredStripTool((curr) => (curr === tool.id ? null : curr))}
            >
              <button
                type="button"
                aria-label={tool.label}
                onClick={tool.onClick}
                className="w-full h-full flex items-center justify-center hover:text-white transition-colors cursor-pointer"
              >
                <span
                  style={
                    tool.isAi && tool.isActive
                      ? {
                          background:
                            'linear-gradient(135deg, #a855f7 0%, #6366f1 55%, #38bdf8 100%)',
                        }
                      : undefined
                  }
                  className={`w-[32px] h-[32px] flex items-center justify-center transition-all ${
                    tool.isAi && tool.isActive
                      ? 'rounded-[8px] text-white shadow-lg'
                      : tool.isActive
                        ? 'rounded-[8px] bg-[#1e263a] text-white'
                        : 'rounded-[8px] hover:bg-[#1e263a] hover:text-white'
                  }`}
                >
                  {tool.icon}
                </span>
              </button>

              {hoveredStripTool === tool.id && (
                <div
                  role="tooltip"
                  className="pointer-events-none absolute right-[54px] top-1/2 -translate-y-1/2 px-[12px] py-[8px] rounded-[8px] bg-white text-[#0f172a] text-[12.5px] font-semibold leading-[16px] whitespace-nowrap shadow-xl z-[75]"
                >
                  {tool.label}
                  <span
                    aria-hidden="true"
                    className="absolute -right-[4px] top-1/2 -translate-y-1/2 w-[8px] h-[8px] bg-white rotate-45 rounded-[1px]"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
        )}
        </div>
      </div>

      {/* === FULLSCREEN SEARCH MODAL === */}
      {fullscreenSearchOpen && (
        <MarketSearchModal
          instruments={instruments}
          favorites={favorites}
          onToggleFavorite={(sym) => {
            const exists = favorites.includes(sym);
            const disp = formatDisplaySymbol(sym, selectedAccount);
            toggleFavorite(sym);
            showToast(
              exists ? `Removed ${disp} from My Watchlist` : `Added ${disp} to My Watchlist`
            );
          }}
          onSelectSymbol={(sym) => setSelectedSymbol(sym)}
          onClose={() => setFullscreenSearchOpen(false)}
          renderIcon={(inst, size) => <MarketInstrumentIcon instrument={inst} size={size} />}
        />
      )}

      {/* === BOTTOM 25px ACCOUNT STATUS BAR (Exact app-account-financial-info-bar.small-desktop: h=25, 11px font, 10px gap, px-16) === */}
      <footer className="hidden desktop:flex h-[25px] shrink-0 border-t border-[#253048] bg-[#0f172a] px-[16px] items-center justify-end gap-[10px] text-[11px] font-normal leading-[14px] text-[#94a3b8] select-none whitespace-nowrap overflow-hidden">
        <span>
          Balance:
          <strong className="ml-[3px] text-white font-medium tabular-nums">
            {accountMetrics.balance}
          </strong>
        </span>
        <span>
          Equity:
          <strong className="ml-[3px] text-white font-medium tabular-nums">
            {accountMetrics.equity}
          </strong>
        </span>
        <span>
          Free Margin:
          <strong className="ml-[3px] text-white font-medium tabular-nums">
            {accountMetrics.freeMargin}
          </strong>
        </span>
        <span>
          Margin:
          <strong className="ml-[3px] text-white font-medium tabular-nums">
            {accountMetrics.margin}
          </strong>
        </span>
        <span>
          Margin Level:
          <strong className="ml-[3px] text-white font-medium tabular-nums">
            {accountMetrics.marginLevel}
          </strong>
        </span>
      </footer>

      {/* === ONE CLICK ORDER CONFIRMATION POPOVER (Matches live step_47_shot_4.png: 300px borderless #2f3950, #356fe7 Activate) === */}
      {oneClickConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="One Click Order confirmation"
          onClick={() => setOneClickConfirmOpen(false)}
          className="fixed inset-0 z-[75] bg-black/45"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="fixed top-[104px] right-[58px] w-[300px] rounded-[12px] bg-[#2f3950] p-[24px] shadow-2xl"
          >
            <h3 className="text-[16px] font-bold text-white m-0 leading-[22px]">
              One Click Order
            </h3>
            <p className="mt-[10px] text-[13.5px] leading-[20px] text-[#e2e8f0] m-0">
              If you activate one-click trading, you&apos;ll skip confirmations and place orders
              instantly with one click.
            </p>
            <div className="mt-[16px] flex flex-col gap-[8px]">
              <button
                type="button"
                onClick={() => {
                  setOneClickOrder(true);
                  setOneClickConfirmOpen(false);
                }}
                className="w-full h-[40px] rounded-[8px] bg-[#356fe7] hover:bg-[#295fd1] text-white text-[13.5px] font-semibold transition-colors cursor-pointer"
              >
                Activate
              </button>
              <button
                type="button"
                onClick={() => setOneClickConfirmOpen(false)}
                className="w-full h-[40px] rounded-[8px] border border-[#94a3b8]/[0.28] hover:bg-white/[0.06] text-white text-[13.5px] font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === CONFIRM ORDER POPOVER WHEN ONE CLICK ORDER IS OFF (Matches live step_54_shot_1.png) === */}
      {confirmOrderDraft && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Order"
          onClick={() => setConfirmOrderDraft(null)}
          className="fixed inset-0 z-[75] bg-black/45"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="fixed bottom-[34px] right-[114px] w-[312px] rounded-[16px] bg-[#263044] border border-white/[0.08] p-[20px] shadow-2xl"
          >
            <h3 className="text-[18px] font-bold text-white m-0 leading-[24px]">Confirm Order</h3>
            <p className="mt-[10px] text-[13.5px] leading-[20px] text-white font-medium m-0">
              {limitOrderEnabled
                ? `Place ${confirmOrderDraft.dir === 'buy' ? 'Buy' : 'Sell'} Order`
                : confirmOrderDraft.dir === 'buy'
                  ? 'Buy'
                  : 'Sell'}{' '}
              {formatAmountWithCommas(
                String(
                  numericQty ||
                    (sizeMode === 'lots'
                      ? Number(
                          (
                            getInitialQuantityForInstrument(instrument, selectedAccount) /
                            Math.max(1, effectiveContractSize)
                          ).toFixed(4)
                        )
                      : getInitialQuantityForInstrument(instrument, selectedAccount))
                )
              )}{' '}
              {sizeMode === 'lots' ? 'Lot(s)' : quantityUnitLabel} {displaySym}{' '}
              <span className="text-[#94a3b8] font-normal">at</span>{' '}
              {limitOrderEnabled && triggerPriceInput.trim()
                ? triggerPriceInput.trim()
                : formatPrice(
                    confirmOrderDraft.dir === 'buy' ? instrument.ask : instrument.bid,
                    instrument.decimals
                  )}
            </p>
            <div className="mt-[16px] flex flex-col gap-[8px]">
              <button
                type="button"
                onClick={() => {
                  const dirToExec = confirmOrderDraft.dir;
                  setConfirmOrderDraft(null);
                  executeOrderNow(dirToExec);
                }}
                style={{
                  background:
                    confirmOrderDraft.dir === 'buy'
                      ? 'linear-gradient(180.31deg, #098df0 -294.57%, #45cb76 121.05%)'
                      : 'linear-gradient(180deg, #d80027 -53.57%, #d24499 275%)',
                }}
                className="w-full h-[44px] rounded-[10px] text-white text-[14px] font-semibold transition-all hover:brightness-105 cursor-pointer"
              >
                Place Order
              </button>
              <button
                type="button"
                onClick={() => setConfirmOrderDraft(null)}
                className="w-full h-[44px] rounded-[10px] border border-[#94a3b8]/[0.28] hover:bg-white/[0.06] text-white text-[14px] font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === CLOSE POSITION CONFIRMATION MODAL (Matches live step_96_shot_1.png & step_102_shot_1.png) === */}
      {confirmClosePosId &&
        (() => {
          const targetPos = positions.find((p) => p.id === confirmClosePosId);
          const pnlVal = targetPos ? parseCurrencyNum(targetPos.pnl) : 0;
          const closeCtaLabel =
            Math.abs(pnlVal) < 0.005
              ? 'Close at $0.00'
              : pnlVal > 0
                ? `Close for ${formatUsd(Math.abs(pnlVal))} Profit`
                : `Close at -${formatUsd(Math.abs(pnlVal))} Loss`;
          return (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Close Position Confirmation"
              onClick={() => setConfirmClosePosId(null)}
              className="fixed inset-0 z-[76] flex items-center justify-center bg-black/55 p-4"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[332px] rounded-[16px] bg-[#263044] border border-white/[0.08] p-[22px] shadow-2xl"
              >
                <h3 className="text-[17px] font-bold text-white m-0 leading-[24px]">
                  Are you sure you want to close your position?
                </h3>
                <div className="mt-[18px] flex flex-col gap-[10px]">
                  <button
                    type="button"
                    onClick={() => {
                      const pid = confirmClosePosId;
                      setConfirmClosePosId(null);
                      executeClosePositionWithToast(pid);
                    }}
                    className="w-full h-[44px] rounded-[10px] bg-[#3b82f6] hover:bg-[#2563eb] text-white text-[14px] font-semibold transition-colors cursor-pointer"
                  >
                    {closeCtaLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClosePosId(null)}
                    className="w-full h-[44px] rounded-[10px] border border-[#94a3b8]/[0.28] hover:bg-white/[0.06] text-white text-[14px] font-semibold transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

      {/* === UPDATE POSITION TP/SL CONFIRMATION MODAL (Matches live XM drag/cancel TP/SL confirm) === */}
      {confirmUpdatePosDraft && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Update Position Confirmation"
          onClick={() => {
            setConfirmUpdatePosDraft(null);
            setLineSyncRevision((r) => r + 1);
          }}
          className="fixed inset-0 z-[76] flex items-center justify-center bg-black/55 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[332px] rounded-[16px] bg-[#263044] border border-white/[0.08] p-[22px] shadow-2xl"
          >
            <h3 className="text-[17px] font-bold text-white m-0 leading-[24px]">
              Are you sure you want to update your position?
            </h3>
            <div className="mt-[18px] flex flex-col gap-[10px]">
              <button
                type="button"
                onClick={() => {
                  const { posId, patch } = confirmUpdatePosDraft;
                  setConfirmUpdatePosDraft(null);
                  setPositionTpSlPrices(posId, patch);
                  showToast("You've updated your position.");
                }}
                className="w-full h-[44px] rounded-[10px] bg-[#3b82f6] hover:bg-[#2563eb] text-white text-[14px] font-semibold transition-colors cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmUpdatePosDraft(null);
                  setLineSyncRevision((r) => r + 1);
                }}
                className="w-full h-[44px] rounded-[10px] border border-[#94a3b8]/[0.28] hover:bg-white/[0.06] text-white text-[14px] font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === CANCEL PENDING ORDER CONFIRMATION MODAL (Matches live step_75_shot_1.png) === */}
      {confirmCancelOrderId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cancel Pending Order Confirmation"
          onClick={() => setConfirmCancelOrderId(null)}
          className="fixed inset-0 z-[76] flex items-center justify-center bg-black/55 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[332px] rounded-[16px] bg-[#263044] border border-white/[0.08] p-[22px] shadow-2xl"
          >
            <h3 className="text-[17px] font-bold text-white m-0 leading-[24px]">
              Are you sure you want to cancel your pending order?
            </h3>
            <div className="mt-[18px] flex flex-col gap-[10px]">
              <button
                type="button"
                onClick={() => {
                  const oid = confirmCancelOrderId;
                  setConfirmCancelOrderId(null);
                  executeCancelPendingOrderWithToast(oid);
                }}
                className="w-full h-[44px] rounded-[10px] bg-[#3b82f6] hover:bg-[#2563eb] text-white text-[14px] font-semibold transition-colors cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmCancelOrderId(null)}
                className="w-full h-[44px] rounded-[10px] border border-[#94a3b8]/[0.28] hover:bg-white/[0.06] text-white text-[14px] font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === ON-CHART POSITION TP/SL EDITOR MODAL (Triggered when clicking a chart position pill) === */}
      {editingPosTpSlId &&
        (() => {
          const targetPos = positions.find((p) => p.id === editingPosTpSlId);
          if (!targetPos) return null;
          const posInst = getInstrument(targetPos.symbol);
          const posSymDisp = formatDisplaySymbol(targetPos.symbol, selectedAccount);
          return (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Modify ${posSymDisp} Position`}
              onClick={() => setEditingPosTpSlId(null)}
              className="fixed inset-0 z-[76] flex items-center justify-center bg-black/55 p-4"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[360px] rounded-[16px] bg-[#212a3d] border border-white/[0.08] p-[22px] shadow-2xl flex flex-col gap-[14px]"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-[16px] font-bold text-white m-0">
                      {posSymDisp} · {targetPos.direction.toUpperCase()}
                    </h3>
                    <div className="text-[12px] text-[#94a3b8] mt-[2px]">
                      Entry {formatPrice(targetPos.entryPrice ?? posInst.bid, posInst.decimals)} ·{' '}
                      {targetPos.quantityFull}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Close Position Editor"
                    onClick={() => setEditingPosTpSlId(null)}
                    className="w-[28px] h-[28px] rounded-lg hover:bg-white/10 text-white flex items-center justify-center cursor-pointer"
                  >
                    <XClose24Icon className="w-[18px] h-[18px]" />
                  </button>
                </div>

                <div className="rounded-[12px] bg-[#94a3b8]/[0.12] px-[14px] py-[12px] flex flex-col gap-[10px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-medium text-white">Take Profit</span>
                    <MiniSwitch
                      checked={editPosTpEnabled}
                      onChange={(next) => {
                        setEditPosTpEnabled(next);
                        if (next && !editPosTpInput) {
                          const base = targetPos.entryPrice ?? posInst.bid;
                          const delta =
                            posInst.category === 'Forex' ? 0.002 : Math.max(base * 0.005, 1);
                          const defTp =
                            targetPos.direction === 'buy' ? base + delta : base - delta;
                          setEditPosTpInput(formatPrice(defTp, posInst.decimals));
                        }
                      }}
                      ariaLabel="Take Profit"
                    />
                  </div>
                  {editPosTpEnabled && (
                    <input
                      type="text"
                      value={editPosTpInput}
                      onChange={(e) => setEditPosTpInput(e.target.value)}
                      placeholder="Take Profit Price"
                      className="w-full h-[46px] rounded-[10px] bg-[#141d30] border border-[#94a3b8]/[0.3] focus:border-[#22ab94] px-[12px] text-[14px] text-white outline-none"
                    />
                  )}
                </div>

                <div className="rounded-[12px] bg-[#94a3b8]/[0.12] px-[14px] py-[12px] flex flex-col gap-[10px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-medium text-white">Stop Loss</span>
                    <MiniSwitch
                      checked={editPosSlEnabled}
                      onChange={(next) => {
                        setEditPosSlEnabled(next);
                        if (next && !editPosSlInput) {
                          const base = targetPos.entryPrice ?? posInst.bid;
                          const delta =
                            posInst.category === 'Forex' ? 0.001 : Math.max(base * 0.003, 0.5);
                          const defSl =
                            targetPos.direction === 'buy' ? base - delta : base + delta;
                          setEditPosSlInput(formatPrice(defSl, posInst.decimals));
                        }
                      }}
                      ariaLabel="Stop Loss"
                    />
                  </div>
                  {editPosSlEnabled && (
                    <input
                      type="text"
                      value={editPosSlInput}
                      onChange={(e) => setEditPosSlInput(e.target.value)}
                      placeholder="Stop Loss Price"
                      className="w-full h-[46px] rounded-[10px] bg-[#141d30] border border-[#94a3b8]/[0.3] focus:border-[#e89b25] px-[12px] text-[14px] text-white outline-none"
                    />
                  )}
                </div>

                <div className="flex flex-col gap-[8px] pt-[2px]">
                  <button
                    type="button"
                    onClick={() => {
                      const rawTp = Number(editPosTpInput.replace(/,/g, ''));
                      const rawSl = Number(editPosSlInput.replace(/,/g, ''));
                      setPositionTpSlPrices(targetPos.id, {
                        tpPrice:
                          editPosTpEnabled && Number.isFinite(rawTp) && rawTp > 0 ? rawTp : null,
                        slPrice:
                          editPosSlEnabled && Number.isFinite(rawSl) && rawSl > 0 ? rawSl : null,
                      });
                      setEditingPosTpSlId(null);
                      showToast("You've updated your position.");
                    }}
                    className="w-full h-[42px] rounded-[10px] bg-[#3b82f6] hover:bg-[#2563eb] text-white text-[14px] font-semibold transition-colors cursor-pointer"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingPosTpSlId(null)}
                    className="w-full h-[42px] rounded-[10px] border border-[#94a3b8]/[0.28] hover:bg-white/[0.06] text-white text-[14px] font-semibold transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

      {/* === WHITE ONBOARDING MODAL: POWERFUL NEW FEATURES (Matches sec_041) === */}
      {showOnboardingTour && !hasSeenMarketsTour && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Powerful New Features"
          onClick={dismissMarketsTour}
          className="fixed inset-0 z-[72] flex items-center justify-center bg-black/45 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[392px] rounded-[20px] bg-white px-[24px] pb-[24px] pt-[18px] shadow-2xl text-center relative"
          >
            <div className="flex justify-end">
              <button
                type="button"
                aria-label="Close Powerful New Features"
                onClick={dismissMarketsTour}
                className="w-[28px] h-[28px] rounded-lg hover:bg-slate-100 text-[#1e293b] flex items-center justify-center cursor-pointer"
              >
                <svg viewBox="0 0 16 16" className="w-[16px] h-[16px]" fill="none">
                  <path
                    d="M4 4L12 12M12 4L4 12"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>

            <h2 className="mt-[26px] text-[18px] font-bold text-[#0f172a] leading-[24px] m-0">
              Powerful New Features
            </h2>
            <p className="mt-[10px] text-[13.5px] leading-[20px] text-[#475569] m-0 px-[4px]">
              See how you can build your perfect setup for advanced chart analysis and multi-symbol
              tracking.
            </p>

            <div className="mt-[22px] flex flex-col gap-[10px]">
              <button
                type="button"
                onClick={() => {
                  dismissMarketsTour();
                  showToast('Tip: Use the top chart toolbar to add fx Indicators or split into Multi-Chart layouts');
                }}
                className="w-full h-[44px] rounded-[10px] bg-[#1e74f5] hover:bg-[#1563d8] text-white text-[14px] font-semibold transition-colors cursor-pointer"
              >
                Start the tour
              </button>
              <button
                type="button"
                onClick={dismissMarketsTour}
                className="w-full h-[44px] rounded-[10px] bg-white hover:bg-slate-50 border border-[#e2e8f0] text-[#0f172a] text-[14px] font-semibold transition-colors cursor-pointer"
              >
                Skip
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === CENTERED SYMBOL INFORMATION MODAL === */}
      {symbolInfoOpen && (
        <SymbolInfoModal
          instrument={instrument}
          isFav={isFav}
          onToggleFav={() => {
            toggleFavorite(instrument.symbol);
            showToast(
              isFav
                ? `Removed ${displaySym} from My Watchlist`
                : `Added ${displaySym} to My Watchlist`
            );
          }}
          onClose={() => setSymbolInfoOpen(false)}
          renderIcon={(inst, size) => <MarketInstrumentIcon instrument={inst} size={size} />}
        />
      )}

      {/* === NEW PRICE ALERT 320px RIGHT DRAWER === */}
      {priceAlertOpen && (
        <PriceAlertDrawer
          instrument={instrument}
          onClose={() => setPriceAlertOpen(false)}
          onSetAlert={(targetPrice, side) => {
            addPriceAlert({
              symbol: instrument.symbol,
              iconKey: instrument.iconKey,
              side,
              targetPrice,
            });
            showToast(
              `Price alert set for ${displaySym} (${side.toUpperCase()}) at ${targetPrice}`
            );
          }}
          renderIcon={(inst, size) => <MarketInstrumentIcon instrument={inst} size={size} />}
        />
      )}

      {/* === CENTERED SELECT ACCOUNT MODAL (Exact live step_108_shot_1.png & step_110_shot_1.png) === */}
      {selectAccountModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Select Account"
          onClick={() => setSelectAccountModalOpen(false)}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[480px] rounded-[16px] bg-[#212a3d] p-[24px] shadow-2xl"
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
                      setSelectedAccountId(acc.id);
                      setSelectAccountModalOpen(false);
                      showToast(
                        `You have successfully switched to your #${acc.id} - ${acc.fullLabel} account`
                      );
                    }}
                    className={`w-full rounded-[12px] p-[16px] flex items-center justify-between text-left transition-colors cursor-pointer ${
                      active ? 'bg-[#2e3951]' : 'bg-transparent hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="min-w-0 pr-3">
                      <div className="text-[14px] font-semibold leading-[20px] text-white">
                        {acc.fullLabel}
                      </div>
                      <div className="text-[19px] font-bold leading-[26px] text-white mt-[4px]">
                        {acc.equityInt}
                        {acc.equityDec}
                      </div>
                      <div className="text-[12px] leading-[16px] text-[#94a3b8] mt-[6px]">
                        #{acc.id}, {acc.accountSubtitle}
                      </div>
                    </div>

                    <div className="flex items-center gap-[6px] shrink-0 flex-wrap justify-end">
                      <span
                        className={`px-[8px] py-[2px] rounded-[6px] text-[11.5px] font-semibold border ${
                          accIsReal
                            ? 'border-[#17b26a]/80 text-[#47cd89] bg-transparent'
                            : 'border-[#f79009]/80 text-[#f79009] bg-transparent'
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
                setSelectAccountModalOpen(false);
                setRightDrawer('create-account');
              }}
              className="mt-[18px] w-full h-[46px] rounded-[10px] bg-[#3b82f6] hover:bg-[#2563eb] text-white text-[14px] font-semibold flex items-center justify-center gap-[8px] transition-colors cursor-pointer"
            >
              <Plus24Icon className="w-[18px] h-[18px]" />
              <span>Create New Account</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
