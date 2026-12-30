import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAppState } from '../context/AppStateContext';
import { applyAccountSpread, useLiveMarketFeed } from '../context/LiveMarketFeedContext';
import {
  findInstrumentBySymbol,
  formatDisplaySymbol,
  formatPrice,
} from '../data/marketsData';
import type { PortfolioPosition } from '../data/dashboardData';
import type { ClosedPosition, PendingOrderItem } from '../types/navigation';
import {
  MarketInstrumentIcon,
  TradingWorkspace,
  formatSignedUsd,
  parseCurrencyNum,
} from '../components/TradingWorkspace';
import { getQuoteToUsdRate, resolvePositionUnits } from '../utils/accountMath';
import {
  ChevronDown16Icon,
  XClose24Icon,
  XmAnimatedRadarPlusEmptyIcon,
} from '../components/Icons';

type BlotterTab = 'open' | 'pending' | 'history' | 'alerts';
type VolumeViewMode = 'quantity' | 'lots';
type HistoryPeriod = 'All History' | 'Today' | 'Last 7 days' | 'Last 30 days' | 'Custom Period';

const HISTORY_PERIODS: HistoryPeriod[] = [
  'All History',
  'Today',
  'Last 7 days',
  'Last 30 days',
  'Custom Period',
];

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const TAB_HASH_BY_ID: Record<BlotterTab, string> = {
  open: 'trades/positions',
  pending: 'trades/orders',
  history: 'trades/history',
  alerts: 'trades/price-alerts',
};

function parseBlotterTabFromHash(): BlotterTab {
  if (typeof window === 'undefined') return 'open';
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0].trim().toLowerCase();
  if (raw === 'trades/orders') return 'pending';
  if (raw === 'trades/history') return 'history';
  if (raw === 'trades/price-alerts') return 'alerts';
  return 'open';
}

function formatBlotterPnl(val: number): string {
  if (!Number.isFinite(val) || Math.abs(val) < 0.005) return '$0.00';
  return formatSignedUsd(val);
}

function blotterPnlColorClass(val: number): string {
  if (!Number.isFinite(val) || Math.abs(val) < 0.005) return 'text-white';
  return val > 0 ? 'text-[#47cd89]' : 'text-[#f97066]';
}

function deriveOrderId(posId: string): string {
  let hash = 0;
  for (let i = 0; i < posId.length; i += 1) {
    hash = (hash * 31 + posId.charCodeAt(i)) >>> 0;
  }
  return String(650000000 + (hash % 49999999));
}

function parseClosedAtDate(closedAt: string): Date | null {
  // Format: DD/MM/YY HH:MM
  const m = closedAt.trim().match(/^(\d{2})\/(\d{2})\/(\d{2})(?:\s+(\d{2}):(\d{2}))?/);
  if (!m) return null;
  const dd = Number(m[1]);
  const mm = Number(m[2]) - 1;
  const yyyy = 2000 + Number(m[3]);
  const hh = m[4] ? Number(m[4]) : 0;
  const min = m[5] ? Number(m[5]) : 0;
  return new Date(yyyy, mm, dd, hh, min);
}

function formatHistoryDateGroupLabel(closedAt: string): string {
  const dt = parseClosedAtDate(closedAt);
  if (!dt) return 'Recent';
  return `${MONTH_NAMES[dt.getMonth()]} ${dt.getDate()}`;
}

function formatPositionOpenedTimes(posId: string): { localStr: string; serverStr: string } {
  const tsMatch = posId.match(/pos-(\d{13})/);
  const baseDate = tsMatch ? new Date(Number(tsMatch[1])) : new Date();
  const fmt = (d: Date) => {
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yy = String(d.getFullYear()).slice(-2);
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds()).padStart(2, '0');
    return `${dd}/${mm}/${yy}, ${hh}:${mi}:${ss}`;
  };
  const utcMs = baseDate.getTime() + baseDate.getTimezoneOffset() * 60_000;
  const serverDate = new Date(utcMs + 2 * 3_600_000); // XM MT5 Server Time (UTC+2)
  return {
    localStr: fmt(baseDate),
    serverStr: fmt(serverDate),
  };
}

/* Verbatim Thin 1.5px-Stroke 24x24 Sliders / Quantity-Lots Menu Icon (hollow circles) from https://my.xm.com/trades/positions */
const BlotterSliders24Icon: React.FC<{ className?: string }> = ({
  className = 'w-[24px] h-[24px] block',
}) => (
  <svg viewBox="0 0 24 24" className={className} fill="none">
    <path
      d="M3.5 8.5H14.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <circle
      cx="17.25"
      cy="8.5"
      r="2.75"
      stroke="currentColor"
      strokeWidth="1.5"
    />
    <circle
      cx="6.75"
      cy="15.5"
      r="2.75"
      stroke="currentColor"
      strokeWidth="1.5"
    />
    <path
      d="M9.5 15.5H20.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

/* Crisp 24x24 Header Close X Icon matching live XM Trades header */
const BlotterHeaderClose24Icon: React.FC<{ className?: string }> = ({
  className = 'w-[24px] h-[24px] block',
}) => (
  <svg viewBox="0 0 24 24" className={className} fill="none">
    <path
      d="M6 6L18 18M18 6L6 18"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

/* Verbatim Opposing Diagonal Sort Arrows SVG (↙ top-left, ↗ bottom-right) from live XM PnL bar */
const BlotterSortArrowsIcon: React.FC<{ className?: string }> = ({
  className = 'w-[18px] h-[18px] block',
}) => (
  <svg viewBox="0 0 20 20" className={className} fill="none">
    <path
      d="M11.5 3.5L4.5 10.5M4.5 10.5H8.5M4.5 10.5V6.5M8.5 16.5L15.5 9.5M15.5 9.5H11.5M15.5 9.5V13.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/* Crisp 14x14 White Close X Icon inside 36x36 #243046 Row Close Circle */
const BlotterRowClose14Icon: React.FC<{ className?: string }> = ({
  className = 'w-[14px] h-[14px] block',
}) => (
  <svg viewBox="0 0 14 14" className={className} fill="none">
    <path
      d="M2.5 2.5L11.5 11.5M11.5 2.5L2.5 11.5"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
    />
  </svg>
);

/* Crisp Direction Diagonal Arrow (↗ green buy / ↘ red sell) */
const BlotterDirectionArrow: React.FC<{ isBuy: boolean }> = ({ isBuy }) => (
  <svg
    viewBox="0 0 12 12"
    className={`w-[11px] h-[11px] shrink-0 block ${
      isBuy ? 'text-[#28b978]' : 'text-[#f04438]'
    }`}
    fill="none"
    aria-hidden="true"
  >
    {isBuy ? (
      <path
        d="M2.5 9.5L9.5 2.5M9.5 2.5H4.2M9.5 2.5V7.8"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ) : (
      <path
        d="M2.5 2.5L9.5 9.5M9.5 9.5H4.2M9.5 9.5V4.2"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    )}
  </svg>
);

/* Exact xm-ion-empty-state: 148x148 animated SVGator concentric-plus SVG (--borders-400 #475569) + 32px gap + "Nothing here yet!" (--text-500 #94a3b8) + 24px gap + optional CTA */
const EmptyBlotterState: React.FC<{
  actionLabel?: string;
  actionWidthClass?: string;
  onAction?: () => void;
}> = ({ actionLabel, actionWidthClass = 'w-[184px]', onAction }) => (
  <div className="flex-1 flex flex-col items-center justify-center text-center">
    <XmAnimatedRadarPlusEmptyIcon size={148} className="mt-0 text-[#475569]" />

    <div className="mt-[32px] text-[14px] leading-[20px] font-normal text-[#94a3b8]">
      Nothing here yet!
    </div>

    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className={`mt-[24px] ${actionWidthClass} h-[40px] px-[14px] rounded-[8px] border border-[#b9c9df]/[0.4] hover:bg-white/[0.06] text-[14px] leading-[20px] font-semibold text-white inline-flex items-center justify-center transition-colors cursor-pointer`}
      >
        {actionLabel}
      </button>
    )}
  </div>
);

function formatPositionVolume(
  rawLabel: string,
  symbol: string,
  mode: VolumeViewMode,
  shortLabel?: string
): string {
  const inst = findInstrumentBySymbol(symbol);
  if (mode === 'quantity') {
    if (!/lot/i.test(rawLabel)) return rawLabel;
    const lotMatch = rawLabel.replace(/,/g, '').match(/([\d.]+)/);
    const lots = lotMatch ? parseFloat(lotMatch[1]) : 0.01;
    const units = Math.round(lots * Math.max(inst.contractSize, 1));
    return `${units.toLocaleString('en-US')} ${inst.unitLabel}`;
  }
  if (shortLabel && /lot/i.test(shortLabel)) return shortLabel;
  if (/lot/i.test(rawLabel)) {
    return rawLabel.replace(/Lots\b/i, 'Lot(s)');
  }
  const numMatch = rawLabel.replace(/,/g, '').match(/([\d.]+)/);
  const qty = numMatch ? parseFloat(numMatch[1]) : inst.defaultQty;
  const lots = qty / Math.max(inst.contractSize, 1);
  const formatted = lots >= 0.01 ? lots.toFixed(2) : qty.toFixed(2);
  return `${formatted} Lot(s)`;
}

/* Inline Expanded Position Detail + Take Profit / Stop Loss Toggle Editors (Exact match to live step_58_shot_1.png & step_60_shot_1.png) */
interface ExpandedPositionDetailProps {
  pos: PortfolioPosition;
  displaySymbol: string;
  volumeLabel: string;
  onCloseTrade: (e: React.MouseEvent) => void;
  onShowChart: () => void;
}

const ExpandedPositionDetail: React.FC<ExpandedPositionDetailProps> = ({
  pos,
  displaySymbol,
  volumeLabel,
  onCloseTrade,
  onShowChart,
}) => {
  const { selectedAccount, setPositionTpSlPrices, getPositionEntryPrice, showToast } =
    useAppState();
  const { getInstrument } = useLiveMarketFeed();

  const liveInst = applyAccountSpread(getInstrument(pos.symbol), selectedAccount);
  const decimals = liveInst.decimals;
  const isBuy = pos.direction === 'buy';
  const entryPrice = pos.entryPrice ?? getPositionEntryPrice(pos.id) ?? (isBuy ? liveInst.ask : liveInst.bid);
  const currentPrice = isBuy ? liveInst.bid : liveInst.ask;
  const pnlNum = parseCurrencyNum(pos.pnl);

  const units = resolvePositionUnits(pos.quantityFull, liveInst, selectedAccount, pos.units);
  const quoteToUsd = getQuoteToUsdRate(pos.symbol, currentPrice, getInstrument);
  const usdPerPriceUnit = Math.max(units * quoteToUsd, 1e-9);

  const priceMovePct =
    entryPrice > 0
      ? (((currentPrice - entryPrice) / entryPrice) * (isBuy ? 100 : -100)).toFixed(4)
      : '0.0000';

  const { localStr, serverStr } = useMemo(() => formatPositionOpenedTimes(pos.id), [pos.id]);
  const orderId = useMemo(() => deriveOrderId(pos.id), [pos.id]);

  const existingTp = pos.tpPrice && pos.tpPrice > 0 ? pos.tpPrice : null;
  const existingSl = pos.slPrice && pos.slPrice > 0 ? pos.slPrice : null;

  const [tpEnabled, setTpEnabled] = useState<boolean>(Boolean(existingTp));
  const [tpMode, setTpMode] = useState<'price' | 'amount'>('price');
  const [tpInput, setTpInput] = useState<string>(
    existingTp ? formatPrice(existingTp, decimals) : ''
  );

  const [slEnabled, setSlEnabled] = useState<boolean>(Boolean(existingSl));
  const [slMode, setSlMode] = useState<'price' | 'amount'>('price');
  const [slInput, setSlInput] = useState<string>(
    existingSl ? formatPrice(existingSl, decimals) : ''
  );

  useEffect(() => {
    setTpEnabled(Boolean(existingTp));
    if (existingTp) {
      setTpInput(
        tpMode === 'price'
          ? formatPrice(existingTp, decimals)
          : Math.abs((existingTp - entryPrice) * usdPerPriceUnit).toFixed(2)
      );
    }
  }, [existingTp, decimals]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setSlEnabled(Boolean(existingSl));
    if (existingSl) {
      setSlInput(
        slMode === 'price'
          ? formatPrice(existingSl, decimals)
          : Math.abs((entryPrice - existingSl) * usdPerPriceUnit).toFixed(2)
      );
    }
  }, [existingSl, decimals]); // eslint-disable-line react-hooks/exhaustive-deps

  const tpSlSummary = `${existingTp ? formatPrice(existingTp, decimals) : '-'}/${
    existingSl ? formatPrice(existingSl, decimals) : '-'
  }`;

  const parsedTpNum = Number(tpInput.replace(/,/g, '').trim());
  const canSaveTp = Number.isFinite(parsedTpNum) && parsedTpNum > 0;

  const parsedSlNum = Number(slInput.replace(/,/g, '').trim());
  const canSaveSl = Number.isFinite(parsedSlNum) && parsedSlNum > 0;

  const handleToggleTp = (nextOn: boolean) => {
    setTpEnabled(nextOn);
    if (!nextOn && existingTp) {
      setPositionTpSlPrices(pos.id, { tpPrice: null });
      setTpInput('');
      showToast("You've updated your position.");
    }
  };

  const handleToggleSl = (nextOn: boolean) => {
    setSlEnabled(nextOn);
    if (!nextOn && existingSl) {
      setPositionTpSlPrices(pos.id, { slPrice: null });
      setSlInput('');
      showToast("You've updated your position.");
    }
  };

  const handleSaveTp = () => {
    if (!canSaveTp) return;
    const targetPrice =
      tpMode === 'price'
        ? parsedTpNum
        : isBuy
          ? entryPrice + parsedTpNum / usdPerPriceUnit
          : Math.max(1e-6, entryPrice - parsedTpNum / usdPerPriceUnit);
    setPositionTpSlPrices(pos.id, { tpPrice: Number(targetPrice.toFixed(decimals)) });
    showToast("You've updated your position.");
  };

  const handleSaveSl = () => {
    if (!canSaveSl) return;
    const targetPrice =
      slMode === 'price'
        ? parsedSlNum
        : isBuy
          ? Math.max(1e-6, entryPrice - parsedSlNum / usdPerPriceUnit)
          : entryPrice + parsedSlNum / usdPerPriceUnit;
    setPositionTpSlPrices(pos.id, { slPrice: Number(targetPrice.toFixed(decimals)) });
    showToast("You've updated your position.");
  };

  const detailRows: { label: React.ReactNode; value: string }[] = [
    { label: 'Order ID', value: orderId },
    { label: 'Instrument', value: displaySymbol },
    { label: 'Amount', value: volumeLabel },
    { label: 'Direction', value: pos.direction.toUpperCase() },
    { label: 'Open Price', value: formatPrice(entryPrice, decimals) },
    { label: 'Current Price', value: formatPrice(currentPrice, decimals) },
    { label: 'PnL', value: formatBlotterPnl(pnlNum) },
    {
      label: (
        <span className="inline-flex items-center gap-[4px]">
          <span>Price Move (%)</span>
          <span
            title="Percentage change from Open Price to Current Price"
            className="inline-flex items-center justify-center w-[13px] h-[13px] rounded-full border border-[#8e9bb0] text-[9px] leading-none text-[#8e9bb0]"
          >
            i
          </span>
        </span>
      ),
      value: `${Number(priceMovePct) > 0 ? '+' : ''}${priceMovePct}%`,
    },
    { label: 'Swaps', value: '$0.00' },
    { label: 'Time Opened', value: localStr },
    { label: 'Server Time Opened', value: serverStr },
    { label: 'Take Profit/Stop Loss', value: tpSlSummary },
  ];

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="px-[14px] pb-[14px] pt-[4px] flex flex-col cursor-default"
    >
      {/* Close Trade & Show Chart CTAs */}
      <button
        type="button"
        onClick={onCloseTrade}
        className="w-full h-[40px] rounded-[8px] bg-[#e62e5c] hover:bg-[#f03a67] text-white text-[14px] leading-[20px] font-semibold transition-colors cursor-pointer"
      >
        Close Trade: {formatBlotterPnl(pnlNum)}
      </button>

      <button
        type="button"
        onClick={onShowChart}
        className="mt-[8px] w-full h-[40px] rounded-[8px] border border-[#4c5a75] hover:bg-white/[0.06] bg-transparent text-white text-[14px] leading-[20px] font-semibold transition-colors cursor-pointer"
      >
        Show Chart
      </button>

      {/* 12 Detail Metadata Rows */}
      <div className="mt-[14px] pt-[14px] border-t border-white/[0.06] flex flex-col gap-[8px]">
        {detailRows.map((r, i) => (
          <div
            key={i}
            className="flex items-center justify-between text-[12px] leading-[17px] gap-[8px]"
          >
            <span className="text-[#8e9bb0]">{r.label}</span>
            <span className="text-white font-medium tabular-nums text-right">{r.value}</span>
          </div>
        ))}
      </div>

      {/* Inline Take Profit Card */}
      <div className="mt-[14px] rounded-[12px] bg-[#222c42] p-[14px] flex flex-col gap-[12px]">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium text-white">Take Profit</span>
          <button
            type="button"
            role="switch"
            aria-label="Toggle Take Profit"
            aria-checked={tpEnabled}
            onClick={() => handleToggleTp(!tpEnabled)}
            className={`relative w-[36px] h-[20px] rounded-full transition-colors cursor-pointer shrink-0 ${
              tpEnabled ? 'bg-[#46c588]' : 'bg-[#3e485d]'
            }`}
          >
            <span
              className={`absolute top-[4px] left-[4px] w-[12px] h-[12px] rounded-full bg-white shadow-sm transition-transform ${
                tpEnabled ? 'translate-x-[16px]' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {tpEnabled && (
          <>
            <div className="h-[32px] rounded-[8px] bg-[#161e31] p-[2px] grid grid-cols-2">
              <button
                type="button"
                onClick={() => setTpMode('price')}
                className={`rounded-[6px] text-[12.5px] font-semibold transition-colors cursor-pointer ${
                  tpMode === 'price'
                    ? 'bg-[#475569] text-white'
                    : 'bg-transparent text-[#cbd5e1] hover:text-white'
                }`}
              >
                Price
              </button>
              <button
                type="button"
                onClick={() => setTpMode('amount')}
                className={`rounded-[6px] text-[12.5px] font-semibold transition-colors cursor-pointer ${
                  tpMode === 'amount'
                    ? 'bg-[#475569] text-white'
                    : 'bg-transparent text-[#cbd5e1] hover:text-white'
                }`}
              >
                Amount
              </button>
            </div>

            <p className="m-0 text-[11.5px] leading-[16px] text-[#8e9bb0]">
              Final amounts may differ from the input values.
            </p>

            <input
              type="text"
              value={tpInput}
              onChange={(e) => setTpInput(e.target.value)}
              placeholder={tpMode === 'price' ? 'Take Profit Level' : 'Take Profit Amount'}
              aria-label="Take Profit Level"
              className="w-full h-[46px] rounded-[10px] border border-[#4c5a75] focus:border-[#2e90fa] bg-transparent px-[12px] text-[13.5px] text-white placeholder-[#8e9bb0] tabular-nums outline-none"
            />

            <div className="flex flex-col gap-[8px]">
              <button
                type="button"
                disabled={!canSaveTp}
                onClick={handleSaveTp}
                className={`w-full h-[40px] rounded-[8px] text-[14px] font-semibold transition-colors ${
                  canSaveTp
                    ? 'bg-[#0b7eff] hover:bg-[#258bff] text-white cursor-pointer'
                    : 'border border-[#3e4a60] bg-transparent text-[#64758b] cursor-not-allowed'
                }`}
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  if (existingTp) {
                    setTpInput(formatPrice(existingTp, decimals));
                  } else {
                    setTpEnabled(false);
                    setTpInput('');
                  }
                }}
                className="w-full h-[40px] rounded-[8px] border border-[#4c5a75] hover:bg-white/[0.06] bg-transparent text-white text-[14px] font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </>
        )}
      </div>

      {/* Inline Stop Loss Card */}
      <div className="mt-[10px] rounded-[12px] bg-[#222c42] p-[14px] flex flex-col gap-[12px]">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium text-white">Stop Loss</span>
          <button
            type="button"
            role="switch"
            aria-label="Toggle Stop Loss"
            aria-checked={slEnabled}
            onClick={() => handleToggleSl(!slEnabled)}
            className={`relative w-[36px] h-[20px] rounded-full transition-colors cursor-pointer shrink-0 ${
              slEnabled ? 'bg-[#46c588]' : 'bg-[#3e485d]'
            }`}
          >
            <span
              className={`absolute top-[4px] left-[4px] w-[12px] h-[12px] rounded-full bg-white shadow-sm transition-transform ${
                slEnabled ? 'translate-x-[16px]' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {slEnabled && (
          <>
            <div className="h-[32px] rounded-[8px] bg-[#161e31] p-[2px] grid grid-cols-2">
              <button
                type="button"
                onClick={() => setSlMode('price')}
                className={`rounded-[6px] text-[12.5px] font-semibold transition-colors cursor-pointer ${
                  slMode === 'price'
                    ? 'bg-[#475569] text-white'
                    : 'bg-transparent text-[#cbd5e1] hover:text-white'
                }`}
              >
                Price
              </button>
              <button
                type="button"
                onClick={() => setSlMode('amount')}
                className={`rounded-[6px] text-[12.5px] font-semibold transition-colors cursor-pointer ${
                  slMode === 'amount'
                    ? 'bg-[#475569] text-white'
                    : 'bg-transparent text-[#cbd5e1] hover:text-white'
                }`}
              >
                Amount
              </button>
            </div>

            <p className="m-0 text-[11.5px] leading-[16px] text-[#8e9bb0]">
              Final amounts may differ from the input values.
            </p>

            <input
              type="text"
              value={slInput}
              onChange={(e) => setSlInput(e.target.value)}
              placeholder={slMode === 'price' ? 'Stop Loss Level' : 'Stop Loss Amount'}
              aria-label="Stop Loss Level"
              className="w-full h-[46px] rounded-[10px] border border-[#4c5a75] focus:border-[#2e90fa] bg-transparent px-[12px] text-[13.5px] text-white placeholder-[#8e9bb0] tabular-nums outline-none"
            />

            <div className="flex flex-col gap-[8px]">
              <button
                type="button"
                disabled={!canSaveSl}
                onClick={handleSaveSl}
                className={`w-full h-[40px] rounded-[8px] text-[14px] font-semibold transition-colors ${
                  canSaveSl
                    ? 'bg-[#0b7eff] hover:bg-[#258bff] text-white cursor-pointer'
                    : 'border border-[#3e4a60] bg-transparent text-[#64758b] cursor-not-allowed'
                }`}
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  if (existingSl) {
                    setSlInput(formatPrice(existingSl, decimals));
                  } else {
                    setSlEnabled(false);
                    setSlInput('');
                  }
                }}
                className="w-full h-[40px] rounded-[8px] border border-[#4c5a75] hover:bg-white/[0.06] bg-transparent text-white text-[14px] font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

interface PositionSymbolGroup {
  displaySymbol: string;
  rawSymbol: string;
  items: PortfolioPosition[];
  totalPnl: number;
}

export const PortfolioPage: React.FC = () => {
  const {
    selectedSymbol,
    setSelectedSymbol,
    selectedAccount,
    positions,
    pendingOrders,
    closedPositions,
    priceAlerts,
    closePosition,
    cancelPendingOrder,
    removePriceAlert,
    navigate,
    showToast,
  } = useAppState();
  const { getInstrument } = useLiveMarketFeed();

  const [activeTab, setActiveTab] = useState<BlotterTab>(() => parseBlotterTabFromHash());
  const [volumeViewMode, setVolumeViewMode] = useState<VolumeViewMode>('quantity');
  const [volumeMenuOpen, setVolumeMenuOpen] = useState<boolean>(false);
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [historySortAsc, setHistorySortAsc] = useState<boolean>(false);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [blotterCollapsed, setBlotterCollapsed] = useState<boolean>(false);
  const [mobileView, setMobileView] = useState<'blotter' | 'chart'>('blotter');
  const [openPriceAlertSeq, setOpenPriceAlertSeq] = useState<number>(0);

  // Expanded group & individual position states
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [expandedPositionId, setExpandedPositionId] = useState<string | null>(null);
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);
  const [pendingCancelTarget, setPendingCancelTarget] = useState<PendingOrderItem | null>(null);

  // History filters (matches live XM /trades/history Period & Instruments popovers)
  const [historyPeriod, setHistoryPeriod] = useState<HistoryPeriod>('Today');
  const [periodPopoverOpen, setPeriodPopoverOpen] = useState<boolean>(false);
  const [selectedHistorySymbols, setSelectedHistorySymbols] = useState<string[]>([]);
  const [draftHistorySymbols, setDraftHistorySymbols] = useState<string[]>([]);
  const [instrumentFilterOpen, setInstrumentFilterOpen] = useState<boolean>(false);

  const menuRef = useRef<HTMLDivElement | null>(null);
  const tabsScrollRef = useRef<HTMLDivElement | null>(null);
  const tabButtonRefs = useRef<Record<BlotterTab, HTMLButtonElement | null>>({
    open: null,
    pending: null,
    history: null,
    alerts: null,
  });
  const [tabsThumb, setTabsThumb] = useState<{ widthPct: number; leftPct: number }>({
    widthPct: 56,
    leftPct: 0,
  });

  const syncTabsScrollbar = useCallback(() => {
    const el = tabsScrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    if (scrollWidth <= clientWidth + 1) {
      setTabsThumb({ widthPct: 100, leftPct: 0 });
      return;
    }
    const widthPct = Math.max(24, Math.min(100, (clientWidth / scrollWidth) * 100));
    const maxScroll = scrollWidth - clientWidth;
    const leftPct = maxScroll > 0 ? (scrollLeft / maxScroll) * (100 - widthPct) : 0;
    setTabsThumb({ widthPct, leftPct });
  }, []);

  useEffect(() => {
    syncTabsScrollbar();
    const el = tabsScrollRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => syncTabsScrollbar());
    ro.observe(el);
    return () => ro.disconnect();
  }, [
    syncTabsScrollbar,
    positions.length,
    pendingOrders.length,
    priceAlerts.length,
    blotterCollapsed,
    activeTab,
  ]);

  const handleScrollbarTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const scrollEl = tabsScrollRef.current;
    if (!scrollEl) return;
    const trackRect = e.currentTarget.getBoundingClientRect();
    if (trackRect.width <= 0 || scrollEl.scrollWidth <= scrollEl.clientWidth) return;
    const thumbWidthPx = (tabsThumb.widthPct / 100) * trackRect.width;
    const thumbLeftPx = (tabsThumb.leftPct / 100) * trackRect.width;
    const clickX = e.clientX - trackRect.left;
    const maxThumbLeft = Math.max(1, trackRect.width - thumbWidthPx);
    const maxScroll = scrollEl.scrollWidth - scrollEl.clientWidth;

    const startClientX = e.clientX;
    let startThumbLeft = thumbLeftPx;

    if (clickX < thumbLeftPx || clickX > thumbLeftPx + thumbWidthPx) {
      startThumbLeft = Math.max(0, Math.min(maxThumbLeft, clickX - thumbWidthPx / 2));
      scrollEl.scrollLeft = (startThumbLeft / maxThumbLeft) * maxScroll;
    }

    const onMove = (ev: PointerEvent) => {
      const nextLeft = Math.max(
        0,
        Math.min(maxThumbLeft, startThumbLeft + (ev.clientX - startClientX))
      );
      scrollEl.scrollLeft = (nextLeft / maxThumbLeft) * maxScroll;
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Sync sub-route hash (#/trades/positions | orders | history | price-alerts) on load & browser Back/Forward
  useEffect(() => {
    const syncInitialHash = () => {
      if (typeof window === 'undefined') return;
      const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0].trim().toLowerCase();
      if (raw === 'portfolio' || raw === 'trades') {
        window.history.replaceState(null, '', '#/trades/positions');
      }
    };
    syncInitialHash();

    const onHashChange = () => {
      setActiveTab(parseBlotterTabFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Close popovers on Escape or outside click
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (menuRef.current && !menuRef.current.contains(t)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setVolumeMenuOpen(false);
        setPeriodPopoverOpen(false);
        setInstrumentFilterOpen(false);
        setMenuOpen(false);
        setPendingCancelTarget(null);
      }
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const handleSelectTab = (tab: BlotterTab) => {
    setActiveTab(tab);
    setPeriodPopoverOpen(false);
    setInstrumentFilterOpen(false);
    setVolumeMenuOpen(false);
    setMenuOpen(false);
    if (typeof window !== 'undefined') {
      const nextHash = `#/${TAB_HASH_BY_ID[tab]}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash);
      }
    }
    requestAnimationFrame(() => {
      tabButtonRefs.current[tab]?.scrollIntoView({
        block: 'nearest',
        inline: 'center',
        behavior: 'smooth',
      });
    });
  };

  const totalOpenPnl = useMemo(
    () => positions.reduce((sum, p) => sum + parseCurrencyNum(p.pnl), 0),
    [positions]
  );

  const profitablePositions = useMemo(
    () => positions.filter((p) => parseCurrencyNum(p.pnl) > 0),
    [positions]
  );

  const losingPositions = useMemo(
    () => positions.filter((p) => parseCurrencyNum(p.pnl) < 0),
    [positions]
  );

  const profitablePnl = useMemo(
    () => profitablePositions.reduce((sum, p) => sum + parseCurrencyNum(p.pnl), 0),
    [profitablePositions]
  );

  const losingPnl = useMemo(
    () => losingPositions.reduce((sum, p) => sum + parseCurrencyNum(p.pnl), 0),
    [losingPositions]
  );

  const sortedPositions = useMemo(() => {
    if (!sortAsc) return positions;
    return [...positions].sort((a, b) => parseCurrencyNum(b.pnl) - parseCurrencyNum(a.pnl));
  }, [positions, sortAsc]);

  // Group open positions by displaySymbol (matches live step_70_shot_1.png multi-trade accordion)
  const groupedOpenPositions = useMemo<PositionSymbolGroup[]>(() => {
    const map = new Map<string, PositionSymbolGroup>();
    for (const pos of sortedPositions) {
      const disp = formatDisplaySymbol(pos.symbol, selectedAccount);
      const pnlVal = parseCurrencyNum(pos.pnl);
      const existing = map.get(disp);
      if (existing) {
        existing.items.push(pos);
        existing.totalPnl += pnlVal;
      } else {
        map.set(disp, {
          displaySymbol: disp,
          rawSymbol: pos.symbol,
          items: [pos],
          totalPnl: pnlVal,
        });
      }
    }
    return Array.from(map.values());
  }, [sortedPositions, selectedAccount]);

  const periodFilteredHistory = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return closedPositions.filter((item) => {
      if (historyPeriod === 'All History' || historyPeriod === 'Custom Period') return true;
      const dt = parseClosedAtDate(item.closedAt);
      if (!dt) return historyPeriod !== 'Today';
      const itemMs = dt.getTime();
      if (historyPeriod === 'Today') {
        return itemMs >= todayStart;
      }
      if (historyPeriod === 'Last 7 days') {
        return itemMs >= todayStart - 7 * 86_400_000;
      }
      if (historyPeriod === 'Last 30 days') {
        return itemMs >= todayStart - 30 * 86_400_000;
      }
      return true;
    });
  }, [closedPositions, historyPeriod]);

  const historySymbolCounts = useMemo(() => {
    const map = new Map<string, { rawSymbol: string; count: number }>();
    for (const c of periodFilteredHistory) {
      const disp = formatDisplaySymbol(c.symbol, selectedAccount);
      const prev = map.get(disp);
      if (prev) {
        prev.count += 1;
      } else {
        map.set(disp, { rawSymbol: c.symbol, count: 1 });
      }
    }
    return Array.from(map.entries()).map(([displaySymbol, meta]) => ({
      displaySymbol,
      rawSymbol: meta.rawSymbol,
      count: meta.count,
    }));
  }, [periodFilteredHistory, selectedAccount]);

  const filteredHistory = useMemo(() => {
    const base =
      selectedHistorySymbols.length === 0
        ? periodFilteredHistory
        : periodFilteredHistory.filter((item) =>
            selectedHistorySymbols.includes(formatDisplaySymbol(item.symbol, selectedAccount))
          );
    if (!historySortAsc) return base;
    return [...base].sort((a, b) => parseCurrencyNum(b.pnl) - parseCurrencyNum(a.pnl));
  }, [periodFilteredHistory, selectedHistorySymbols, selectedAccount, historySortAsc]);

  const totalHistoryPnl = useMemo(
    () => filteredHistory.reduce((sum, item) => sum + parseCurrencyNum(item.pnl), 0),
    [filteredHistory]
  );

  // Group filteredHistory by "Month Day" (matches live step_79_shot_2.png: "December 26", "December 20")
  const dateGroupedHistory = useMemo(() => {
    const groups: { label: string; items: ClosedPosition[] }[] = [];
    for (const item of filteredHistory) {
      const label = formatHistoryDateGroupLabel(item.closedAt);
      const last = groups[groups.length - 1];
      if (last && last.label === label) {
        last.items.push(item);
      } else {
        groups.push({ label, items: [item] });
      }
    }
    return groups;
  }, [filteredHistory]);

  const handleClosePosition = (e: React.MouseEvent, pos: PortfolioPosition) => {
    e.stopPropagation();
    const disp = formatDisplaySymbol(pos.symbol, selectedAccount);
    const liveInst = applyAccountSpread(getInstrument(pos.symbol), selectedAccount);
    const exitPrice = pos.direction === 'buy' ? liveInst.bid : liveInst.ask;
    const priceStr = formatPrice(exitPrice, liveInst.decimals);
    closePosition(pos.id);
    if (expandedPositionId === pos.id) {
      setExpandedPositionId(null);
    }
    showToast(`Position Closed: ${pos.direction.toUpperCase()} ${disp} closed at ${priceStr}.`);
  };

  const handleBulkClose = (kind: 'all' | 'profitable' | 'losing') => {
    const targets =
      kind === 'all'
        ? positions
        : kind === 'profitable'
          ? profitablePositions
          : losingPositions;
    setMenuOpen(false);
    if (targets.length === 0) return;
    [...targets].forEach((p) => closePosition(p.id));
    setExpandedPositionId(null);
    const label =
      kind === 'all'
        ? 'open'
        : kind === 'profitable'
          ? 'profitable'
          : 'losing';
    showToast(
      `Closed ${targets.length} ${label} position${targets.length > 1 ? 's' : ''}`
    );
  };

  const handleCloseSymbolGroup = (e: React.MouseEvent, group: PositionSymbolGroup) => {
    e.stopPropagation();
    [...group.items].forEach((p) => closePosition(p.id));
    setExpandedPositionId(null);
    showToast(
      `Closed all ${group.items.length} ${group.displaySymbol} positions (${formatBlotterPnl(
        group.totalPnl
      )})`
    );
  };

  const handleShowChart = (symbol: string) => {
    setSelectedSymbol(symbol);
    setMobileView('chart');
  };

  const handleTogglePositionRow = (pos: PortfolioPosition) => {
    setSelectedSymbol(pos.symbol);
    setExpandedPositionId((curr) => (curr === pos.id ? null : pos.id));
  };

  const instrumentsFilterLabel =
    selectedHistorySymbols.length === 0
      ? 'Instruments'
      : selectedHistorySymbols.length === 1
        ? selectedHistorySymbols[0]
        : `Instruments (${selectedHistorySymbols.length})`;

  const isAllDraftSelected = draftHistorySymbols.length === 0;

  const renderIndividualPositionRow = (pos: PortfolioPosition, insideGroup = false) => {
    const inst = findInstrumentBySymbol(pos.symbol);
    const disp = formatDisplaySymbol(pos.symbol, selectedAccount);
    const isSelected = selectedSymbol.toLowerCase() === pos.symbol.toLowerCase();
    const isExpanded = expandedPositionId === pos.id;
    const isBuy = pos.direction === 'buy';
    const pnlNum = parseCurrencyNum(pos.pnl);
    const volumeStr = formatPositionVolume(
      pos.quantityFull,
      pos.symbol,
      volumeViewMode,
      pos.quantityShort
    );
    const hasTp = Boolean(pos.tpPrice && pos.tpPrice > 0) || /\bTP\b|\//i.test(pos.tpSl || '');
    const hasSl = Boolean(pos.slPrice && pos.slPrice > 0) || /\bSL\b|\//i.test(pos.tpSl || '');

    return (
      <div
        key={pos.id}
        className={
          insideGroup
            ? 'bg-[#172033]'
            : `rounded-[12px] bg-[#172033] border transition-colors ${
                isSelected || isExpanded ? 'border-[#2c3b5a]' : 'border-transparent'
              }`
        }
      >
        <div
          role="button"
          tabIndex={0}
          onClick={() => handleTogglePositionRow(pos)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleTogglePositionRow(pos);
            }
          }}
          className={`px-[14px] py-[13px] flex items-center justify-between gap-[10px] hover:bg-[#1e2942] transition-colors cursor-pointer ${
            insideGroup ? '' : 'rounded-[12px]'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-[8px]">
              <MarketInstrumentIcon instrument={inst} size={20} />
              <span className="text-[14px] leading-[20px] font-semibold text-white truncate">
                {disp}
              </span>
            </div>
            <div className="mt-[4px] flex items-center gap-[5px] text-[13px] leading-[18px] text-[#94a3b8] tabular-nums">
              <BlotterDirectionArrow isBuy={isBuy} />
              <span>{volumeStr}</span>
            </div>
          </div>

          <div className="flex items-center gap-[12px] shrink-0">
            <div className="flex flex-col items-end">
              {(hasTp || hasSl) && (
                <div className="flex items-center gap-[4px] mb-[3px]">
                  {hasTp && (
                    <span className="px-[4px] h-[15px] rounded-[4px] border border-[#64758b]/75 text-[9.5px] leading-[13px] font-semibold text-[#94a3b8] inline-flex items-center">
                      TP
                    </span>
                  )}
                  {hasSl && (
                    <span className="px-[4px] h-[15px] rounded-[4px] border border-[#64758b]/75 text-[9.5px] leading-[13px] font-semibold text-[#94a3b8] inline-flex items-center">
                      SL
                    </span>
                  )}
                </div>
              )}
              <span
                className={`text-[14px] leading-[20px] font-medium tabular-nums ${blotterPnlColorClass(
                  pnlNum
                )}`}
              >
                {formatBlotterPnl(pnlNum)}
              </span>
            </div>

            <button
              type="button"
              aria-label={`Close ${disp} position`}
              title="Close position"
              onClick={(e) => handleClosePosition(e, pos)}
              className="w-[36px] h-[36px] rounded-full bg-[#243046] hover:bg-[#e62e5c] text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <BlotterRowClose14Icon className="w-[14px] h-[14px] block" />
            </button>
          </div>
        </div>

        {isExpanded && (
          <ExpandedPositionDetail
            pos={pos}
            displaySymbol={disp}
            volumeLabel={volumeStr}
            onCloseTrade={(e) => handleClosePosition(e, pos)}
            onShowChart={() => handleShowChart(pos.symbol)}
          />
        )}
      </div>
    );
  };

  return (
    <div className="w-full h-full flex overflow-hidden bg-[#0f172a]">
      {/* === LEFT 320px TRADES BLOTTER SIDEBAR (Exact live my.xm.com/trades/positions: x=81..401, 0px delta with Markets Watchlist) === */}
      {!blotterCollapsed && (
        <aside
          aria-label="Trades Blotter"
          className={`${
            mobileView === 'blotter' ? 'flex' : 'hidden desktop:flex'
          } w-full desktop:w-[320px] h-full shrink-0 border-r border-[#253048] bg-[#0f172a] flex-col overflow-hidden select-none relative`}
        >
          {/* Blotter Header (pt-8px, 56px toolbar, px-16px clean alignment with Open Positions pill, gap-16px crisp white right 24x24 icons) */}
          <div className="pt-[8px] shrink-0">
            <div className="h-[56px] px-[16px] flex items-center justify-between">
              <h1 className="text-[20px] font-semibold text-white leading-[24px] m-0">
                Trades
              </h1>
              <div className="flex items-center gap-[16px]">
                <button
                  type="button"
                  aria-label="Volume display options"
                  aria-expanded={volumeMenuOpen}
                  onClick={() => {
                    setVolumeMenuOpen((o) => !o);
                    setPeriodPopoverOpen(false);
                    setInstrumentFilterOpen(false);
                    setMenuOpen(false);
                  }}
                  className="w-[24px] h-[24px] rounded-full flex items-center justify-center text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
                >
                  <BlotterSliders24Icon className="w-[24px] h-[24px] block" />
                </button>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setBlotterCollapsed(true)}
                  className="hidden desktop:flex w-[24px] h-[24px] rounded-full items-center justify-center text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <BlotterHeaderClose24Icon className="w-[24px] h-[24px] block" />
                </button>
              </div>
            </div>
          </div>

          {/* 4 Pill Tabs Bar (px-16px, gap-6px, 32px h, 13.5px/20px semibold, #6172c8 indigo count badges) + Always-Visible 4px Synced Horizontal Scrollbar */}
          <div className="shrink-0">
            <div
              ref={tabsScrollRef}
              onScroll={syncTabsScrollbar}
              className="px-[16px] flex items-center gap-[6px] xm-tabs-scrollbar"
            >
              {(
                [
                  { id: 'open' as BlotterTab, label: 'Open Positions', count: positions.length },
                  { id: 'pending' as BlotterTab, label: 'Pending Orders', count: pendingOrders.length },
                  { id: 'history' as BlotterTab, label: 'History', count: 0 },
                  { id: 'alerts' as BlotterTab, label: 'Price Alerts', count: priceAlerts.length },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabButtonRefs.current[tab.id] = el;
                    }}
                    type="button"
                    onClick={() => handleSelectTab(tab.id)}
                    className={`h-[32px] px-[15px] rounded-full text-[13.5px] leading-[20px] font-semibold inline-flex items-center gap-[6px] whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                      active
                        ? 'bg-white text-[#0c111d]'
                        : 'bg-[#1f283d] hover:bg-[#28334d] text-[#94a3b8] hover:text-white'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.count > 0 && (
                      <span className="min-w-[20px] h-[18px] px-[6px] rounded-full bg-[#6172c8] text-white text-[11px] font-semibold inline-flex items-center justify-center tabular-nums leading-none">
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Always-Visible 4px Rounded Horizontal Scrollbar Track & Thumb (inset 16px left/right, synced across every OS) */}
            <div
              role="scrollbar"
              aria-label="Trades tabs horizontal scrollbar"
              aria-orientation="horizontal"
              aria-valuenow={Math.round(tabsThumb.leftPct)}
              onPointerDown={handleScrollbarTrackPointerDown}
              className="mx-[16px] mt-[5px] h-[4px] rounded-full bg-[#232c3f] relative overflow-hidden cursor-pointer select-none"
            >
              <div
                style={{
                  width: `${tabsThumb.widthPct}%`,
                  left: `${tabsThumb.leftPct}%`,
                }}
                className="absolute top-0 bottom-0 rounded-full bg-[#4b5565] hover:bg-[#5e6a7d] transition-[background-color]"
              />
            </div>
          </div>

          {/* Aggregate PnL Header Row (only when Open Positions has trades — matches uploaded_media_1 & step_70_shot_3.png) */}
          {activeTab === 'open' && positions.length > 0 && (
            <div className="px-[16px] pt-[12px] pb-[4px] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-[10px]">
                <button
                  type="button"
                  aria-label="Sort positions by PnL"
                  title="Sort by PnL"
                  onClick={() => setSortAsc((s) => !s)}
                  className={`w-[36px] h-[36px] rounded-[8px] border flex items-center justify-center transition-colors cursor-pointer ${
                    sortAsc
                      ? 'border-[#3b82f6] bg-[#1a243b] text-[#60a5fa]'
                      : 'border-[#384459] bg-[#0f172a] hover:bg-[#182135] text-[#e2e8f0]'
                  }`}
                >
                  <BlotterSortArrowsIcon className="w-[18px] h-[18px] block" />
                </button>
                <div className="flex flex-col leading-tight">
                  <span className="text-[12px] leading-[16px] text-[#94a3b8]">PnL</span>
                  <span
                    className={`text-[16px] leading-[20px] font-semibold tabular-nums mt-[1px] ${blotterPnlColorClass(
                      totalOpenPnl
                    )}`}
                  >
                    {formatBlotterPnl(totalOpenPnl)}
                  </span>
                </div>
              </div>

              {/* Vertical 3-Dots Bulk Close Menu (Exact match to uploaded_media_1 & step_70_shot_3.png) */}
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  aria-label="Position options"
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen((o) => !o)}
                  className="w-[36px] h-[36px] rounded-[8px] border border-[#384459] bg-[#0f172a] hover:bg-[#182135] text-[#e2e8f0] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <svg viewBox="0 0 18 18" className="w-[16px] h-[16px] block" fill="currentColor">
                    <circle cx="9" cy="4.25" r="1.25" />
                    <circle cx="9" cy="9" r="1.25" />
                    <circle cx="9" cy="13.75" r="1.25" />
                  </svg>
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-[42px] w-[264px] rounded-[14px] bg-[#141c2e] border border-[#232e45] shadow-2xl overflow-hidden z-50"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleBulkClose('all')}
                      className="w-full h-[50px] px-[16px] text-left hover:bg-white/[0.04] flex items-center justify-between gap-[10px] transition-colors cursor-pointer"
                    >
                      <span className="text-[13.5px] font-medium text-white">
                        Close All Positions
                      </span>
                      <span
                        className={`text-[13.5px] font-semibold tabular-nums ${blotterPnlColorClass(
                          totalOpenPnl
                        )}`}
                      >
                        {formatBlotterPnl(totalOpenPnl)}
                      </span>
                    </button>

                    <div className="mx-[16px] h-[1px] bg-white/[0.07]" />

                    <button
                      type="button"
                      role="menuitem"
                      disabled={profitablePositions.length === 0}
                      onClick={() => handleBulkClose('profitable')}
                      className={`w-full h-[50px] px-[16px] text-left flex items-center justify-between gap-[10px] transition-colors ${
                        profitablePositions.length > 0
                          ? 'hover:bg-white/[0.04] cursor-pointer'
                          : 'opacity-80 cursor-default'
                      }`}
                    >
                      <span className="text-[13.5px] font-medium text-white">
                        Close Profitable Positions
                      </span>
                      <span
                        className={`text-[13.5px] font-semibold tabular-nums ${blotterPnlColorClass(
                          profitablePnl
                        )}`}
                      >
                        {formatBlotterPnl(profitablePnl)}
                      </span>
                    </button>

                    <div className="mx-[16px] h-[1px] bg-white/[0.07]" />

                    <button
                      type="button"
                      role="menuitem"
                      disabled={losingPositions.length === 0}
                      onClick={() => handleBulkClose('losing')}
                      className={`w-full h-[50px] px-[16px] text-left flex items-center justify-between gap-[10px] transition-colors ${
                        losingPositions.length > 0
                          ? 'hover:bg-white/[0.04] cursor-pointer'
                          : 'opacity-80 cursor-default'
                      }`}
                    >
                      <span className="text-[13.5px] font-medium text-white">
                        Close Losing Positions
                      </span>
                      <span
                        className={`text-[13.5px] font-semibold tabular-nums ${blotterPnlColorClass(
                          losingPnl
                        )}`}
                      >
                        {formatBlotterPnl(losingPnl)}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* History Filter Bar: Period v | Instruments v */}
          {activeTab === 'history' && (
            <div className="px-[16px] pt-[10px] pb-[4px] flex items-center gap-[14px] shrink-0">
              <button
                type="button"
                aria-expanded={periodPopoverOpen}
                onClick={() => {
                  setPeriodPopoverOpen((o) => !o);
                  setInstrumentFilterOpen(false);
                  setVolumeMenuOpen(false);
                }}
                className="inline-flex items-center gap-[4px] text-[13px] leading-[18px] font-normal text-[#cbd5e1] hover:text-white cursor-pointer"
              >
                <span>{historyPeriod}</span>
                <ChevronDown16Icon
                  className={`w-[16px] h-[16px] text-[#94a3b8] transition-transform ${
                    periodPopoverOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <button
                type="button"
                aria-expanded={instrumentFilterOpen}
                onClick={() => {
                  setDraftHistorySymbols(selectedHistorySymbols);
                  setInstrumentFilterOpen((o) => !o);
                  setPeriodPopoverOpen(false);
                  setVolumeMenuOpen(false);
                }}
                className="inline-flex items-center gap-[4px] text-[13px] leading-[18px] font-normal text-[#cbd5e1] hover:text-white cursor-pointer"
              >
                <span>{instrumentsFilterLabel}</span>
                <ChevronDown16Icon
                  className={`w-[16px] h-[16px] text-[#94a3b8] transition-transform ${
                    instrumentFilterOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>
          )}

          {/* TAB BODY */}
          <div className="flex-1 overflow-y-auto xm-scroll-container px-[16px] pt-[12px] pb-[16px] flex flex-col">
            {/* 1. OPEN POSITIONS (/trades/positions) */}
            {activeTab === 'open' && (
              <>
                {groupedOpenPositions.length === 0 ? (
                  <EmptyBlotterState
                    actionLabel="Open a position"
                    onAction={() => navigate('markets')}
                  />
                ) : (
                  <div className="space-y-[8px]">
                    {groupedOpenPositions.map((group) => {
                      if (group.items.length === 1) {
                        return renderIndividualPositionRow(group.items[0], false);
                      }

                      const inst = findInstrumentBySymbol(group.rawSymbol);
                      const isGroupExpanded = Boolean(expandedGroups[group.displaySymbol]);
                      return (
                        <div
                          key={group.displaySymbol}
                          className="rounded-[12px] bg-[#172033] overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedGroups((prev) => ({
                                ...prev,
                                [group.displaySymbol]: !prev[group.displaySymbol],
                              }))
                            }
                            className="w-full px-[14px] py-[14px] flex items-center justify-between gap-[10px] hover:bg-[#1e2942] transition-colors cursor-pointer text-left"
                          >
                            <div className="flex items-center gap-[8px] min-w-0">
                              <MarketInstrumentIcon instrument={inst} size={20} />
                              <span className="text-[14px] leading-[20px] font-semibold text-white truncate max-w-[110px]">
                                {group.displaySymbol}
                              </span>
                              <span className="min-w-[22px] h-[18px] px-[6px] rounded-full bg-[#6172c8] text-white text-[11px] font-semibold inline-flex items-center justify-center tabular-nums leading-none shrink-0">
                                {group.items.length}
                              </span>
                            </div>

                            <div className="flex items-center gap-[10px] shrink-0">
                              <span
                                className={`text-[14px] leading-[20px] font-medium tabular-nums ${blotterPnlColorClass(
                                  group.totalPnl
                                )}`}
                              >
                                {formatBlotterPnl(group.totalPnl)}
                              </span>
                              <ChevronDown16Icon
                                className={`w-[16px] h-[16px] text-white transition-transform ${
                                  isGroupExpanded ? 'rotate-180' : ''
                                }`}
                              />
                            </div>
                          </button>

                          {isGroupExpanded && (
                            <>
                              <div className="px-[14px] pb-[10px] pt-[2px] flex flex-col">
                                <button
                                  type="button"
                                  onClick={(e) => handleCloseSymbolGroup(e, group)}
                                  className="w-full h-[40px] rounded-[8px] bg-[#e62e5c] hover:bg-[#f03a67] text-white text-[14px] leading-[20px] font-semibold transition-colors cursor-pointer"
                                >
                                  Close All Trades: {formatBlotterPnl(group.totalPnl)}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleShowChart(group.rawSymbol)}
                                  className="mt-[8px] w-full h-[40px] rounded-[8px] border border-[#4c5a75] hover:bg-white/[0.06] bg-transparent text-white text-[14px] leading-[20px] font-semibold transition-colors cursor-pointer"
                                >
                                  Show Chart
                                </button>
                              </div>

                              {group.items.map((pos, idx) => (
                                <React.Fragment key={pos.id}>
                                  {idx > 0 && (
                                    <div className="mx-[14px] h-[1px] bg-[#263147]" />
                                  )}
                                  {renderIndividualPositionRow(pos, true)}
                                </React.Fragment>
                              ))}
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* 2. PENDING ORDERS (/trades/orders — exact match to step_73_shot_1.png & step_75_shot_1.png) */}
            {activeTab === 'pending' && (
              <>
                {pendingOrders.length === 0 ? (
                  <EmptyBlotterState
                    actionLabel="Open a position"
                    onAction={() => navigate('markets')}
                  />
                ) : (
                  <div className="pt-[4px] space-y-[8px]">
                    {pendingOrders.map((ord) => {
                      const inst = findInstrumentBySymbol(ord.symbol);
                      const disp = formatDisplaySymbol(ord.symbol, selectedAccount);
                      const isBuy = ord.direction === 'buy';
                      return (
                        <div
                          key={ord.id}
                          onClick={() => handleShowChart(ord.symbol)}
                          className="rounded-[12px] bg-[#172033] hover:bg-[#1e2942] px-[14px] py-[13px] flex items-center justify-between gap-[10px] cursor-pointer transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-[8px]">
                              <MarketInstrumentIcon instrument={inst} size={20} />
                              <span className="text-[14px] leading-[20px] font-semibold text-white truncate">
                                {disp}
                              </span>
                            </div>
                            <div className="mt-[4px] flex items-center gap-[5px] text-[13px] leading-[18px] text-[#94a3b8] tabular-nums">
                              <BlotterDirectionArrow isBuy={isBuy} />
                              <span>
                                {formatPositionVolume(
                                  ord.quantityFull,
                                  ord.symbol,
                                  volumeViewMode
                                )}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-[12px] shrink-0">
                            <span className="text-[14px] leading-[20px] font-semibold text-white tabular-nums">
                              {ord.triggerPrice}
                            </span>
                            <button
                              type="button"
                              aria-label={`Cancel pending order ${disp}`}
                              title="Cancel pending order"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPendingCancelTarget(ord);
                              }}
                              className="w-[36px] h-[36px] rounded-full bg-[#243046] hover:bg-[#e62e5c] text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                            >
                              <BlotterRowClose14Icon className="w-[14px] h-[14px] block" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* 3. CLOSED HISTORY (/trades/history — exact match to step_77_shot_1.png & step_79_shot_2.png) */}
            {activeTab === 'history' && (
              <>
                {filteredHistory.length === 0 ? (
                  <EmptyBlotterState />
                ) : (
                  <div className="flex flex-col">
                    {/* Aggregate Realized PnL Row (step_79_shot_2.png) */}
                    <div className="py-[6px] mb-[6px] flex items-center gap-[10px]">
                      <button
                        type="button"
                        aria-label="Sort closed trades by PnL"
                        onClick={() => setHistorySortAsc((s) => !s)}
                        className={`w-[36px] h-[36px] rounded-[8px] border flex items-center justify-center transition-colors cursor-pointer ${
                          historySortAsc
                            ? 'border-[#3b82f6] bg-[#1a243b] text-[#60a5fa]'
                            : 'border-[#384459] bg-[#0f172a] hover:bg-[#182135] text-[#e2e8f0]'
                        }`}
                      >
                        <BlotterSortArrowsIcon className="w-[18px] h-[18px] block" />
                      </button>
                      <div className="flex flex-col leading-tight">
                        <span className="text-[12px] leading-[16px] text-[#94a3b8]">PnL</span>
                        <span
                          className={`text-[16px] leading-[20px] font-semibold tabular-nums mt-[1px] ${blotterPnlColorClass(
                            totalHistoryPnl
                          )}`}
                        >
                          {formatBlotterPnl(totalHistoryPnl)}
                        </span>
                      </div>
                    </div>

                    {/* Date-Grouped Closed Rows (e.g. "December 26", "December 20") */}
                    {dateGroupedHistory.map((grp) => (
                      <div key={grp.label} className="mt-[8px]">
                        <div className="text-[14px] leading-[20px] font-semibold text-white mb-[8px]">
                          {grp.label}
                        </div>
                        <div className="space-y-[8px]">
                          {grp.items.map((item) => {
                            const inst = findInstrumentBySymbol(item.symbol);
                            const disp = formatDisplaySymbol(item.symbol, selectedAccount);
                            const pnlNum = parseCurrencyNum(item.pnl);
                            const isExpanded = expandedHistoryId === item.id;
                            return (
                              <div
                                key={item.id}
                                onClick={() => {
                                  handleShowChart(item.symbol);
                                  setExpandedHistoryId((curr) =>
                                    curr === item.id ? null : item.id
                                  );
                                }}
                                className="rounded-[12px] bg-[#172033] hover:bg-[#1e2942] px-[14px] py-[13px] cursor-pointer transition-colors"
                              >
                                <div className="flex items-center justify-between gap-[10px]">
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-[8px]">
                                      <MarketInstrumentIcon instrument={inst} size={20} />
                                      <span className="text-[14px] leading-[20px] font-semibold text-white truncate">
                                        {disp}
                                      </span>
                                    </div>
                                    <div className="mt-[4px] flex items-center gap-[5px] text-[13px] leading-[18px] text-[#94a3b8] tabular-nums">
                                      <BlotterDirectionArrow
                                        isBuy={item.direction === 'buy'}
                                      />
                                      <span>
                                        {formatPositionVolume(
                                          item.quantity,
                                          item.symbol,
                                          volumeViewMode
                                        )}
                                      </span>
                                    </div>
                                  </div>

                                  <span
                                    className={`text-[14px] leading-[20px] font-medium tabular-nums shrink-0 ${blotterPnlColorClass(
                                      pnlNum
                                    )}`}
                                  >
                                    {formatBlotterPnl(pnlNum)}
                                  </span>
                                </div>

                                {isExpanded && (
                                  <div className="mt-[10px] pt-[10px] border-t border-white/[0.06] flex flex-col gap-[6px] text-[11.5px]">
                                    <div className="flex justify-between">
                                      <span className="text-[#8e9bb0]">Direction</span>
                                      <span className="text-white font-medium">
                                        {item.direction.toUpperCase()}
                                      </span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-[#8e9bb0]">Open Price</span>
                                      <span className="text-white font-medium tabular-nums">
                                        {item.openPrice}
                                      </span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-[#8e9bb0]">Close Price</span>
                                      <span className="text-white font-medium tabular-nums">
                                        {item.closePrice}
                                      </span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-[#8e9bb0]">Time Closed</span>
                                      <span className="text-white font-medium tabular-nums">
                                        {item.closedAt}
                                      </span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* 4. PRICE ALERTS (/trades/price-alerts — exact match: "Nothing here yet!" + "Add a price alert") */}
            {activeTab === 'alerts' && (
              <>
                {priceAlerts.length === 0 ? (
                  <EmptyBlotterState
                    actionLabel="Add a price alert"
                    actionWidthClass="w-[148px]"
                    onAction={() => setOpenPriceAlertSeq((s) => s + 1)}
                  />
                ) : (
                  <div className="pt-[4px] space-y-[8px]">
                    {priceAlerts.map((al) => {
                      const inst = findInstrumentBySymbol(al.symbol);
                      const disp = formatDisplaySymbol(al.symbol, selectedAccount);
                      return (
                        <div
                          key={al.id}
                          onClick={() => handleShowChart(al.symbol)}
                          className="rounded-[12px] bg-[#172033] hover:bg-[#1e2942] px-[14px] py-[13px] flex items-center justify-between gap-[10px] cursor-pointer transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-[8px]">
                              <MarketInstrumentIcon instrument={inst} size={20} />
                              <span className="text-[14px] leading-[20px] font-semibold text-white truncate">
                                {disp}
                              </span>
                              <span
                                className={`px-[6px] py-[1px] rounded-[5px] text-[10px] font-semibold uppercase ${
                                  al.side === 'buy'
                                    ? 'bg-[#123828] text-[#47cd89]'
                                    : 'bg-[#4f2424] text-[#f97066]'
                                }`}
                              >
                                {al.side}
                              </span>
                            </div>
                            <div className="mt-[4px] text-[13px] leading-[18px] text-[#8e9bb0] tabular-nums">
                              Target:{' '}
                              <span className="text-white font-semibold">{al.targetPrice}</span>
                            </div>
                          </div>

                          <button
                            type="button"
                            aria-label={`Delete alert for ${disp}`}
                            title="Delete alert"
                            onClick={(e) => {
                              e.stopPropagation();
                              removePriceAlert(al.id);
                              showToast(`Removed price alert on ${disp}`);
                            }}
                            className="w-[36px] h-[36px] rounded-full bg-[#243046] hover:bg-[#e62e5c] text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                          >
                            <BlotterRowClose14Icon className="w-[14px] h-[14px] block" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </aside>
      )}

      {/* === SLIDERS POPOVER: View in Quantity / View in Lots (Matches live step_70_shot_2.png) === */}
      {volumeMenuOpen && (
        <div className="fixed inset-0 z-[75]" onClick={() => setVolumeMenuOpen(false)}>
          <div
            role="menu"
            aria-label="Quantity or Lots Switcher"
            onClick={(e) => e.stopPropagation()}
            className="fixed top-[52px] left-[16px] desktop:left-[36px] w-[264px] rounded-[14px] bg-[#141c2e] border border-[#232e45] shadow-2xl overflow-hidden"
          >
            {(
              [
                { id: 'quantity' as VolumeViewMode, label: 'View in Quantity' },
                { id: 'lots' as VolumeViewMode, label: 'View in Lots' },
              ] as const
            ).map((opt, idx) => {
              const selected = volumeViewMode === opt.id;
              return (
                <div key={opt.id}>
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={selected}
                    onClick={() => {
                      setVolumeViewMode(opt.id);
                      setVolumeMenuOpen(false);
                    }}
                    className="w-full h-[54px] px-[18px] flex items-center justify-between text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
                  >
                    <span className="text-[14px] font-medium text-white">{opt.label}</span>
                    <span
                      className={`w-[20px] h-[20px] rounded-full shrink-0 transition-colors ${
                        selected
                          ? 'border-[6px] border-[#45cb76] bg-[#141c2e]'
                          : 'border-[1.5px] border-[#3b475e] bg-transparent'
                      }`}
                    />
                  </button>
                  {idx === 0 && <div className="mx-[18px] h-[1px] bg-white/[0.07]" />}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* === HISTORY PERIOD POPOVER (Matches live step_79_shot_1.png) === */}
      {periodPopoverOpen && (
        <div
          className="fixed inset-0 z-[75] bg-black/30"
          onClick={() => setPeriodPopoverOpen(false)}
        >
          <div
            role="dialog"
            aria-label="Period"
            onClick={(e) => e.stopPropagation()}
            className="fixed top-[128px] left-[16px] desktop:left-[102px] w-[292px] rounded-[16px] bg-[#243046] shadow-2xl overflow-hidden"
          >
            <div className="px-[20px] pt-[16px] pb-[10px] flex items-center justify-between">
              <h3 className="text-[16px] font-semibold text-white m-0">Period</h3>
              <button
                type="button"
                aria-label="Close Period menu"
                onClick={() => setPeriodPopoverOpen(false)}
                className="w-[24px] h-[24px] rounded-md hover:bg-white/10 text-[#cbd5e1] hover:text-white flex items-center justify-center cursor-pointer"
              >
                <XClose24Icon className="w-[22px] h-[22px]" />
              </button>
            </div>
            <div className="pb-[8px]">
              {HISTORY_PERIODS.map((p, idx) => {
                const selected = historyPeriod === p;
                return (
                  <div key={p}>
                    <button
                      type="button"
                      onClick={() => {
                        setHistoryPeriod(p);
                        setPeriodPopoverOpen(false);
                      }}
                      className="w-full h-[46px] px-[20px] text-left text-[14px] font-medium text-white hover:bg-white/[0.04] flex items-center gap-[12px] transition-colors cursor-pointer"
                    >
                      <span>{p}</span>
                      {selected && (
                        <svg
                          viewBox="0 0 20 20"
                          className="w-[18px] h-[18px] shrink-0 block"
                          fill="none"
                        >
                          <path
                            fillRule="evenodd"
                            clipRule="evenodd"
                            d="M17.2559 4.41009C17.5814 4.73553 17.5814 5.26317 17.2559 5.5886L8.08926 14.7553C7.76382 15.0807 7.23618 15.0807 6.91074 14.7553L2.74408 10.5886C2.41864 10.2632 2.41864 9.73553 2.74408 9.41009C3.06951 9.08466 3.59715 9.08466 3.92259 9.41009L7.5 12.9875L16.0774 4.41009C16.4028 4.08466 16.9305 4.08466 17.2559 4.41009Z"
                            fill="#45CB76"
                          />
                        </svg>
                      )}
                    </button>
                    {idx < HISTORY_PERIODS.length - 1 && (
                      <div className="mx-[20px] h-[1px] bg-white/[0.07]" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* === HISTORY INSTRUMENTS POPOVER (Matches live step_79_shot_3.png with icon + count pill + checkbox + Apply/Cancel) === */}
      {instrumentFilterOpen && (
        <div
          className="fixed inset-0 z-[75] bg-black/30"
          onClick={() => setInstrumentFilterOpen(false)}
        >
          <div
            role="dialog"
            aria-label="Instruments"
            onClick={(e) => e.stopPropagation()}
            className="fixed top-[127px] left-[16px] desktop:left-[247px] w-[292px] rounded-[16px] bg-[#243046] shadow-2xl overflow-hidden"
          >
            <div className="px-[20px] pt-[18px] pb-[10px]">
              <h3 className="text-[16px] font-semibold text-white m-0">Instruments</h3>
            </div>

            <div className="px-[20px] max-h-[220px] overflow-y-auto xm-scroll-container">
              {/* All Instruments Checkbox Row */}
              <button
                type="button"
                onClick={() => setDraftHistorySymbols([])}
                className="w-full h-[46px] flex items-center justify-between text-left cursor-pointer"
              >
                <span className="text-[14px] font-medium text-white">All Instruments</span>
                <span
                  className={`w-[16px] h-[16px] rounded-[4px] flex items-center justify-center shrink-0 transition-colors ${
                    isAllDraftSelected
                      ? 'bg-[#17b26a] text-white'
                      : 'border border-[#64758b] bg-transparent'
                  }`}
                >
                  {isAllDraftSelected && (
                    <svg viewBox="0 0 14 14" className="w-[12px] h-[12px] block" fill="none">
                      <path
                        d="M12.0791 3.08748C12.307 3.31529 12.307 3.68463 12.0791 3.91244L5.66248 10.3291C5.43467 10.5569 5.06533 10.5569 4.83752 10.3291L1.92085 7.41244C1.69305 7.18463 1.69305 6.81529 1.92085 6.58748C2.14866 6.35967 2.51801 6.35967 2.74581 6.58748L5.25 9.09167L11.2542 3.08748C11.482 2.85967 11.8513 2.85967 12.0791 3.08748Z"
                        fill="currentColor"
                      />
                    </svg>
                  )}
                </span>
              </button>
              <div className="h-[1px] bg-white/[0.07]" />

              {/* Per-Symbol Checkbox Rows with Icon & Trade Count Badge (step_79_shot_3.png) */}
              {historySymbolCounts.map(({ displaySymbol, rawSymbol, count }) => {
                const checked = draftHistorySymbols.includes(displaySymbol);
                const inst = findInstrumentBySymbol(rawSymbol);
                return (
                  <div key={displaySymbol}>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftHistorySymbols((prev) =>
                          prev.includes(displaySymbol)
                            ? prev.filter((x) => x !== displaySymbol)
                            : [...prev, displaySymbol]
                        );
                      }}
                      className="w-full h-[46px] flex items-center justify-between text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-[8px] min-w-0">
                        <MarketInstrumentIcon instrument={inst} size={20} />
                        <span className="text-[14px] font-medium text-white truncate">
                          {displaySymbol}
                        </span>
                      </div>

                      <div className="flex items-center gap-[10px] shrink-0">
                        <span className="min-w-[24px] h-[18px] px-[6px] rounded-full bg-[#334155] text-[#cbd5e1] text-[11px] font-semibold inline-flex items-center justify-center tabular-nums leading-none">
                          {count}
                        </span>
                        <span
                          className={`w-[16px] h-[16px] rounded-[4px] flex items-center justify-center shrink-0 transition-colors ${
                            checked
                              ? 'bg-[#17b26a] text-white'
                              : 'border border-[#64758b] bg-transparent'
                          }`}
                        >
                          {checked && (
                            <svg
                              viewBox="0 0 14 14"
                              className="w-[12px] h-[12px] block"
                              fill="none"
                            >
                              <path
                                d="M12.0791 3.08748C12.307 3.31529 12.307 3.68463 12.0791 3.91244L5.66248 10.3291C5.43467 10.5569 5.06533 10.5569 4.83752 10.3291L1.92085 7.41244C1.69305 7.18463 1.69305 6.81529 1.92085 6.58748C2.14866 6.35967 2.51801 6.35967 2.74581 6.58748L5.25 9.09167L11.2542 3.08748C11.482 2.85967 11.8513 2.85967 12.0791 3.08748Z"
                                fill="currentColor"
                              />
                            </svg>
                          )}
                        </span>
                      </div>
                    </button>
                    <div className="h-[1px] bg-white/[0.07]" />
                  </div>
                );
              })}
            </div>

            {/* Stacked Apply / Cancel Footer Buttons (Matches live step_79_shot_3.png) */}
            <div className="px-[20px] pt-[16px] pb-[18px] flex flex-col gap-[8px]">
              <button
                type="button"
                onClick={() => {
                  setSelectedHistorySymbols(draftHistorySymbols);
                  setInstrumentFilterOpen(false);
                }}
                className="w-full h-[40px] rounded-[8px] bg-[#3b82f6] hover:bg-[#2563eb] text-white text-[14px] font-semibold transition-colors cursor-pointer"
              >
                Apply
              </button>
              <button
                type="button"
                onClick={() => setInstrumentFilterOpen(false)}
                className="w-full h-[40px] rounded-[8px] border border-[#b9c9df]/[0.35] hover:bg-white/[0.06] bg-transparent text-white text-[14px] font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === CANCEL PENDING ORDER CONFIRMATION MODAL (Matches live step_75_shot_1.png) === */}
      {pendingCancelTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cancel pending order confirmation"
          onClick={() => setPendingCancelTarget(null)}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[360px] rounded-[16px] bg-[#1e273a] p-[24px] shadow-2xl"
          >
            <h2 className="text-[18px] font-bold leading-[26px] text-white m-0">
              Are you sure you want to cancel your pending order?
            </h2>

            <div className="mt-[20px] flex flex-col gap-[10px]">
              <button
                type="button"
                onClick={() => {
                  const ord = pendingCancelTarget;
                  const disp = formatDisplaySymbol(ord.symbol, selectedAccount);
                  const qtyStr = formatPositionVolume(ord.quantityFull, ord.symbol, 'quantity');
                  cancelPendingOrder(ord.id);
                  setPendingCancelTarget(null);
                  showToast(
                    `You've cancelled your pending order to ${ord.direction.toUpperCase()} ${qtyStr} ${disp} at ${ord.triggerPrice}.`
                  );
                }}
                className="w-full h-[46px] rounded-[10px] bg-[#0b7eff] hover:bg-[#258bff] text-white text-[14px] font-semibold transition-colors cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setPendingCancelTarget(null)}
                className="w-full h-[46px] rounded-[10px] border border-[#4c5a75] hover:bg-white/[0.06] bg-transparent text-white text-[14px] font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === RIGHT FULL LIVE CHART WORKSPACE === */}
      <div
        className={`${
          mobileView === 'chart' ? 'flex' : 'hidden desktop:flex'
        } flex-1 min-w-0 h-full`}
      >
        <TradingWorkspace
          mobileBackLabel="Trades"
          onMobileBack={() => setMobileView('blotter')}
          leftPanelCollapsed={blotterCollapsed}
          onExpandLeftPanel={() => setBlotterCollapsed(false)}
          openPriceAlertSeq={openPriceAlertSeq}
        />
      </div>
    </div>
  );
};
